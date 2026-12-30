import type { Task } from '@stack-task/shared';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton, Text } from '@/components/ui';
import { createStyles, radius } from '@/theme';
import { deleteTasks, runBulk } from '../actions';
import { useSelection } from '../selection-store';
import { DateSheet } from './date-sheet';
import { LabelSheet } from './label-sheet';
import { PeopleSheet } from './people-sheet';
import { PrioritySheet } from './priority-sheet';

type OpenSheet = 'date' | 'people' | 'priority' | 'label' | null;

const NO_DATE = { dueDate: null, dueTime: null, recurrence: null };

export function BulkBar({ tasks }: { tasks: Task[] }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { ids, clear } = useSelection();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const selected = tasks.filter(({ id }) => ids.includes(id));
  useEffect(() => clear, [clear]);
  if (selected.length === 0) return null;

  const run = (action: Parameters<typeof runBulk>[1], message: string) => {
    setSheet(null);
    clear();
    void runBulk(selected, action, message);
  };
  const workspaceIds = new Set(selected.map(({ workspaceId }) => workspaceId));
  const workspaceId = workspaceIds.size === 1 ? selected[0]!.workspaceId : null;
  const close = () => setSheet(null);

  return (
    <>
      <Animated.View
        entering={FadeInDown.duration(160)}
        exiting={FadeOutDown.duration(120)}
        style={[styles.bar, { bottom: insets.bottom + 10 }]}
      >
        <View style={styles.header}>
          <Text variant="strong" color="onHero" style={styles.title}>
            Đã chọn {selected.length} việc
          </Text>
          <IconButton icon="close" label="Bỏ chọn" color="onHero" onPress={clear} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actions}
        >
          <Button
            isCompact
            tone="accent"
            icon="checkmark"
            label="Xong"
            onPress={() => run({ type: 'COMPLETE' }, `Đã xong ${selected.length} việc`)}
          />
          <Button
            isCompact
            tone="soft"
            icon="calendar-outline"
            label="Hạn"
            onPress={() => setSheet('date')}
          />
          <Button
            isCompact
            tone="soft"
            icon="flag-outline"
            label="Ưu tiên"
            onPress={() => setSheet('priority')}
          />
          {workspaceId && (
            <>
              <Button
                isCompact
                tone="soft"
                icon="person-outline"
                label="Giao"
                onPress={() => setSheet('people')}
              />
              <Button
                isCompact
                tone="soft"
                icon="pricetag-outline"
                label="Nhãn"
                onPress={() => setSheet('label')}
              />
            </>
          )}
          <Button
            isCompact
            tone="danger"
            icon="trash-outline"
            label="Xóa"
            onPress={() => {
              clear();
              void deleteTasks(selected);
            }}
          />
        </ScrollView>
      </Animated.View>
      <DateSheet
        isOpen={sheet === 'date'}
        value={NO_DATE}
        onClose={close}
        onChange={({ dueDate }) => run({ type: 'UPDATE', changes: { dueDate } }, 'Đã đổi hạn')}
      />
      <PrioritySheet
        isOpen={sheet === 'priority'}
        onClose={close}
        onChange={(priority) => run({ type: 'UPDATE', changes: { priority } }, 'Đã đổi ưu tiên')}
      />
      {workspaceId && (
        <>
          <PeopleSheet
            isOpen={sheet === 'people'}
            workspaceId={workspaceId}
            selectedId=""
            onClose={close}
            onSelect={(user) =>
              run({ type: 'UPDATE', changes: { assigneeId: user?.id ?? null } }, 'Đã đổi người làm')
            }
          />
          <LabelSheet
            isOpen={sheet === 'label'}
            workspaceId={workspaceId}
            selected={[]}
            onClose={close}
            onChange={([label]) =>
              label && run({ type: 'UPDATE', changes: { addLabelId: label.id } }, 'Đã thêm nhãn')
            }
          />
        </>
      )}
    </>
  );
}

const useStyles = createStyles((colors) => ({
  bar: {
    position: 'absolute',
    left: 12,
    right: 12,
    padding: 12,
    paddingTop: 6,
    borderRadius: radius.large,
    backgroundColor: colors.hero,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4 },
  title: { flex: 1 },
  actions: { gap: 8 },
}));
