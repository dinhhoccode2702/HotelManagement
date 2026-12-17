from pathlib import Path
import sys

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.domain.schemas import HotelState
from app.main import app
from app.repositories.store import store
from app.services.dataset_calibrator import calibrate_csv_bytes
from app.services.rms_engine import evaluate_rms_decision, solve_emsrb, solve_littlewood

client = TestClient(app)


def _login(email: str, password: str = "123456") -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_emsrb_nested_protection_monotonic():
    profile = store.get_active_profile("lisbon_city_hotel")
    remaining = 60
    protection, booking_limits = solve_emsrb(profile, remaining_rooms=remaining, days_left=30, demand_scale=1.0)

    segs = profile.segments
    assert protection[segs[0].id] == 0
    assert booking_limits[segs[0].id] == remaining

    prot_values = [protection[s.id] for s in segs]
    bl_values = [booking_limits[s.id] for s in segs]
    assert prot_values == sorted(prot_values)
    assert bl_values == sorted(bl_values, reverse=True)
    for bl in bl_values:
        assert 0 <= bl <= remaining


def test_dp_pricing_scarcity_raises_price_and_locks_low_segments():
    profile = store.get_active_profile("lisbon_city_hotel")
    abundant_state = HotelState(
        dataset_id=profile.id,
        total_rooms=profile.capacity,
        remaining_rooms=120,
        days_left=30,
        demand_scale=0.7,
        elasticity=1.0,
        occupancy_bias=0.0,
        active_policy="dp_pricing",
    )
    scarce_state = HotelState(
        dataset_id=profile.id,
        total_rooms=profile.capacity,
        remaining_rooms=10,
        days_left=15,
        demand_scale=1.3,
        elasticity=1.0,
        occupancy_bias=0.0,
        active_policy="dp_pricing",
    )

    dec_abundant = evaluate_rms_decision(profile, abundant_state)
    dec_scarce = evaluate_rms_decision(profile, scarce_state)

    assert dec_scarce.shadow_price > dec_abundant.shadow_price
    assert dec_scarce.headline_multiplier >= dec_abundant.headline_multiplier
    assert dec_scarce.closed_segments_count >= dec_abundant.closed_segments_count


def test_littlewood_protects_top_segment():
    profile = store.get_active_profile("danang_beach_resort")
    remaining = 50
    y1, bl_low, p1, p2 = solve_littlewood(profile, remaining_rooms=remaining, days_left=20, demand_scale=1.0)
    assert p1 > p2
    assert y1 >= 0
    assert bl_low == max(0, remaining - y1)


def test_calibrate_csv_bytes_filters_canceled_and_maps_segments():
    csv_text = (
        "market_segment,adr,lead_time,is_canceled,rooms\n"
        "Direct,4200000,15,0,1\n"
        "Booking.com,3500000,45,0,2\n"
        "Khách đoàn,2600000,90,0,3\n"
        "Đại lý,2700000,60,0,1\n"
        "Corporate,2500000,5,0,1\n"
        "Online TA,3900000,30,1,1\n"
        "Direct,0,10,0,1\n"
    ).encode("utf-8")

    profile = calibrate_csv_bytes(
        csv_text,
        dataset_id="test_custom_hotel",
        name="Khách sạn Kiểm thử",
        location="Đà Nẵng, Việt Nam",
        capacity=120,
        currency="VND",
        ota_commission=0.15,
    )

    assert profile.total_rows == 7
    assert profile.canceled_rows == 1
    assert profile.valid_bookings == 5
    assert len(profile.segments) == 5
    assert {s.id for s in profile.segments} == {"direct", "online_ta", "groups", "offline_ta", "corporate"}


def test_calibrate_real_public_csv():
    sample_path = BACKEND_DIR.parent / "demo_csv" / "algarve_resort_hotel_real.csv"
    if not sample_path.exists():
        pytest.skip("demo_csv/algarve_resort_hotel_real.csv not present")

    profile = calibrate_csv_bytes(
        sample_path.read_bytes(),
        dataset_id="algarve_test",
        name="Algarve Resort Hotel",
        location="Algarve, Bồ Đào Nha",
        capacity=200,
        currency="EUR",
        ota_commission=0.18,
    )
    assert profile.total_rows == 6000
    assert profile.valid_bookings > 2000
    assert profile.months_covered == 12
    assert len(profile.monthly_demand_index) == 12


