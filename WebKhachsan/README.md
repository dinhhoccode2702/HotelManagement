# StayYield RMS — Hệ thống Phân bổ Hạn ngạch Phòng & Định giá Động Khách sạn

Ứng dụng web dịch vụ mô phỏng chuỗi vận hành thực tế trong khách sạn:
**PMS (Dữ liệu phòng trống) → RMS (Littlewood / EMSR-b / Quy hoạch động + Định giá động) → Channel Manager (OTA & Website riêng)**.

## Ảnh minh họa giao diện

### Trang chủ & Tìm kiếm khách sạn
![Trang chủ StayYield Hotels & Resorts](docs/images/home-page.jpg)

### Trang chi tiết hạng phòng & Báo giá động VNĐ
![Chi tiết hạng phòng](docs/images/room-detail.jpg)

## Cấu trúc dự án (Full-Stack Monorepo)

```text
hotel-rms-web/
├── backend/                     # FastAPI + NumPy / SciPy / Pandas
│   ├── requirements.txt
│   └── app/
│       ├── core/config.py       # Cấu hình API & đường dẫn dữ liệu
│       ├── domain/schemas.py    # Pydantic v2 schemas
│       ├── repositories/store.py# Quản lý trạng thái & kho dữ liệu khách sạn
│       ├── services/
│       │   ├── dataset_calibrator.py  # Đọc & hiệu chỉnh CSV khách sạn ngoài
│       │   ├── rms_engine.py          # Littlewood, EMSR-b, QHĐ (DP), Định giá động
│       │   └── simulator.py           # Monte Carlo 300 đêm & đường biên Slide 11
│       ├── api/                 # Các router REST (/api/v1/*)
│       └── main.py              # Entrypoint FastAPI
├── data/                        # Bộ dữ liệu CSV thực tế của các khách sạn
│   ├── lisbon_city_hotel.csv    # Khách sạn Lisbon 225 phòng (Slide 8)
│   ├── danang_beach_resort.csv  # Resort Đà Nẵng 180 phòng
│   ├── hanoi_business_hotel.csv # Khách sạn Doanh nhân Hà Nội 120 phòng
│   └── saigon_boutique_hotel.csv# Boutique Sài Gòn 85 phòng
└── frontend/                    # React 19 + TypeScript + Vite + Tailwind CSS
    └── src/
        ├── app/App.tsx
        ├── api/client.ts
        ├── shared/
        └── features/            # layout, operations, booking-portal, simulation, datasets, guide
```

## Hỗ trợ Import dữ liệu khách sạn bên ngoài (CSV)

Vào tab **Dữ liệu & Import CSV** để:
- Chuyển đổi nhanh giữa 4 khách sạn mẫu (Lisbon, Đà Nẵng, Hà Nội, Sài Gòn).
- Tải file CSV mẫu (`/api/v1/datasets/template.csv`) hoặc upload file CSV đặt phòng bất kỳ (tự nhận diện định dạng Kaggle Hotel Booking Demand hoặc file xuất từ PMS với các cột `market_segment`, `adr`, `lead_time`, `is_canceled`, `rooms`).

## Khởi chạy dự án

### 1. Chạy Backend (FastAPI - port 8000)
```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Chạy Frontend (Vite - port 5173)
```powershell
cd frontend
npm install
npm run dev -- --port 5173
```
Truy cập `http://localhost:5173/`.
