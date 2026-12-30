# Câu trả lời bài tập ex06 (Red - Green - Refactor)

## 1. Pha Đỏ (Red) — Đọc dòng lỗi từng test & giải thích test qua ngay

Tệp test mới: `tests/cancel-started.test.js` (4 test cho 3 tiêu chí trong `docs/criteria.md`).
Kết quả chạy `npm test` ở pha Đỏ (lưu tại `evidence/test-red.txt`): `tests 12, pass 9, fail 3`.

| STT | Tên test | Kết quả ở pha Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|---|
| 9 | `tiêu chí 1: hủy lịch trong tương lai thì được` | **PASS** (qua ngay) | **Vì sao qua ngay:** Mã nguồn ban đầu trong `server/index.js` cho phép hủy mọi lịch có `status === 'booked'` mà không kiểm tra ngày/giờ, nên hủy lịch tương lai trả về `200` và đổi `status` thành `'cancelled'` ngay từ đầu. |
| 10 | `tiêu chí 2a: hủy lịch đã qua (ngày hôm qua) thì bị từ chối 409, lịch vẫn Đã đặt` | **FAIL** | `Expected values to be strictly equal: 200 !== 409` (tại `tests/cancel-started.test.js:42:10`). Máy chủ trả về `200` thay vì từ chối `409`. |
| 11 | `tiêu chí 2b: hủy lịch đã bắt đầu trong hôm nay thì bị từ chối 409, lịch vẫn Đã đặt` | **FAIL** | `Expected values to be strictly equal: 200 !== 409` (tại `tests/cancel-started.test.js:60:10`). Lịch bắt đầu lúc `00:00` hôm nay vẫn bị hủy với mã `200`. |
| 12 | `tiêu chí 3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu` | **FAIL** | `Expected values to be strictly equal: + 'cancelled' - 'booked'` (tại `tests/cancel-started.test.js:85:10`). Khi gọi `scope: 'following'` từ buổi đầu tiên (-7 ngày), máy chủ hủy luôn buổi đã qua thay vì giữ `'booked'`. |

## 2. Kiểm tra Git ở các mốc

- **Mốc Đỏ (`git status` trước khi commit tệp test):**
  - `tests/cancel-started.test.js` nằm ở mục `Untracked files`.
  - Đã commit riêng tệp test tại commit `7f7048e` (`Red: add tests for cancel-started criteria`).
- **Mốc Xanh (`git diff --stat` trước khi commit `18e1898`):**
  - `server/index.js`: `25` dòng thay đổi (`+18/-7`).
  - `tests/cancel-started.test.js`: `+1` dòng (`roomId: 2` cho test 12 để tránh trùng giờ với test 11 trên `roomId: 1` sau khi test 11 không còn tự hủy được lịch hôm nay).
  - Kết quả `npm test` (lưu tại `evidence/test-green.txt`): `tests 12, pass 12, fail 0`.
- **Mốc Dọn (`02e176c`):**
  - Tách 2 hàm `getServerNow` và `isBookingUnstarted` trong `server/index.js` (`31 insertions(+), 17 deletions(-)`), bỏ điều kiện SQL lặp lại.
  - Kết quả `npm test` (lưu tại `evidence/test-refactor.txt`): `tests 12, pass 12, fail 0`.

## 3. Kiểm thử trên giao diện web & chụp màn hình

- Chưa chụp được ảnh màn hình tự động qua trình duyệt vì Chrome trên máy chưa bật remote debugging (`chrome://inspect/#remote-debugging`, lỗi `DevToolsActivePort` `ENOENT`).
- Cần mở `npm run server` và `npm run dev`, truy cập `http://localhost:5190`, đặt 1 lịch ngày hôm qua và 1 lịch ngày mai, bấm hủy cả hai ở `Lịch của tôi` và lưu ảnh chụp màn hình vào `evidence/`.
