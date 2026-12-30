import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('GET /api/rooms?date trả về bookedSlots đã đặt và bỏ qua lịch đã hủy', async () => {
  await app.book({roomId: 1, date: '2099-08-10', startTime: '14:00', endTime: '15:00', title: 'Chiều'});
  await app.book({roomId: 1, date: '2099-08-10', startTime: '09:00', endTime: '10:00', title: 'Sáng'});
  await app.book({roomId: 1, date: '2099-08-10', startTime: '11:00', endTime: '12:00', title: 'Sẽ hủy'});

  const toCancel = (await app.listBookings()).find((item) => item.title === 'Sẽ hủy');
  assert.equal((await app.api(`/api/bookings/${toCancel.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const roomsRes = await app.api('/api/rooms?date=2099-08-10');
  assert.equal(roomsRes.status, 200);
  const room1 = roomsRes.body.find((room) => room.id === 1);
  assert.deepEqual(room1.bookedSlots, [
    {startTime: '09:00', endTime: '10:00'},
    {startTime: '14:00', endTime: '15:00'},
  ]);
});

test('GET /api/bookings?owner lọc đúng lịch theo người đặt', async () => {
  await app.book({owner: 'An', date: '2099-08-11', title: 'Lịch của An'});
  await app.book({owner: 'Bình', date: '2099-08-11', startTime: '11:00', endTime: '12:00', title: 'Lịch của Bình'});

  const res = await app.api('/api/bookings?owner=An');
  assert.equal(res.status, 200);
  assert.ok(res.body.length >= 1);
  assert.ok(res.body.every((item) => item.owner === 'An'));
  assert.ok(res.body.some((item) => item.title === 'Lịch của An'));
});

test('POST /api/bookings với skipConflicts: true bỏ qua tuần trùng và chỉ tạo tuần trống', async () => {
  assert.equal((await app.book({roomId: 2, date: '2099-09-08', title: 'Chặn tuần 2'})).status, 201);
  const res = await app.book({
    roomId: 2,
    date: '2099-09-01',
    title: 'Chuỗi bỏ tuần trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.createdCount, 2);
  assert.deepEqual(res.body.dates, ['2099-09-01', '2099-09-15']);
  assert.ok(res.body.seriesId);
});

test('PATCH /api/bookings/:id/cancel với scope following chỉ hủy từ buổi được chọn trở đi và giữ buổi trước đó', async () => {
  const created = await app.book({
    roomId: 3,
    date: '2099-10-01',
    title: 'Chuỗi 3 buổi',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi 3 buổi');
  assert.equal(series.length, 3);

  const cancelRes = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [series[1].id, series[2].id]);

  const after = (await app.listBookings()).filter((item) => item.title === 'Chuỗi 3 buổi');
  assert.equal(after[0].status, 'booked');
  assert.equal(after[1].status, 'cancelled');
  assert.equal(after[2].status, 'cancelled');
});
