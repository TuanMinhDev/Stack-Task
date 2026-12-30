import type { Priority } from '@stack-task/shared';

export interface TaskSeed {
  title: string;
  due: number | null;
  time?: string;
  minutes?: number;
  priority?: Priority;
  who: number;
  column: number;
  labels?: string[];
  subtasks?: string[];
  description?: string;
}

export const PEOPLE = [
  { name: 'Hà Linh', email: 'linh@stacktask.app' },
  { name: 'Quang Huy', email: 'huy@stacktask.app' },
  { name: 'Thu Trang', email: 'trang@stacktask.app' },
  { name: 'Đức Anh', email: 'ducanh@stacktask.app' },
];

export const LABELS = [
  { name: 'Thiết kế', color: '#8B5CF6' },
  { name: 'Nội dung', color: '#E4572E' },
  { name: 'Kỹ thuật', color: '#2F80ED' },
  { name: 'Khách hàng', color: '#1F9D6B' },
];

export const TEAM_TASKS: TaskSeed[] = [
  {
    title: 'Chốt bộ nhận diện cho gian hàng Tết',
    due: 0,
    time: '15:00',
    minutes: 90,
    priority: 'URGENT',
    who: 0,
    column: 1,
    labels: ['Thiết kế'],
    subtasks: ['Bảng màu', 'Mẫu standee', 'Đồng phục nhân viên'],
    description: 'Gửi bản cuối cho nhà in trước 17h để kịp giao ngày mai.',
  },
  {
    title: 'Viết kịch bản video giới thiệu',
    due: -1,
    minutes: 60,
    priority: 'HIGH',
    who: 0,
    column: 1,
    labels: ['Nội dung'],
  },
  {
    title: 'Gọi lại cho nhà cung cấp quà tặng',
    due: 0,
    time: '10:30',
    minutes: 15,
    who: 0,
    column: 0,
    labels: ['Khách hàng'],
  },
  {
    title: 'Duyệt danh sách khách mời VIP',
    due: 1,
    minutes: 30,
    who: 0,
    column: 0,
    labels: ['Khách hàng'],
    subtasks: ['Đối tác', 'Báo chí'],
  },
  {
    title: 'Đặt lịch chụp ảnh sản phẩm',
    due: 2,
    minutes: 20,
    who: 2,
    column: 0,
    labels: ['Thiết kế'],
  },
  {
    title: 'Sửa lỗi form đăng ký trên điện thoại',
    due: 0,
    minutes: 120,
    priority: 'HIGH',
    who: 1,
    column: 1,
    labels: ['Kỹ thuật'],
  },
  {
    title: 'Cài mã đo lường cho trang chiến dịch',
    due: 3,
    minutes: 45,
    who: 1,
    column: 0,
    labels: ['Kỹ thuật'],
  },
  {
    title: 'Soạn email mời khách cũ',
    due: 2,
    minutes: 40,
    who: 3,
    column: 0,
    labels: ['Nội dung'],
  },
  {
    title: 'Thiết kế thiệp mời điện tử',
    due: 1,
    minutes: 90,
    who: 2,
    column: 2,
    labels: ['Thiết kế'],
  },
  { title: 'So sánh báo giá ba nhà in', due: 4, minutes: 45, who: 3, column: 0 },
  { title: 'Khảo sát mặt bằng gian hàng', due: -3, minutes: 60, who: 0, column: 3 },
  { title: 'Lập ngân sách chiến dịch', due: -2, minutes: 90, priority: 'HIGH', who: 0, column: 3 },
  {
    title: 'Chọn tên miền cho trang chiến dịch',
    due: -4,
    minutes: 15,
    who: 1,
    column: 3,
    labels: ['Kỹ thuật'],
  },
  { title: 'Viết thông điệp chính', due: -5, minutes: 60, who: 3, column: 3, labels: ['Nội dung'] },
];

export const PERSONAL_TASKS: TaskSeed[] = [
  { title: 'Tập thể dục 30 phút', due: 0, time: '18:00', minutes: 30, who: 0, column: 0 },
  { title: 'Đóng tiền điện', due: 3, minutes: 5, priority: 'HIGH', who: 0, column: 0 },
  { title: 'Đọc xong chương 4', due: null, minutes: 40, who: 0, column: 0 },
  { title: 'Mua quà sinh nhật cho mẹ', due: 6, minutes: 60, who: 0, column: 0 },
];
