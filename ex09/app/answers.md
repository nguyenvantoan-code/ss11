# Câu trả lời bài tập ex09 (Bổ sung test giữ hành vi & tách `server/bookings.js`)

## 1. Các hành vi API mà bộ test ban đầu chưa canh

Bộ test ban đầu (`tests/booking-basics.test.js`, 9 test) chưa kiểm tra các hành vi sau trong `server/index.js`:

1. `GET /api/rooms?date=YYYY-MM-DD`: trả về `bookedSlots` theo thứ tự `startTime ASC` và loại bỏ các lịch đã hủy (`status = 'cancelled'`).
2. `GET /api/bookings?owner=...`: lọc danh sách lịch đặt theo đúng `owner`.
3. `POST /api/bookings` với `repeatWeekly: true, skipConflicts: true`: bỏ qua các tuần trùng giờ, chỉ tạo các tuần còn trống, trả về `201` với `createdCount`, `seriesId`, `dates`.
4. `POST /api/bookings` với `repeatWeekly: true` khi tất cả tuần đều trùng (`availableDates.length === 0`) hoặc `weeks` ngoài khoảng `2..12`: trả về `409` / `400`.
5. `PATCH /api/bookings/:id/cancel` với `scope: 'following'`: chỉ hủy các buổi chưa bắt đầu từ `existing.date` trở đi, giữ nguyên các buổi trước đó và các buổi đã bắt đầu/đã qua; trả `409` nếu toàn bộ các buổi còn lại đều đã bắt đầu/đã qua.

**Kiểm tra thử bằng cách làm hỏng trước khi viết test mới:**
- Sửa `WHERE b.owner = ?` thành `WHERE 1=1 OR b.owner = ?` trong `server/index.js`.
- Chạy `npm test`: cả 9 test ban đầu vẫn **xanh (`9 pass, 0 fail`)**, chứng minh bộ test cũ chưa canh hành vi lọc `owner`. Đã khôi phục lại `git checkout -- server/index.js`.

## 2. Bộ test giữ hành vi mới & kiểm chứng bằng cách làm hỏng từng chỗ

Tệp test mới: `tests/api-characterization.test.js` (4 test).
Sau khi viết, tất cả 13 test xanh (`evidence/test-characterization.txt`). Thử làm hỏng từng chỗ trong `server/index.js` để xác nhận từng test đều bắt được lỗi (chuyển đỏ):

| Test mới | Chỗ làm hỏng để thử | Kết quả |
|---|---|---|
| 1. `GET /api/rooms?date` trả `bookedSlots` và bỏ lịch đã hủy | Bỏ điều kiện `AND status = 'booked'` ở truy vấn slot | **Đỏ** (`not ok 1`, `# fail 1`) |
| 2. `GET /api/bookings?owner` lọc đúng người đặt | Sửa `WHERE b.owner = ?` thành `WHERE 1=1 OR b.owner = ?` | **Đỏ** (`not ok 2`, `# fail 1`) |
| 3. `POST /api/bookings` với `skipConflicts: true` | Bỏ `&& !skipConflicts` ở nhánh kiểm tra trùng một phần | **Đỏ** (`not ok 3`, `# fail 1`) |
| 4. `PATCH .../cancel` với `scope: 'following'` | Sửa `AND date >= ?` thành `AND (date = ? OR 1=1)` | **Đỏ** (`not ok 4`, `# fail 1`) |

Đã commit riêng tệp test mới tại `4fe1ae8`.

## 3. Tách `server/bookings.js` & kiểm tra sau khi tách

- Tách `listBookings`, `createBooking`, `cancelBooking` (cùng các hàm phụ trợ ngày/giờ) từ `server/index.js` sang `server/bookings.js` (commit `0050668`).
- Chạy `npm test` ([evidence/test-after-refactor.txt](file:///c:/Users/Toan/Downloads/homework-session-11-bank/ex09/app/evidence/test-after-refactor.txt)): `tests 13, pass 13, fail 0`.
- Kiểm tra `git diff --stat -- tests`: **trống** (không sửa bất kỳ tệp test nào trong lúc tách).
- Kiểm tra trên giao diện web (`http://localhost:5190`): chưa chụp được ảnh tự động vì Chrome trên máy chưa bật remote debugging (`DevToolsActivePort` `ENOENT`). Cần mở `npm run server` và `npm run dev`, đi qua 3 màn hình (`Đặt phòng`, `Phòng họp`, `Lịch của tôi`) và lưu ảnh chụp vào `evidence/`.
