# EV Maps - Tìm & Điều Hướng Trạm Sạc

Ứng dụng web mô phỏng bản đồ và điều hướng đến trạm sạc xe điện tại khu vực Vĩnh Long - Cần Thơ - Trà Vinh. Giao diện lấy cảm hứng từ Google Maps và hỗ trợ cả máy tính lẫn thiết bị di động.

## Tính năng

- Bản đồ tương tác với khả năng kéo, thu phóng và chọn trạm sạc.
- Tìm trạm sạc và lọc theo trạng thái còn trống, công suất nhanh hoặc phạm vi pin.
- Tính toán tuyến đường bằng thuật toán Dijkstra hoặc A*.
- Ước tính khoảng cách, thời gian, giao thông và pin còn lại khi đến trạm.
- Điều hướng từng bước với mô phỏng xe di chuyển.
- Theo dõi trạng thái đầu sạc: trống, đang sử dụng, đầy hoặc bảo trì.
- Cấu hình loại xe, dung lượng pin, mức tiêu thụ và tốc độ mô phỏng.
- Chuyển đổi lớp bản đồ mặc định, vệ tinh và giao thông.
- Mô phỏng IoT tự động thay đổi trạng thái các trạm sạc.
- Tạo mã QR để truy cập ứng dụng từ điện thoại trong cùng mạng LAN.

## Yêu cầu

- Hệ điều hành Windows để sử dụng file `chay-web.bat`.
- Node.js được khuyến nghị để chạy máy chủ web và truy cập qua mạng LAN.
- Google Chrome hoặc Cốc Cốc. Nếu không cài Node.js, trình duyệt có thể mở trực tiếp `index.html`.

Không cần cài thêm thư viện Node.js.

## Chạy ứng dụng

### Cách nhanh trên Windows

Chạy file:

```bat
chay-web.bat
```

Script sẽ khởi động máy chủ trên cổng `8080`, tự tìm cổng `8081` đến `8090` nếu cổng `8080` đã được sử dụng, sau đó mở trình duyệt.

### Chạy bằng Node.js

Từ thư mục dự án:

```bat
node server.js
```

Để khởi động máy chủ và mở trình duyệt tự động:

```bat
node server.js --open
```

Sau đó truy cập:

- Máy tính: `http://localhost:8080`
- Điện thoại trong cùng mạng LAN: sử dụng địa chỉ IP LAN được máy chủ in ra trong cửa sổ terminal.

## Cấu trúc dự án

| Tệp | Mô tả |
|---|---|
| `index.html` | Giao diện chính của ứng dụng |
| `style.css` | Kiểu dáng, responsive và hiệu ứng giao diện |
| `script.js` | Dữ liệu bản đồ, đồ thị tuyến đường, mô phỏng xe, pin và trạm sạc |
| `server.js` | Máy chủ HTTP Node.js, phát hiện cổng và cung cấp địa chỉ LAN |
| `chay-web.bat` | Script khởi động nhanh trên Windows |
| `ev-maps-mobile.html` | Phiên bản HTML tự chứa CSS và JavaScript để tạo hoặc mở trên thiết bị di động |

## API cục bộ

Máy chủ cung cấp endpoint:

- `GET /api/ip` - trả về tên ứng dụng, cổng đang hoạt động và danh sách địa chỉ IPv4 LAN.

## Ghi chú

- Dữ liệu trạm sạc, giao thông và trạng thái sử dụng là dữ liệu mô phỏng.
- Ứng dụng không gọi dịch vụ bản đồ hoặc định vị GPS thời gian thực.
- Một số thư viện font được tải từ Google Fonts nên cần kết nối internet để hiển thị đầy đủ font.
