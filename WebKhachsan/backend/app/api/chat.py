from datetime import datetime
import re
import unicodedata
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.security import get_current_user
from app.domain.schemas import RoomTypeId, UserAccount
from app.repositories.store import DEFAULT_ROOM_TIERS, HOTEL_ROOM_TIERS, store

router = APIRouter(prefix="/chat", tags=["Customer Concierge Chat"])


class ChatAction(BaseModel):
    label: str
    path: str
    variant: str = "primary"  # "primary" | "secondary"


class ChatMessage(BaseModel):
    id: str
    role: str  # "user" | "assistant"
    text: str
    timestamp: str
    actions: list[ChatAction] = Field(default_factory=list)
    suggestions: list[str] = Field(default_factory=list)


class ChatConsultRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    active_hotel_id: str | None = None
    check_in: str = "2026-04-30"
    check_out: str = "2026-05-01"
    adults: int = 2
    children: int = 0
    rooms: int = 1
    is_business_trip: bool = False


class ChatConsultResponse(BaseModel):
    user_message: ChatMessage
    reply: ChatMessage


_CHAT_HISTORY: dict[str, list[ChatMessage]] = {}

DEFAULT_SUGGESTIONS = [
    "So sánh giá tất cả khách sạn",
    "Gợi ý phòng nghỉ dưỡng biển Đà Nẵng",
    "Nên đặt kênh nào giá tốt nhất?",
    "Tư vấn chọn Superior, Deluxe hay Suite",
    "Phòng nào phù hợp đi công tác?",
]


def _now_label() -> str:
    return datetime.now().strftime("%H:%M")


