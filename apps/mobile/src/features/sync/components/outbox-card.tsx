import type { FieldValues } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Icon, Text } from '@/components/ui';
import { useProjects } from '@/features/projects/hooks/use-projects';
import { useLabels, useMembers } from '@/features/workspaces/hooks/use-workspaces';
import type { OutboxItem } from '@/stores/outbox-store';
import { radius, useColors } from '@/theme';
import { FIELD_LABELS, type NameLookup, describeField } from '../describe-field';
import { discard, editableFields, keepMine, retry } from '../outbox';

function useNames(workspaceId: string): NameLookup {
  const { data: members } = useMembers(workspaceId);
  const { data: labels } = useLabels(workspaceId);
  const { data: projects } = useProjects();
  return {
    person: (id) => members?.find(({ user }) => user.id === id)?.user.name,
    label: (id) => labels?.find((label) => label.id === id)?.name,
    project: (id) => projects?.find((project) => project.id === id)?.name,
    status: (id) =>
      projects?.flatMap(({ statuses }) => statuses).find((status) => status.id === id)?.name,
  };
}

function Version({ title, value }: { title: string; value: string }) {
  const colors = useColors();
  return (
    <View style={[styles.version, { backgroundColor: colors.background }]}>
      <Text variant="small" color="muted">
        {title}
      </Text>
      <Text variant="label" numberOfLines={6}>
        {value}
      </Text>
    </View>
  );
}

function ConflictDetail({ item }: { item: OutboxItem }) {
  const { fields, current } = item.conflict!;
  const names = useNames(current.workspaceId);
  const theirs: FieldValues = editableFields(current);
  return (
    <>
      <Text variant="small" color="danger">
        Người khác đã sửa cùng chỗ này. Bạn muốn giữ bản nào?
      </Text>
      {fields.map((field) => (
        <View key={field} style={styles.field}>
          <Text variant="label">{FIELD_LABELS[field] ?? field}</Text>
          <View style={styles.row}>
            <Version title="Của bạn" value={describeField(field, item.edit!.changes, names)} />
            <Version title="Trên máy chủ" value={describeField(field, theirs, names)} />
          </View>
        </View>
      ))}
      <View style={styles.row}>
        <Button isCompact label="Giữ của tôi" style={styles.grow} onPress={() => keepMine(item)} />
        <Button
          isCompact
          tone="soft"
          label="Lấy bản máy chủ"
          style={styles.grow}
          onPress={() => discard(item)}
        />
      </View>
    </>
  );
}

export function OutboxCard({ item }: { item: OutboxItem }) {
  const isPending = item.status === 'pending';
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Icon
          size={20}
          name={isPending ? 'time-outline' : 'alert-circle-outline'}
          color={isPending ? 'warning' : 'danger'}
        />
        <View style={styles.grow}>
          <Text variant="strong">{item.title}</Text>
          <Text variant="small" color="muted">
            {isPending ? `${item.label}, chờ gửi` : item.label}
          </Text>
        </View>
      </View>
      {item.status === 'conflict' && item.conflict && <ConflictDetail item={item} />}
      {item.status === 'failed' && (
        <>
          <Text variant="small" color="danger">
            {item.message}
          </Text>
          <View style={styles.row}>
            <Button isCompact tone="soft" label="Gửi lại" onPress={() => retry(item)} />
            <Button isCompact tone="danger" label="Bỏ thay đổi" onPress={() => discard(item)} />
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  header: { flexDirection: 'row', gap: 10 },
  field: { gap: 5 },
  row: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
  version: { flex: 1, padding: 10, borderRadius: radius.medium },
});