def test_health_endpoint():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_rbac_customer_blocked_from_owner_and_admin():
    tok = _login("khachhang@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    res_pms = client.get("/api/v1/pms/state", headers=headers)
    res_admin = client.get("/api/v1/admin/overview", headers=headers)
    assert res_pms.status_code == 403
    assert res_admin.status_code == 403


def test_owner_tenant_isolation():
    tok = _login("danang@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    res_ds = client.get("/api/v1/datasets", headers=headers)
    assert res_ds.status_code == 200
    body = res_ds.json()
    assert len(body["datasets"]) == 1
    assert body["datasets"][0]["id"] == "danang_beach_resort"

    res_forbidden = client.post("/api/v1/datasets/lisbon_city_hotel/activate", headers=headers)
    assert res_forbidden.status_code == 403


def test_owner_six_scenarios_and_presets():
    tok = _login("chukhachsan@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    res_sc = client.get("/api/v1/pms/scenarios", headers=headers)
    assert res_sc.status_code == 200
    scenarios = res_sc.json()["scenarios"]
    assert len(scenarios) == 6
    ids = {s["id"] for s in scenarios}
    assert {"slide8", "slide5", "scarce", "last_minute_rush", "group_block", "low_season"} == ids

    try:
        res_rush = client.post("/api/v1/pms/preset", headers=headers, json={"preset": "last_minute_rush"})
        assert res_rush.status_code == 200
        assert res_rush.json()["state"]["days_left"] == 3
    finally:
        res_restore = client.post("/api/v1/pms/preset", headers=headers, json={"preset": "slide8"})
        assert res_restore.status_code == 200


def test_customer_chat_consult_and_reset():
    tok = _login("khachhang@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    res_hist = client.get("/api/v1/chat/history", headers=headers)
    assert res_hist.status_code == 200
    assert len(res_hist.json()) >= 1

    res_consult = client.post(
        "/api/v1/chat/consult",
        headers=headers,
        json={"message": "phòng dưới 3.5 triệu", "check_in": "2026-04-30", "check_out": "2026-05-01"},
    )
    assert res_consult.status_code == 200
    reply = res_consult.json()["reply"]
    assert len(reply["actions"]) >= 1

    res_del = client.delete("/api/v1/chat/history", headers=headers)
    assert res_del.status_code == 200
    assert len(res_del.json()) == 1


def test_customer_booking_and_cancel_restores_inventory():
    tok = _login("khachhang@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    before_res = client.get("/api/v1/datasets/danang_beach_resort/public-offers", headers=headers)
    assert before_res.status_code == 200
    before_rooms = before_res.json()["remaining_rooms"]

    bk_res = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "dataset_id": "danang_beach_resort",
            "channel_id": "web_direct",
            "guest_name": "Pytest Guest",
            "rooms": 1,
            "check_in": "2026-04-30",
            "check_out": "2026-05-01",
            "adults": 2,
            "children": 0,
            "room_type": "superior",
        },
    )
    assert bk_res.status_code == 200, bk_res.text
    booking_id = bk_res.json()["booking"]["id"]

    after_book = client.get("/api/v1/datasets/danang_beach_resort/public-offers", headers=headers).json()["remaining_rooms"]
    assert after_book == before_rooms - 1

    cancel_res = client.delete(f"/api/v1/bookings/{booking_id}", headers=headers)
    assert cancel_res.status_code == 200

    after_cancel = client.get("/api/v1/datasets/danang_beach_resort/public-offers", headers=headers).json()["remaining_rooms"]
    assert after_cancel == before_rooms


def test_seasonal_advisor_12_months_and_holiday_boost():
    tok = _login("danang@stayyield.vn")
    headers = {"Authorization": f"Bearer {tok}"}

    res_hol = client.get("/api/v1/rms/seasonal-advisor?target_date=2026-04-30", headers=headers)
    assert res_hol.status_code == 200
    body_hol = res_hol.json()
    assert len(body_hol["months"]) == 12
    assert body_hol["recommendation"]["holiday_note"] is not None
    assert body_hol["recommendation"]["recommended_policy"] == "dp_pricing"

    res_low = client.get("/api/v1/rms/seasonal-advisor?month=10", headers=headers)
    assert res_low.status_code == 200
    body_low = res_low.json()
    assert body_low["recommendation"]["season_tier"] == "low"
    assert body_low["recommendation"]["recommended_policy"] == "fcfs"


def test_seasonal_advisor_respects_hotel_location():
    tok_dn = _login("danang@stayyield.vn")
    tok_lis = _login("chukhachsan@stayyield.vn")

    res_dn = client.get("/api/v1/rms/seasonal-advisor?month=1", headers={"Authorization": f"Bearer {tok_dn}"})
    res_lis = client.get("/api/v1/rms/seasonal-advisor?month=1", headers={"Authorization": f"Bearer {tok_lis}"})
    assert res_dn.status_code == 200
    assert res_lis.status_code == 200

    assert res_dn.json()["seasonality_profile_label"] != res_lis.json()["seasonality_profile_label"]
    assert res_lis.json()["recommendation"]["recommended_policy"] == "fcfs"


def test_seasonal_advisor_uses_empirical_csv_when_12_months_present():
    from app.services.seasonal_advisor import build_seasonal_advisor

    city_path = BACKEND_DIR.parent / "demo_csv" / "lisbon_city_hotel_real.csv"
    if not city_path.exists():
        pytest.skip("demo_csv/lisbon_city_hotel_real.csv not present")

    profile = calibrate_csv_bytes(
        city_path.read_bytes(),
        dataset_id="lisbon_12m",
        name="Lisbon Real 12M",
        location="Lisbon, Bồ Đào Nha",
        capacity=225,
        currency="EUR",
        ota_commission=0.15,
    )
    advisor = build_seasonal_advisor(profile, month=8)
    assert advisor["data_source"] == "empirical_csv"
    assert advisor["months_covered"] == 12
    assert all(m["bookings_count"] is not None and m["bookings_count"] > 0 for m in advisor["months"])