def _norm(text: str) -> str:
    s = unicodedata.normalize("NFD", text.lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return s.replace("đ", "d").strip()


def _fmt_vnd(amount: float, currency: str = "VND") -> str:
    if currency.upper() == "VND":
        return f"{round(amount):,} đ".replace(",", ".")
    return f"{amount:,.0f} {currency}"


def _make_welcome(user: UserAccount) -> ChatMessage:
    return ChatMessage(
        id=f"msg_{uuid.uuid4().hex[:8]}",
        role="assistant",
        text=(
            f"Xin chào {user.name}! Tôi là **Trợ lý Tư vấn Đặt phòng StayYield**.\n"
            "Tôi có thể giúp bạn chọn khách sạn theo điểm đến hoặc ngân sách VNĐ, "
            "so sánh hạng phòng (Superior / Deluxe / Suite), tìm kênh đặt giá tốt nhất "
            "và giải đáp chính sách lưu trú."
        ),
        timestamp=_now_label(),
        actions=[],
        suggestions=DEFAULT_SUGGESTIONS[:4],
    )


def _extract_budget_vnd(text_norm: str) -> float | None:
    m_tr = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b", text_norm)
    if m_tr:
        val = float(m_tr.group(1).replace(",", "."))
        return val * 1_000_000
    m_k = re.search(r"(\d+(?:[.,]\d+)?)\s*k\b", text_norm)
    if m_k:
        val = float(m_k.group(1).replace(",", "."))
        return val * 1_000
    return None


def _detect_hotel_id(text_norm: str, fallback_id: str | None) -> str | None:
    if any(k in text_norm for k in ["da nang", "my khe", "son tra", "bien", "resort"]):
        if "danang_beach_resort" in store.datasets:
            return "danang_beach_resort"
    if any(k in text_norm for k in ["ha noi", "hoan kiem", "pho co", "thang long"]):
        if "hanoi_business_hotel" in store.datasets:
            return "hanoi_business_hotel"
    if any(k in text_norm for k in ["sai gon", "saigon", "ho chi minh", "hcm", "tphcm", "quan 1"]):
        if "saigon_boutique_hotel" in store.datasets:
            return "saigon_boutique_hotel"
    if any(k in text_norm for k in ["lisbon", "bo dao nha", "chau au", "baixa", "tagus"]):
        if "lisbon_city_hotel" in store.datasets:
            return "lisbon_city_hotel"
    for ds_id, prof in store.datasets.items():
        if _norm(prof.name) in text_norm or _norm(prof.location) in text_norm:
            return ds_id
    if fallback_id and fallback_id in store.datasets:
        return fallback_id
    return next(iter(store.datasets.keys()), None)


def _lowest_open_offer(
    dataset_id: str, check_in: str, check_out: str, room_type: RoomTypeId = "superior"
):
    data = store.get_public_hotel_offers(
        dataset_id, check_in=check_in, check_out=check_out, room_type=room_type
    )
    open_offers = [o for o in data.offers if o.is_open]
    best = min(open_offers, key=lambda o: o.retail_price) if open_offers else None
    direct = next((o for o in data.offers if o.channel_id == "web_direct"), None)
    return data, best, direct


def _build_reply(user: UserAccount, req: ChatConsultRequest) -> ChatMessage:
    q = _norm(req.message)
    datasets = list(store.datasets.values())
    target_hotel_id = _detect_hotel_id(q, req.active_hotel_id)

    # 1. User's own bookings / cancellation inquiry
    if any(k in q for k in ["don cua toi", "huy phong", "da dat", "lich su dat", "kiem tra don"]):
        my_bks = [b for b in store.bookings if b.user_id == user.id]
        if my_bks:
            lines = [f"Bạn hiện có **{len(my_bks)} đơn đặt phòng** đang hoạt động:"]
            for b in my_bks[:3]:
                total = b.total_retail_price or (b.retail_price_per_room * b.rooms * b.nights)
                lines.append(
                    f"• **#{b.id}** — {b.hotel_name or b.dataset_id} ({b.room_type_label}), "
                    f"{b.check_in} → {b.check_out}, tổng **{_fmt_vnd(total)}**"
                )
            lines.append("Bạn có thể xem chi tiết hoặc bấm **Hủy** trực tiếp trong trang Đặt phòng của tôi.")
        else:
            lines = [
                "Hiện bạn chưa có đơn đặt phòng nào trong hệ thống.",
                "Bạn chỉ cần chọn khách sạn → chọn hạng phòng → chọn kênh đặt và bấm **Xác nhận đặt phòng**. Nếu cần hủy, bạn có thể hủy miễn phí ngay trong mục **Đơn của tôi**.",
            ]
        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=[
                ChatAction(label="Mở Đơn của tôi", path="/my-bookings", variant="primary"),
                ChatAction(label="Về trang tìm khách sạn", path="/", variant="secondary"),
            ],
            suggestions=["So sánh giá tất cả khách sạn", "Nên đặt kênh nào giá tốt nhất?"],
        )

    # 2. Booking channel & RMS dynamic pricing / holiday 30/4 explanation
    if any(
        k in q
        for k in [
            "kenh nao",
            "booking",
            "agoda",
            "traveloka",
            "truc tiep",
            "hoa hong",
            "tai sao gia",
            "gia dong",
            "bi khoa",
            "30/4",
            "le",
        ]
    ):
        hid = target_hotel_id or (datasets[0].id if datasets else "danang_beach_resort")
        data, best, direct = _lowest_open_offer(hid, req.check_in, req.check_out, "superior")
        closed_names = [o.channel_name for o in data.offers if not o.is_open]
        lines = [
            f"Tại **{data.hotel_name}** ({req.check_in} → {req.check_out}, còn **{data.remaining_rooms}/{data.total_rooms}** phòng trống):"
        ]
        if direct and direct.is_open:
            lines.append(
                f"• **Website riêng (Direct — 0% phí trung gian)**: **{_fmt_vnd(direct.retail_price, data.currency)}/đêm** — luôn được ưu tiên mở bán ngay cả khi cao điểm."
            )
        if best and (not direct or best.channel_id != direct.channel_id):
            lines.append(
                f"• **Kênh có giá bán lẻ thấp nhất hiện tại**: **{best.channel_name}** với **{_fmt_vnd(best.retail_price, data.currency)}/đêm**."
            )
        if closed_names:
            lines.append(
                f"• Hiện hệ thống RMS đang tạm khóa **{', '.join(closed_names)}** để giữ phòng trống cho khách đặt trực tiếp giá trị cao."
            )
        else:
            lines.append("• Tất cả các kênh hiện vẫn đang mở bán bình thường (chưa chạm ngưỡng khóa phòng).")
        lines.append(
            "💡 **Mẹo tiết kiệm**: Nếu linh hoạt lịch, ngày thường có giá thấp hơn dịp lễ **30/4 – 1/5** và đặt trực tiếp Website riêng giúp bạn luôn giữ được phòng sát ngày."
        )
        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=[
                ChatAction(label=f"So sánh kênh tại {data.hotel_name}", path=f"/hotels/{hid}/book", variant="primary"),
                ChatAction(label="Xem chi tiết phòng", path=f"/hotels/{hid}/rooms/superior", variant="secondary"),
            ],
            suggestions=[
                "Tư vấn chọn Superior, Deluxe hay Suite",
                "So sánh giá tất cả khách sạn",
            ],
        )

    # 3. Budget-based recommendation
    budget = _extract_budget_vnd(q)
    if budget is not None or any(
        k in q for k in ["re nhat", "ngan sach", "gia re", "tiet kiem", "so sanh gia", "tat ca khach san", "bao nhieu tien"]
    ):
        rows = []
        for ds in datasets:
            data, best, _ = _lowest_open_offer(ds.id, req.check_in, req.check_out, "superior")
            price = best.retail_price if best else 0
            rows.append((ds, data, price))
        rows.sort(key=lambda item: item[2] if item[2] > 0 else 1e18)

        if budget is not None:
            matched = [r for r in rows if 0 < r[2] <= budget]
            if matched:
                lines = [
                    f"Với ngân sách dưới **{_fmt_vnd(budget)}/đêm** ({req.check_in} → {req.check_out}), các khách sạn phù hợp nhất gồm:"
                ]
                actions = []
                for ds, data, price in matched[:3]:
                    lines.append(
                        f"• **{ds.name}** ({ds.location}): từ **{_fmt_vnd(price, ds.currency)}/đêm** (còn {data.remaining_rooms} phòng)"
                    )
                    actions.append(
                        ChatAction(
                            label=f"Xem {ds.name}",
                            path=f"/hotels/{ds.id}/rooms/superior",
                            variant="primary" if not actions else "secondary",
                        )
                    )
            else:
                cheapest_ds, cheapest_data, cheapest_price = rows[0]
                lines = [
                    f"Hiện chưa có phòng dưới **{_fmt_vnd(budget)}/đêm** cho ngày {req.check_in}.",
                    f"Lựa chọn tiết kiệm nhất hiện tại là **{cheapest_ds.name}** ({cheapest_ds.location}) với giá từ **{_fmt_vnd(cheapest_price, cheapest_ds.currency)}/đêm** (còn {cheapest_data.remaining_rooms} phòng).",
                ]
                actions = [
                    ChatAction(label=f"Đặt {cheapest_ds.name}", path=f"/hotels/{cheapest_ds.id}/book", variant="primary"),
                ]
        else:
            lines = [f"Bảng giá tham khảo **hạng Superior** ({req.check_in} → {req.check_out}):"]
            actions = []
            for ds, data, price in rows:
                lines.append(
                    f"• **{ds.name}** ({ds.location}): từ **{_fmt_vnd(price, ds.currency)}/đêm** · còn {data.remaining_rooms}/{data.total_rooms} phòng"
                )
            if rows:
                top_ds = rows[0][0]
                actions = [
                    ChatAction(
                        label=f"Xem giá tốt nhất ({top_ds.location})",
                        path=f"/hotels/{top_ds.id}/rooms/superior",
                        variant="primary",
                    ),
                    ChatAction(label="Đặt ngay", path=f"/hotels/{top_ds.id}/book", variant="secondary"),
                ]

        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=actions[:2],
            suggestions=[
                "Tư vấn chọn Superior, Deluxe hay Suite",
                "Nên đặt kênh nào giá tốt nhất?",
            ],
        )

    # 4. Room tier comparison (Superior / Deluxe / Suite)
    if any(k in q for k in ["superior", "deluxe", "suite", "hang phong", "loai phong", "gia dinh", "tre em", "view"]):
        hid = target_hotel_id or "danang_beach_resort"
        tiers = HOTEL_ROOM_TIERS.get(hid, DEFAULT_ROOM_TIERS)
        hotel_name = store.datasets[hid].name if hid in store.datasets else hid
        lines = [f"So sánh **3 hạng phòng bản địa** tại **{hotel_name}** ({req.check_in} → {req.check_out}):"]
        for rt in ("superior", "deluxe", "suite"):
            data, best, _ = _lowest_open_offer(hid, req.check_in, req.check_out, rt)
            p_str = _fmt_vnd(best.retail_price, data.currency) if best else "Liên hệ"
            note = (
                "Gọn gàng, tối ưu chi phí (2 khách)"
                if rt == "superior"
                else "Rộng rãi có ban công/tầm nhìn đẹp (2–3 khách)"
                if rt == "deluxe"
                else "Không gian thượng hạng cho gia đình/VIP (3–4 khách)"
            )
            lines.append(f"• **{tiers[rt]['label']}**: từ **{p_str}/đêm** — {note}")

        rec_rt: RoomTypeId = (
            "suite"
            if (req.children > 0 or req.adults >= 3 or "gia dinh" in q or "tre em" in q)
            else "deluxe"
            if ("deluxe" in q or "view" in q)
            else "superior"
        )
        lines.append(
            f"👉 Với nhóm **{req.adults} người lớn, {req.children} trẻ em**, tôi khuyên bạn xem **{tiers[rec_rt]['label']}**."
        )
        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=[
                ChatAction(label=f"Xem {tiers[rec_rt]['label']}", path=f"/hotels/{hid}/rooms/{rec_rt}", variant="primary"),
                ChatAction(label="Đặt phòng ngay", path=f"/hotels/{hid}/book?room={rec_rt}", variant="secondary"),
            ],
            suggestions=["Nên đặt kênh nào giá tốt nhất?", "So sánh giá tất cả khách sạn"],
        )

    # 5. Business trip recommendation
    if any(k in q for k in ["cong tac", "business", "corporate", "doanh nghiep", "lam viec"]):
        rec_ids = [
            ds_id
            for ds_id in ("hanoi_business_hotel", "saigon_boutique_hotel")
            if ds_id in store.datasets
        ]
        lines = ["Cho chuyến **công tác**, hai khách sạn trung tâm tiện di chuyển và có gói Corporate Rate tốt nhất là:"]
        actions = []
        for ds_id in rec_ids:
            ds = store.datasets[ds_id]
            data, best, _ = _lowest_open_offer(ds_id, req.check_in, req.check_out, "superior")
            price_str = _fmt_vnd(best.retail_price, ds.currency) if best else "Liên hệ"
            lines.append(
                f"• **{ds.name}** ({ds.location}): từ **{price_str}/đêm** — wifi tốc độ cao, bàn làm việc riêng, gần khu hành chính/tài chính."
            )
            actions.append(
                ChatAction(
                    label=f"Xem {ds.location.split(',')[0]}",
                    path=f"/hotels/{ds_id}/rooms/superior",
                    variant="primary" if not actions else "secondary",
                )
            )
        lines.append("💡 Bạn nhớ tích ô **Tôi đi công tác** ở trang đặt phòng để áp dụng gói Khách Doanh nghiệp.")
        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=actions[:2],
            suggestions=["Nên đặt kênh nào giá tốt nhất?", "Tư vấn chọn Superior, Deluxe hay Suite"],
        )

    # 6. Specific destination / hotel inquiry
    if any(
        k in q
        for k in ["da nang", "my khe", "bien", "resort", "ha noi", "sai gon", "ho chi minh", "hcm", "lisbon", "nghi duong"]
    ):
        hid = target_hotel_id or "danang_beach_resort"
        ds = store.datasets[hid]
        tiers = HOTEL_ROOM_TIERS.get(hid, DEFAULT_ROOM_TIERS)
        data_sup, best_sup, _ = _lowest_open_offer(hid, req.check_in, req.check_out, "superior")
        _, best_dlx, _ = _lowest_open_offer(hid, req.check_in, req.check_out, "deluxe")
        lines = [
            f"**{ds.name}** ({ds.location}) là lựa chọn rất phù hợp cho kỳ nghỉ của bạn:",
            f"• Quy mô **{ds.capacity} phòng** · hiện còn **{data_sup.remaining_rooms} phòng trống** cho ngày {req.check_in} → {req.check_out}.",
            f"• **{tiers['superior']['label']}**: từ **{_fmt_vnd(best_sup.retail_price, ds.currency) if best_sup else 'Liên hệ'}/đêm**",
            f"• **{tiers['deluxe']['label']}**: từ **{_fmt_vnd(best_dlx.retail_price, ds.currency) if best_dlx else 'Liên hệ'}/đêm**",
        ]
        return ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:8]}",
            role="assistant",
            text="\n".join(lines),
            timestamp=_now_label(),
            actions=[
                ChatAction(label="Xem phòng Deluxe", path=f"/hotels/{hid}/rooms/deluxe", variant="primary"),
                ChatAction(label="Đặt phòng ngay", path=f"/hotels/{hid}/book?room=deluxe", variant="secondary"),
            ],
            suggestions=[
                "Tư vấn chọn Superior, Deluxe hay Suite",
                "Nên đặt kênh nào giá tốt nhất?",
            ],
        )

    # 7. Default helpful concierge reply
    hid = target_hotel_id or (datasets[0].id if datasets else "danang_beach_resort")
    ds = store.datasets[hid]
    data, best, _ = _lowest_open_offer(hid, req.check_in, req.check_out, "superior")
    price_str = _fmt_vnd(best.retail_price, ds.currency) if best else "Liên hệ"
    return ChatMessage(
        id=f"msg_{uuid.uuid4().hex[:8]}",
        role="assistant",
        text=(
            "Cảm ơn bạn đã nhắn tin! Hiện hệ thống đang có **4 điểm đến nổi bật** "
            "(Đà Nẵng, Hà Nội, TP. Hồ Chí Minh và Lisbon).\n"
            f"Gợi ý nhanh tại **{ds.name}**: còn **{data.remaining_rooms} phòng**, "
            f"giá từ **{price_str}/đêm** ({req.check_in} → {req.check_out}).\n"
            "Bạn có thể cho tôi biết **điểm đến**, **ngân sách (VD: dưới 3 triệu)** hoặc **mục đích (nghỉ dưỡng / công tác / gia đình)** để tôi chọn phòng chuẩn nhất nhé!"
        ),
        timestamp=_now_label(),
        actions=[
            ChatAction(label=f"Khám phá {ds.name}", path=f"/hotels/{hid}/rooms/superior", variant="primary"),
            ChatAction(label="Đặt phòng ngay", path=f"/hotels/{hid}/book", variant="secondary"),
        ],
        suggestions=DEFAULT_SUGGESTIONS[:4],
    )


