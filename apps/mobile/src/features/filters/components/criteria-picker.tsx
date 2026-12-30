import { STATUS_CATEGORIES, type TaskFilterCriteria } from '@stack-task/shared';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Text } from '@/components/ui';
import { useProjects } from '@/features/projects/hooks/use-projects';
import { OptionSheet } from '@/features/tasks/components/option-sheet';
import { CATEGORY_META, PRIORITY_META, PRIORITY_ORDER } from '@/features/tasks/meta';
import { useLabels, useMembers } from '@/features/workspaces/hooks/use-workspaces';

const DUE_OPTIONS = [
  { value: 'OVERDUE', label: 'Quá hạn' },
  { value: 'TODAY', label: 'Hôm nay' },
  { value: 'WEEK', label: '7 ngày tới' },
  { value: 'NONE', label: 'Chưa có hạn' },
] as const;

type ListKey = 'projectIds' | 'assigneeIds' | 'labelIds' | 'priorities' | 'categories';
type Option = { value: string; label: string };

interface CriteriaPickerProps {
  workspaceId: string;
  value: TaskFilterCriteria;
  onChange: (value: TaskFilterCriteria) => void;
}

function toggled(list: string[] = [], item: string): string[] | undefined {
  const next = list.includes(item) ? list.filter((other) => other !== item) : [...list, item];
  return next.length > 0 ? next : undefined;
}

export function CriteriaPicker({ workspaceId, value, onChange }: CriteriaPickerProps) {
  const [openKey, setOpenKey] = useState<ListKey | null>(null);
  const { data: projects = [] } = useProjects();
  const { data: members = [] } = useMembers(workspaceId);
  const { data: labels = [] } = useLabels(workspaceId);
  const lists: { key: ListKey; title: string; options: Option[] }[] = [
    {
      key: 'projectIds',
      title: 'Dự án',
      options: projects
        .filter((project) => project.workspaceId === workspaceId)
        .map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      key: 'assigneeIds',
      title: 'Người làm',
      options: members.map(({ user }) => ({ value: user.id, label: user.name })),
    },
    {
      key: 'labelIds',
      title: 'Nhãn',
      options: labels.map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      key: 'priorities',
      title: 'Ưu tiên',
      options: PRIORITY_ORDER.map((item) => ({ value: item, label: PRIORITY_META[item].label })),
    },
    {
      key: 'categories',
      title: 'Trạng thái',
      options: STATUS_CATEGORIES.map((item) => ({ value: item, label: CATEGORY_META[item].label })),
    },
  ];
  const opened = lists.find(({ key }) => key === openKey);
  const labelOf = ({ key, title, options }: (typeof lists)[number]) => {
    const selected = options.filter((option) => value[key]?.includes(option.value as never));
    if (selected.length === 0) return title;
    return selected.length === 1 ? selected[0]!.label : `${title}: ${selected.length}`;
  };
  return (
    <Card style={styles.card}>
      <Text variant="label" color="muted">
        Hạn
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {DUE_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            isActive={value.due === option.value}
            onPress={() =>
              onChange({ ...value, due: value.due === option.value ? undefined : option.value })
            }
          />
        ))}
      </ScrollView>
      <Text variant="label" color="muted">
        Lọc theo
      </Text>
      <View style={[styles.chips, styles.wrap]}>
        {lists.map((list) => (
          <Chip
            key={list.key}
            label={labelOf(list)}
            isActive={Boolean(value[list.key]?.length)}
            onPress={() => setOpenKey(list.key)}
          />
        ))}
      </View>
      <OptionSheet
        isMultiple
        isOpen={opened !== undefined}
        title={opened?.title ?? ''}
        options={opened?.options ?? []}
        selected={opened ? ((value[opened.key] as string[] | undefined) ?? []) : []}
        footer={<Button label="Xem kết quả" onPress={() => setOpenKey(null)} />}
        onSelect={(item) =>
          opened &&
          onChange({ ...value, [opened.key]: toggled(value[opened.key] as string[], item) })
        }
        onClose={() => setOpenKey(null)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 9 },
  chips: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
});
