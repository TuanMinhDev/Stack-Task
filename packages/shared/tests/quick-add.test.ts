import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from '../src';

const TODAY = '2026-12-30';
const parse = (text: string) => parseQuickAdd(text, TODAY, '10:00');

describe('parseQuickAdd', () => {
  it('reads date, time, label and priority from one sentence', () => {
    expect(parse('Gửi báo cáo 9h sáng mai #baocao !cao')).toMatchObject({
      title: 'Gửi báo cáo',
      dueDate: '2026-12-31',
      dueTime: '09:00',
      labels: ['baocao'],
      priority: 'HIGH',
    });
  });

  it.each([
    ['Họp hôm nay', '2026-12-30', null],
    ['Họp thứ 2', '2027-01-04', null],
    ['Họp t6 14:30', '2027-01-01', '14:30'],
    ['Họp thứ tư', '2027-01-06', null],
    ['Họp thứ 6 tuần sau', '2027-01-08', null],
    ['Họp chủ nhật', '2027-01-03', null],
    ['Họp 3 ngày nữa', '2027-01-02', null],
    ['Họp 25/1', '2027-01-25', null],
    ['Họp 31/12', '2026-12-31', null],
    ['Họp 5/2/2028', '2028-02-05', null],
    ['Họp cuối tuần', '2027-01-02', null],
    ['Họp cuối tháng', '2026-12-31', null],
    ['Họp mốt', '2027-01-01', null],
    ['Họp 3h chiều mai', '2026-12-31', '15:00'],
    ['Họp tối nay', '2026-12-30', '20:00'],
    ['Họp 7 giờ rưỡi tối nay', '2026-12-30', '19:30'],
    ['Họp lúc 8h', '2026-12-31', '08:00'],
    ['Họp lúc 16h', '2026-12-30', '16:00'],
  ])('%s', (text, dueDate, dueTime) => {
    expect(parse(text)).toMatchObject({ title: 'Họp', dueDate, dueTime });
  });

  it('works without diacritics', () => {
    expect(parse('hop nhom 9h sang mai')).toMatchObject({
      title: 'hop nhom',
      dueDate: '2026-12-31',
      dueTime: '09:00',
    });
  });

  it('keeps ordinary words that look like dates', () => {
    expect(parse('Gọi chị Mai mua một thùng sữa')).toMatchObject({
      title: 'Gọi chị Mai mua một thùng sữa',
      dueDate: null,
      dueTime: null,
    });
    expect(parse('Chuyển sang mẫu mới')).toMatchObject({ dueTime: null, dueDate: null });
    expect(parse('Mua 45/60 vé')).toMatchObject({ title: 'Mua 45/60 vé', dueDate: null });
  });

  it('reads recurrence', () => {
    expect(parse('Tập thể dục mỗi ngày 6h')).toMatchObject({
      title: 'Tập thể dục',
      dueDate: '2026-12-30',
      dueTime: '06:00',
      recurrence: { frequency: 'DAILY', interval: 1 },
    });
    expect(parse('Học tiếng Anh mỗi thứ 2, thứ 5')).toMatchObject({
      title: 'Học tiếng Anh',
      dueDate: '2026-12-31',
      recurrence: { frequency: 'WEEKLY', weekdays: [1, 4] },
    });
    expect(parse('Trả tiền nhà hàng tháng')).toMatchObject({
      title: 'Trả tiền nhà',
      recurrence: { frequency: 'MONTHLY' },
    });
    expect(parse('Tưới cây mỗi 2 tuần').recurrence).toMatchObject({ interval: 2 });
  });

  it('reads estimate and mention', () => {
    expect(parse('Viết tài liệu ~1h30 @lan')).toMatchObject({
      title: 'Viết tài liệu',
      estimateMinutes: 90,
      mention: 'lan',
      dueTime: null,
    });
    expect(parse('Đọc sách ~45p').estimateMinutes).toBe(45);
  });
});
