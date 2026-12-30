import type { Priority, Template, TemplateContent, TemplateTask } from '@stack-task/shared';
import { DEFAULT_STATUSES } from '../projects/project.constants';

type TaskSeed = [
  title: string,
  offset: number,
  minutes: number,
  priority?: Priority,
  subtasks?: string[],
];

const toTasks = (seeds: TaskSeed[]): TemplateTask[] =>
  seeds.map(([title, dueOffsetDays, estimateMinutes, priority = 'NORMAL', subtasks = []]) => ({
    title,
    description: '',
    priority,
    estimateMinutes,
    dueOffsetDays,
    statusIndex: 0,
    subtasks,
  }));

function project(
  id: string,
  name: string,
  description: string,
  look: Pick<TemplateContent, 'color' | 'icon'>,
  seeds: TaskSeed[],
): Template {
  const content = { ...look, statuses: DEFAULT_STATUSES, tasks: toTasks(seeds) };
  return { id: `builtin-${id}`, workspaceId: null, kind: 'PROJECT', name, description, content };
}

export const BUILTIN_TEMPLATES: Template[] = [
  project(
    'launch',
    'Ra mắt sản phẩm',
    'Từ chốt thông điệp đến ngày ra mắt, trong 4 tuần',
    { color: '#E2552C', icon: 'rocket' },
    [
      ['Chốt thông điệp và khách hàng mục tiêu', 3, 120, 'HIGH'],
      ['Viết nội dung trang giới thiệu', 7, 180],
      ['Chuẩn bị ảnh và video', 12, 240, 'NORMAL', ['Ảnh sản phẩm', 'Video ngắn', 'Ảnh bìa']],
      ['Thử nghiệm với 10 người dùng đầu', 16, 180, 'HIGH'],
      ['Sửa góp ý sau thử nghiệm', 20, 240],
      ['Lên lịch đăng bài', 22, 60],
      ['Ra mắt', 28, 120, 'URGENT'],
      ['Tổng kết kết quả tuần đầu', 35, 90],
    ],
  ),
  project(
    'event',
    'Tổ chức sự kiện',
    'Địa điểm, khách mời, hậu cần và tổng kết',
    { color: '#7C5CF0', icon: 'calendar' },
    [
      ['Chốt ngày, địa điểm và ngân sách', 2, 120, 'HIGH'],
      ['Lập danh sách khách mời', 5, 60],
      ['Gửi thư mời', 8, 60],
      ['Đặt đồ ăn và thiết bị', 14, 90, 'NORMAL', ['Đồ ăn', 'Âm thanh', 'Bàn ghế']],
      ['Chạy thử chương trình', 20, 120, 'HIGH'],
      ['Ngày sự kiện', 21, 480, 'URGENT'],
      ['Gửi lời cảm ơn và khảo sát', 23, 45],
    ],
  ),
  project(
    'software',
    'Phát triển phần mềm',
    'Một vòng phát triển 2 tuần',
    { color: '#0284C7', icon: 'code' },
    [
      ['Chốt phạm vi vòng này', 1, 60, 'HIGH'],
      ['Thiết kế giao diện', 3, 240],
      ['Viết phần máy chủ', 7, 480],
      ['Viết phần giao diện', 9, 480],
      ['Kiểm thử', 11, 240, 'HIGH', ['Luồng chính', 'Trường hợp lỗi', 'Màn hình nhỏ']],
      ['Phát hành', 13, 60, 'URGENT'],
      ['Họp rút kinh nghiệm', 14, 45],
    ],
  ),
  project(
    'study',
    'Ôn thi',
    'Chia nhỏ việc ôn tập trong 3 tuần',
    { color: '#1E9460', icon: 'book' },
    [
      ['Liệt kê chủ đề cần ôn', 1, 45, 'HIGH'],
      ['Ôn lý thuyết phần 1', 5, 240],
      ['Ôn lý thuyết phần 2', 9, 240],
      ['Làm bài tập tổng hợp', 13, 180],
      ['Làm đề thử lần 1', 15, 120, 'HIGH'],
      ['Xem lại phần sai', 17, 120],
      ['Làm đề thử lần 2', 19, 120, 'HIGH'],
    ],
  ),
];
