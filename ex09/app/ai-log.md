# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Liệt kê hành vi API mà bộ test chưa canh, làm hỏng 1 chỗ để xác nhận test vẫn xanh, viết thêm >= 3 test giữ hành vi rồi làm hỏng từng chỗ để thấy đỏ và commit, sau đó tách xử lý lịch đặt ra `server/bookings.js` mà không sửa test. | Agent khởi tạo Git (`9001557`), chứng minh bộ test cũ vẫn xanh khi hỏng lọc `owner`, viết 4 test trong `tests/api-characterization.test.js` (`4fe1ae8`), kiểm chứng cả 4 test đều đỏ khi làm hỏng từng chỗ, rồi tách `server/bookings.js` (`0050668`). | Chạy `npm test` (`13/13` pass), kiểm `git status` và `git diff --stat -- tests` (trống). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9, pass 9, fail 0` | Không có | `9001557` |
| Sau khi thêm test giữ hành vi | `npm test` | `tests 13, pass 13, fail 0` | Không có | `4fe1ae8` |
| Sau khi tách `server/bookings.js` | `npm test` | `tests 13, pass 13, fail 0` | Không có | `0050668` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trước khi thêm test: đổi `WHERE b.owner = ?` thành `WHERE 1=1 OR b.owner = ?` | **Xanh** (`9/9` pass) | Khôi phục `server/index.js` và viết thêm test giữ hành vi cho `owner` cùng 3 hành vi khác. |
| Sau khi thêm test: lần lượt làm hỏng lọc `bookedSlots`, lọc `owner`, `skipConflicts`, và `date >= existing.date` | **Đỏ** (mỗi lần hỏng làm đúng 1 test tương ứng trong `api-characterization.test.js` fail) | Khôi phục từng chỗ bằng `git checkout -- server/index.js`, chạy lại `npm test` xác nhận `13/13` pass. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Thiếu gì:** Bước mở web đi qua 3 màn hình (`Đặt phòng`, `Phòng họp`, `Lịch của tôi`) và chụp ảnh màn hình chưa thực hiện tự động được do Chrome trên máy chưa bật remote debugging (`DevToolsActivePort` `ENOENT`).
- **Phát hiện bằng cách nào:** Công cụ trình duyệt báo lỗi `ENOENT` khi tìm `DevToolsActivePort`.
- **Đã xử lý và kiểm lại ra sao:** Đã kiểm chứng toàn bộ API qua `npm test` (`13/13` pass) và `git diff --stat -- tests` (trống), đồng thời ghi hướng dẫn chụp ảnh bổ sung vào `evidence/`.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `tests/api-characterization.test.js` canh 4 hành vi trước đây bị bỏ trống:
    1. Gửi `GET /api/rooms?date=2099-08-10` sau khi đặt 3 lịch (trong đó 1 lịch đã hủy), mong `bookedSlots` chỉ còn 2 lịch `'booked'` xếp theo giờ tăng dần.
    2. Gửi `GET /api/bookings?owner=An`, mong chỉ nhận các lịch của `An`.
    3. Gửi `POST /api/bookings` với `repeatWeekly: true, weeks: 3, skipConflicts: true` khi tuần 2 bị chặn, mong `201`, `createdCount === 2`, `dates` chỉ gồm tuần 1 và tuần 3.
    4. Gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'following'}` ở buổi thứ 2 trong chuỗi 3 buổi, mong `200`, buổi 1 giữ `'booked'`, buổi 2 và 3 chuyển `'cancelled'`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test trường hợp `POST /api/bookings` lặp tuần khi tất cả các tuần đều trùng (`availableDates.length === 0` trả `409`), hoặc `weeks` ngoài `2..12` trả `400`.
  - Chưa test gọi hủy bằng phương thức `POST /api/bookings/:id/cancel` (route hỗ trợ cả `PATCH` và `POST`).
  - Chưa có test E2E tự động cho 3 màn hình giao diện React.
