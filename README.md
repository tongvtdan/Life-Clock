# Đồng Hồ Cuộc Đời 24 Giờ

> *"Nếu cả cuộc đời chỉ gói gọn trong 24 tiếng đồng hồ, lúc này của bạn đang là mấy giờ?"*

**Đồng Hồ Cuộc Đời 24 Giờ** là ứng dụng web tối giản giúp bạn trực quan hóa quỹ thời gian của cuộc đời trên một mặt đồng hồ 24 giờ đa cung màu, đồng thời mở ra không gian riêng tư để lưu giữ nhật ký ký ức (quá khứ & hiện tại) và lập kế hoạch mục tiêu (tương lai) cho từng giai đoạn.

---

## Tính năng nổi bật

- **Mặt đồng hồ 24 giờ đa cung màu tương tác**
  - Chia trọn 24 giờ thành **8 cung giai đoạn cuộc đời** với bảng màu riêng biệt, tự động chuyển sắc độ theo quá khứ, hiện tại và tương lai.
  - Kéo trực tiếp nút kim trên mặt đồng hồ để thử thay đổi tuổi, hoặc chạm vào từng cung màu để mở không gian ghi chép ngay bên dưới.
  - Chế độ **Chạy theo thời gian thực** mô phỏng tốc độ trôi thật của quỹ thời gian đời người đến từng phần nghìn giây.
- **Nhật ký & Kế hoạch theo từng cung giai đoạn**
  - Tự động nhận diện giai đoạn **Đã qua**, **Đang sống** hay **Tương lai** để mở đúng chế độ **Nhật ký** hoặc **Kế hoạch** (vẫn có thể chuyển linh hoạt giữa hai chế độ).
  - **Nhật ký kỷ niệm**: gắn mốc tuổi cụ thể, chọn trạng thái cảm xúc (*Biết ơn, Tự hào, Bình yên, Trăn trở, Hào hứng, Trưởng thành*) và chỉnh sửa bất cứ lúc nào.
  - **Kế hoạch tương lai**: checklist mục tiêu có tuổi dự kiến, đánh dấu hoàn thành theo tiến độ và khung ghi chú tầm nhìn tự động lưu.
  - **Câu hỏi chiêm nghiệm gợi ý**: mỗi khung giờ có sẵn 3 câu hỏi riêng để khơi gợi cảm hứng viết.
- **Bố cục tách gọn, tập trung vào trải nghiệm ngắm đồng hồ**
  - **Đồng hồ**: không gian tĩnh lặng chỉ xoay quanh mặt đồng hồ và khung ghi chép mở rộng khi chọn cung.
  - **Giai đoạn**: tổng quan ý nghĩa 8 khung giờ cùng mốc tuổi quy đổi và số lượng ghi chú đã lưu.
  - **Nhật ký**: cuốn sổ cuộc đời tổng hợp toàn bộ kỷ niệm theo dòng tuổi tác và kế hoạch, hỗ trợ lọc theo loại và cảm xúc.
  - **Cài đặt**: điều chỉnh tuổi hiện tại, chọn mốc tuổi thọ kỳ vọng (`60 năm`, `80 năm`, hoặc tùy chỉnh `40 – 120 năm`) và xem các chỉ số quy đổi thời gian.
- **Riêng tư cục bộ & Sao lưu chủ động**
  - Toàn bộ cấu hình, nhật ký và kế hoạch được lưu cục bộ trên trình duyệt (`localStorage`), không yêu cầu đăng nhập.
  - Hỗ trợ xuất **Bản đọc Nhật ký (`.md`)**, tải **Tệp sao lưu toàn phần (`.json`)** và **Khôi phục từ tệp `.json`**.

---

## 8 Giai đoạn trên mặt đồng hồ 24 giờ

| Khung giờ | Giai đoạn | Ý nghĩa | Mốc tuổi (theo 60 năm) | Mốc tuổi (theo 80 năm) |
| :--- | :--- | :--- | :--- | :--- |
| `00:00 – 05:00` | Đêm sâu | Giấc ngủ sâu để lớn lên | 0 – 12,5 tuổi | 0 – 16,7 tuổi |
| `05:00 – 08:00` | Bình minh | Bình minh & chuẩn bị hành trang | 12,5 – 20 tuổi | 16,7 – 26,7 tuổi |
| `08:00 – 12:00` | Ca sáng | Khởi động & thử sai | 20 – 30 tuổi | 26,7 – 40 tuổi |
| `12:00 – 13:00` | Nghỉ trưa | Khoảng lặng giữa ngày | 30 – 32,5 tuổi | 40 – 43,3 tuổi |
| `13:00 – 17:00` | Ca chiều | Giờ cao điểm | 32,5 – 42,5 tuổi | 43,3 – 56,7 tuổi |
| `17:00 – 20:00` | Hoàng hôn | Tan tầm hay... tăng ca? | 42,5 – 50 tuổi | 56,7 – 66,7 tuổi |
| `20:00 – 22:00` | Buổi tối | Quây quần & thu dọn | 50 – 55 tuổi | 66,7 – 73,3 tuổi |
| `22:00 – 24:00` | Đêm muộn | Tắt đèn & bình yên | 55 – 60 tuổi | 73,3 – 80 tuổi |

---

## Công nghệ sử dụng

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Lucide React** (biểu tượng giao diện)
- **SVG tương tác** kết hợp `requestAnimationFrame` cho chuyển động kim và chế độ chạy thực tế
- **Web `localStorage`** cho lưu trữ cục bộ an toàn

---

## Chạy ứng dụng trên máy cục bộ

### Yêu cầu

- Node.js 18+ và npm

### Cài đặt & khởi chạy

```bash
# Cài đặt thư viện
npm install

# Chạy máy chủ phát triển tại http://localhost:3000
npm run dev
```

### Các lệnh hữu ích khác

```bash
# Kiểm tra kiểu TypeScript
npm run lint

# Đóng gói bản sản phẩm (production build)
npm run build

# Xem trước bản đóng gói
npm run preview
```

---

## Lưu trữ & Sao lưu dữ liệu

Ứng dụng lưu dữ liệu trực tiếp trong trình duyệt của bạn theo hai khóa cục bộ:

- `life-clock-24h-prefs-v1`: tuổi hiện tại và mốc tuổi thọ kỳ vọng.
- `life-clock-24h-journal-v1`: toàn bộ kỷ niệm, checklist mục tiêu và ghi chú tầm nhìn theo từng giai đoạn.

Để tránh mất dữ liệu khi xóa bộ nhớ trình duyệt hoặc chuyển thiết bị, hãy dùng nút **Sao lưu** trên thanh điều hướng để tải tệp `.json` (khôi phục lại được đầy đủ) hoặc `.md` (lưu giữ để đọc lại).
