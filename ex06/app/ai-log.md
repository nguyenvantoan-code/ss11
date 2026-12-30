# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Đề bài ex06/app: làm trọn một vòng Red, Green, Refactor cho quy tắc "chỉ hủy được lịch chưa bắt đầu" theo 3 tiêu chí trong `docs/criteria.md`. | Agent đã `git init` và commit bản gốc (`ab88bc0`), chạy test nền (`8/8` pass). Pha Đỏ viết `tests/cancel-started.test.js` (`9 pass, 3 fail`) và commit riêng (`7f7048e`). Pha Xanh sửa `server/index.js` (`12/12` pass, `18e1898`). Pha Dọn tách `getServerNow` và `isBookingUnstarted` (`12/12` pass, `02e176c`). | Kiểm tra từng output `npm test`, `git status`, `git diff --stat` và lưu vào `evidence/`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có | `ab88bc0` |
| Đỏ (nếu bài có) | `npm test` | `tests 12, pass 9, fail 3` | Test 10 & 11: `200 !== 409`; Test 12: `'cancelled' !== 'booked'` | `7f7048e` |
| Xanh | `npm test` | `tests 12, pass 12, fail 0` | Không có | `18e1898` |
| Dọn | `npm test` | `tests 12, pass 12, fail 0` | Không có | `02e176c` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi điều kiện trong `isBookingUnstarted` ở `server/index.js` thành `true \|\| booking.date > serverNow.today` (luôn coi mọi lịch là chưa bắt đầu) | Đỏ (`tests 12, pass 9, fail 3` — đúng 3 test mới ở `cancel-started.test.js` fail) | Khôi phục `git checkout -- server/index.js` và chạy lại `npm test` xác nhận xanh (`12/12` pass). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Ở pha Xanh, test 12 trong `tests/cancel-started.test.js` bị lỗi `409 !== 201` khi tạo lịch test (dù chưa tới bước hủy), buộc phải thêm `roomId: 2` vào tệp test.
- **Phát hiện bằng cách nào:** Khi chạy `npm test` ở pha Xanh, test 11 (`tiêu chí 2b`) đặt phòng 1 cả ngày hôm nay (`00:00–23:59`) và bị từ chối hủy (409) nên giữ nguyên slot phòng 1; sang test 12 lại đặt tiếp phòng 1 lúc `00:00–00:30` hôm nay nên bị trùng giờ. Ở pha Đỏ không thấy lỗi này vì test 11 hủy thành công (`200`), vô tình giải phóng slot phòng 1.
- **Đã xử lý và kiểm lại ra sao:** Đổi `roomId: 2` cho test 12 để cô lập dữ liệu giữa 2 test, chạy lại `npm test` đạt `12/12` pass và ghi nhận lại trong `git diff --stat`.
- **Thiếu sót hiện tại:** Bước mở trình duyệt chụp màn hình ở `http://localhost:5190` chưa thực hiện tự động được do Chrome chưa bật remote debugging (`DevToolsActivePort` `ENOENT`).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `tests/cancel-started.test.js` có 4 test:
    - Tiêu chí 1: đặt lịch ngày mai (`offsetDays(1)`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong mã `200` và `status` thành `'cancelled'`.
    - Tiêu chí 2a & 2b: đặt lịch ngày hôm qua (`offsetDays(-1)`) và lịch hôm nay bắt đầu lúc `00:00`, gửi `PATCH .../cancel` với `{scope: 'single'}`, mong mã `409` và `status` vẫn là `'booked'`.
    - Tiêu chí 3: đặt chuỗi lặp 3 tuần từ `-7` ngày (`00:00–00:30`), gửi `PATCH .../cancel` trên buổi đầu với `{scope: 'following'}`, mong mã `200`, buổi `-7` ngày và buổi hôm nay (`00:00`) giữ `'booked'`, chỉ buổi `+7` ngày thành `'cancelled'`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test mốc ranh giới chính xác theo phút (ví dụ lịch bắt đầu đúng phút hiện tại `startTime === currentTime`, hoặc 1 phút sau `currentTime + 1`).
  - Chưa test trường hợp gọi `scope: 'following'` khi toàn bộ các buổi trong chuỗi đều đã bắt đầu/đã qua (kỳ vọng trả `409`).
  - Chưa có test giao diện tự động (UI/E2E) kiểm tra thông báo lỗi hiển thị trên `Lịch của tôi` khi bị `409`.
