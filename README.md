# MemeLab: tạo Meme và GIF

Ứng dụng web chạy hoàn toàn trên trình duyệt (không cần máy chủ). Mở `index.html` bằng Chrome hoặc Edge.

## Các trang (sitemap)
Hồ sơ cá nhân (`../../index.html`) → MemeLab:

| Trang | File HTML | Chức năng | File JS riêng |
|---|---|---|---|
| Tạo Meme (trang chủ MemeLab) | `index.html` | Ảnh nền, chữ, nhãn dán, bộ lọc, vẽ tay, xuất PNG/JPG, xuất GIF từ meme, lưu bản nháp | `editor.js`, `meme.js` |
| GIF từ ảnh | `gif-tu-anh.html` | Nhiều ảnh thành GIF, chuyển cảnh, chú thích | `slide.js` |
| Video → GIF | `video-gif.html` | Cắt đoạn video, chọn khung hình/giây | `video.js` |
| Bản nháp | `ban-nhap.html` | Xem, mở lại, xóa bản nháp | `draft.js` |
| Sơ đồ trang | `so-do-trang.html` | Sơ đồ và danh sách mọi trang, bấm để đi tới | (không cần JS) |

Mọi trang đều có thanh điều hướng 5 mục, đường dẫn "Hồ sơ › MemeLab › …" và nút **Quay về** (về MemeLab và về trang Hồ sơ).

## Cấu trúc thư mục
- `style.css`: giao diện chung cho mọi trang.
- `common.js`: hàm dùng chung (thông báo, tải file, hiện kết quả GIF, đọc bản nháp).
- `gif.js`: bộ mã hóa GIF89a tự viết (median-cut + LZW).
- `editor.js`: trình chỉnh sửa meme (canvas, lớp, bộ lọc, lịch sử), chỉ dùng ở trang Tạo Meme.
- `meme.js`, `slide.js`, `video.js`, `draft.js`: mã riêng của từng trang.

Bản nháp lưu trong `localStorage` của trình duyệt (tối đa 10 bản), dùng chung giữa các trang.