@router.get("/history", response_model=list[ChatMessage])
def get_chat_history(current_user: UserAccount = Depends(get_current_user)) -> list[ChatMessage]:
    history = _CHAT_HISTORY.get(current_user.id)
    if not history:
        history = [_make_welcome(current_user)]
        _CHAT_HISTORY[current_user.id] = history
    return history


@router.post("/consult", response_model=ChatConsultResponse)
def consult_customer(
    req: ChatConsultRequest,
    current_user: UserAccount = Depends(get_current_user),
) -> ChatConsultResponse:
    history = _CHAT_HISTORY.setdefault(current_user.id, [_make_welcome(current_user)])
    user_msg = ChatMessage(
        id=f"msg_{uuid.uuid4().hex[:8]}",
        role="user",
        text=req.message.strip(),
        timestamp=_now_label(),
    )
    reply_msg = _build_reply(current_user, req)
    history.extend([user_msg, reply_msg])
    if len(history) > 50:
        _CHAT_HISTORY[current_user.id] = history[-50:]
    return ChatConsultResponse(user_message=user_msg, reply=reply_msg)


@router.delete("/history", response_model=list[ChatMessage])
def clear_chat_history(current_user: UserAccount = Depends(get_current_user)) -> list[ChatMessage]:
    fresh = [_make_welcome(current_user)]
    _CHAT_HISTORY[current_user.id] = fresh
    return fresh
