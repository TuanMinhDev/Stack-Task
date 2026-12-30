import type { Activity, Priority } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Section, Text } from '@/components/ui';
import { formatAgo, formatDay, formatMinutes } from '@/lib/format';
import { useActivities } from '../hooks/use-tasks';
import { PRIORITY_META } from '../meta';

const FIELD_NAMES: Record<string, string> = {
  title: 'tên việc',
  description: 'mô tả',
  priority: 'mức ưu tiên',
  dueDate: 'hạn',
  dueTime: 'giờ',
  estimateMinutes: 'thời gian dự kiến',
};

function formatValue(field: string, value: string): string {
  if (field === 'priority') return PRIORITY_META[value as Priority].label;
  if (field === 'dueDate') return formatDay(value);
  if (field === 'estimateMinutes') return formatMinutes(Number(value));
  return value;
}

function describe({ type, data }: Activity): string {
  const field = data.field ?? '';
  switch (type) {
    case 'CREATED':
      return 'tạo việc này';
    case 'UPDATED':
      return data.to
        ? `đổi ${FIELD_NAMES[field]} thành ${formatValue(field, data.to)}`
        : data.from
          ? `bỏ ${FIELD_NAMES[field]}`
          : `sửa ${FIELD_NAMES[field]}`;
    case 'STATUS_CHANGED':
      return `chuyển từ ${data.from} sang ${data.to}`;
    case 'ASSIGNED':
      return data.to ? `giao cho ${data.to}` : 'bỏ người làm';
    case 'COMPLETED':
      return 'hoàn thành việc';
    case 'REOPENED':
      return 'mở lại việc';
    case 'REVIEW_REQUESTED':
      return 'gửi duyệt';
    case 'REVIEW_APPROVED':
      return 'duyệt việc';
    case 'REVIEW_REJECTED':
      return `trả lại: ${data.note}`;
    case 'ATTACHED':
      return `đính kèm ${data.name}`;
    case 'DELETED':
      return 'chuyển vào thùng rác';
    case 'RESTORED':
      return 'khôi phục việc';
  }
}

export function ActivityList({ taskId }: { taskId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const { data = [] } = useActivities(taskId, isOpen);
  return (
    <Section
      title="Lịch sử"
      action={
        <Button
          isCompact
          tone="ghost"
          label={isOpen ? 'Ẩn' : 'Xem'}
          onPress={() => setIsOpen(!isOpen)}
        />
      }
    >
      {isOpen &&
        data.map((activity) => (
          <View key={activity.id} style={styles.row}>
            <Avatar user={activity.actor} size={24} />
            <Text variant="small" style={styles.text}>
              <Text variant="label">{activity.actor.name}</Text> {describe(activity)}
            </Text>
            <Text variant="small" color="muted">
              {formatAgo(activity.createdAt)}
            </Text>
          </View>
        ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 },
  text: { flex: 1 },
});
