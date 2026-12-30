import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const offsetDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
};

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('tiêu chí 1: hủy lịch trong tương lai thì được', async () => {
  const tomorrow = offsetDays(1);
  const created = await app.book({date: tomorrow, title: 'Họp ngày mai'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('tiêu chí 2a: hủy lịch đã qua (ngày hôm qua) thì bị từ chối 409, lịch vẫn Đã đặt', async () => {
  const yesterday = offsetDays(-1);
  const created = await app.book({date: yesterday, title: 'Họp hôm qua'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 2b: hủy lịch đã bắt đầu trong hôm nay thì bị từ chối 409, lịch vẫn Đã đặt', async () => {
  const today = offsetDays(0);
  const created = await app.book({
    date: today,
    startTime: '00:00',
    endTime: '23:59',
    title: 'Họp đã bắt đầu hôm nay',
  });
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp đã bắt đầu hôm nay');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = offsetDays(-7);
  const created = await app.book({
    roomId: 2,
    date: startDate,
    startTime: '00:00',
    endTime: '00:30',
    title: 'Chuỗi họp định kỳ',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  assert.equal(series.length, 3);

  const response = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);

  const updated = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  assert.equal(updated[0].status, 'booked');
  assert.equal(updated[1].status, 'booked');
  assert.equal(updated[2].status, 'cancelled');
});
