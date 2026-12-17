# StayYield RMS — Hệ thống Phân bổ Hạn ngạch Phòng & Định giá Động Khách sạn

Ứng dụng web dịch vụ mô phỏng chuỗi vận hành thực tế trong khách sạn:
**PMS (Dữ liệu phòng trống) → RMS (Littlewood / EMSR-b / Quy hoạch động + Định giá động) → Channel Manager (OTA & Website riêng)**.

## Ảnh minh họa giao diện

### Trang chủ & Tìm kiếm khách sạn
![Trang chủ StayYield Hotels & Resorts](docs/images/home-page.jpg)

### Trang chi tiết hạng phòng & Báo giá động VNĐ
![Chi tiết hạng phòng](docs/images/room-detail.jpg)

## Kiến trúc 3 cổng vai trò (Multi-Page React Router)

1. **Bên Khách hàng** (`/`, `/hotels/:id/rooms/:roomType`, `/hotels/:id/book`, `/my-bookings`):
   - Tìm kiếm theo điểm đến, ngày nhận/trả phòng, số khách & công tác.
   - Xem chi tiết từng hạng phòng văn hóa địa phương với giá hiển thị thống nhất theo **VNĐ**.
   - **Trợ lý Tư vấn Đặt phòng** (`CustomerChatWidget`) tra cứu giá phòng thực tế theo ngân sách/điểm đến và dẫn thẳng tới trang đặt phòng.
2. **Bên Chủ khách sạn** (`/owner/operations`, `/owner/scenarios`, `/owner/simulation`, `/owner/datasets`, `/owner/guide`):
   - Cô lập dữ liệu riêng theo đúng khách sạn mà chủ tài khoản sở hữu (`hotel_id`).
   - Vận hành chuỗi 3 bước **PMS → RMS → Channel Manager** theo thời gian thực.
   - **Kịch bản Test trực quan**: Biểu đồ cột & 6 thẻ kịch bản kinh doanh (*Chuẩn T-30*, *EMSR-b*, *Cao điểm Lễ 30/4*, *Sát giờ G T-3*, *Sốc MICE*, *Mùa thấp điểm*) để xem trước và nạp thử tức thì.
   - **Gợi ý Mô hình theo Thời điểm 12 tháng**: Tự động khuyến nghị mô hình theo mùa vụ & dịp Lễ (tính trực tiếp từ CSV khi đủ ≥6 tháng dữ liệu, kèm chế độ ẩn/hiện chi tiết gọn gàng).
   - **Mô phỏng 5 Mô hình** (FCFS, Littlewood, EMSR-b, Quy hoạch động, QHĐ + Định giá động) & đường biên đánh đổi Doanh thu – Lấp đầy.
3. **Bên Quản trị viên** (`/admin/overview`, `/admin/datasets`, `/admin/users`, `/admin/audit`):
   - Giám sát toàn bộ các khách sạn, quản lý upload/kích hoạt/xóa bộ CSV, danh sách tài khoản 3 bên và nhật ký đơn đặt phòng + đồng bộ Channel Manager.

## Tài khoản Demo (Mật khẩu chung: `123456`)

| Vai trò | Email | Phạm vi truy cập |
| :--- | :--- | :--- |
| **Khách hàng** | `khachhang@stayyield.vn` | Đặt phòng, hỏi Trợ lý Tư vấn, quản lý Đơn của tôi |
| **Chủ khách sạn (Slide 8)** | `chukhachsan@stayyield.vn` | Chỉ xem & điều phối `Lisbon City Hotel (225 phòng)` |
| **Chủ khách sạn Đà Nẵng** | `danang@stayyield.vn` | Chỉ xem & điều phối `Da Nang Oceanfront Resort (180 phòng)` |
| **Chủ khách sạn Hà Nội** | `hanoi@stayyield.vn` | Chỉ xem & điều phối `Hanoi Grand Business Hotel (120 phòng)` |
| **Chủ khách sạn Sài Gòn** | `saigon@stayyield.vn` | Chỉ xem & điều phối `Saigon Boutique Hotel (85 phòng)` |
| **Quản trị viên (Admin)** | `admin@stayyield.vn` | Toàn hệ thống |

## Cấu trúc dự án (Full-Stack Monorepo)

```text
hotel-rms-web/
├── backend/                          # FastAPI + NumPy / SciPy / Pandas
│   ├── requirements.txt
│   ├── tests/
│   │   └── test_rms_and_api.py       # 14 pytest tests (RMS engine, CSV 12-month calibrator, RBAC & API)
│   └── app/
│       ├── core/                     # Cấu hình API, JWT-like HMAC token & phân quyền
│       ├── domain/schemas.py         # Pydantic v2 schemas
│       ├── repositories/store.py     # Trạng thái PMS/RMS, kịch bản test & cô lập chủ khách sạn
│       ├── services/
│       │   ├── dataset_calibrator.py # Đọc & hiệu chỉnh CSV khách sạn ngoài (hỗ trợ thống kê 12 tháng)
│       │   ├── rms_engine.py         # Littlewood, EMSR-b, QHĐ (DP), Định giá động
│       │   ├── seasonal_advisor.py   # Gợi ý mô hình tự động theo 12 tháng & dịp Lễ
│       │   └── simulator.py          # Monte Carlo 300 đêm & đường biên Slide 11
│       ├── api/                      # auth, admin, datasets, pms, rms, bookings, channel_manager, simulations, chat
│       └── main.py                   # Entrypoint FastAPI
├── data/                             # 4 bộ dữ liệu mẫu chuẩn (.csv)
├── demo_csv/                         # CSV thực tế trích từ public Hotel Booking Demand (Algarve & Lisbon)
├── docs/images/                      # Ảnh minh họa giao diện
└── frontend/                         # React 19 + TypeScript + React Router + Vite + Tailwind CSS v4
    └── src/
        ├── app/App.tsx               # Lazy code-splitting theo vai trò người dùng
        ├── api/client.ts
        ├── shared/
        └── features/                 # auth, customer (+ChatWidget), owner (+ScenarioGallery), admin, operations, simulation, datasets, guide
```

## Hỗ trợ Import dữ liệu khách sạn bên ngoài (CSV)

Vào tab **Dữ liệu & Import CSV** để:
- Chuyển đổi giữa 4 khách sạn mẫu chuẩn hoặc tải lên file CSV lịch sử đặt phòng bất kỳ (tương thích định dạng Kaggle *Hotel Booking Demand* như 2 file mẫu sẵn trong `demo_csv/`, hoặc tải file mẫu từ `/api/v1/datasets/template.csv`).
- Cột bắt buộc: phân khúc (`market_segment` / `segment`) và giá phòng (`adr` / `price`). Cột tùy chọn: `lead_time`, `is_canceled`, `rooms`.

## Khởi chạy & Kiểm thử dự án

### 1. Chạy Backend (FastAPI - port 8000)
```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Chạy kiểm thử tự động Backend (`pytest`)
```powershell
cd backend
python -m pytest -v
```

### 3. Chạy & Build Frontend (Vite - port 5173)
```powershell
cd frontend
npm install
npm run dev -- --port 5173
# Kiểm tra TypeScript & build production (React.lazy code-splitting):
npm run build
```
Truy cập `http://localhost:5173/`.
