import { type Task, toLocalDate } from '@stack-task/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, ProgressBar, Text } from '@/components/ui';
import { currentTime, deviceTimezone, formatLongDay, formatMinutes, todayDate } from '@/lib/format';
import { useCurrentUser } from '@/stores/session-store';
import { createStyles, radius } from '@/theme';
import { useDay } from '../hooks/use-stack';

const EVENING = '17:00';

export function DayHero({ tasks }: { tasks: Task[] }) {
  const styles = useStyles();
  const today = todayDate();
  const user = useCurrentUser();
  const { data: day } = useDay(today);
  const dueToday = tasks.filter(({ dueDate, completedAt }) => {
    if (completedAt) return toLocalDate(new Date(completedAt), deviceTimezone) === today;
    return dueDate !== null && dueDate <= today;
  });
  const done = dueToday.filter(({ completedAt }) => completedAt).length;
  const minutes = dueToday
    .filter(({ completedAt }) => !completedAt)
    .reduce((sum, { estimateMinutes }) => sum + (estimateMinutes ?? 0), 0);
  const isEvening = currentTime() >= EVENING;
  const hasPlanned = Boolean(day?.plan.plannedAt);
  const hasReviewed = Boolean(day?.plan.reviewedAt);
  const firstName = user.name.trim().split(/\s+/).at(-1);
  return (
    <View style={styles.hero}>
      <Text variant="label" color="onHero" style={styles.date}>
        {formatLongDay(today)}
      </Text>
      <Text variant="title" color="onHero">
        {dueToday.length === 0
          ? `${firstName}, hôm nay trống lịch`
          : done === dueToday.length
            ? `${firstName}, xong hết rồi`
            : `${firstName}, còn ${dueToday.length - done} việc hôm nay`}
      </Text>
      {dueToday.length > 0 && (
        <View style={styles.progress}>
          <ProgressBar value={done / dueToday.length} color="accent" track="heroSoft" />
          <Text variant="small" color="onHero" style={styles.date}>
            {`Đã xong ${done}/${dueToday.length}`}
            {minutes > 0 ? `, còn khoảng ${formatMinutes(minutes)}` : ''}
          </Text>
        </View>
      )}
      <View style={styles.actions}>
        {isEvening && !hasReviewed ? (
          <Button
            isCompact
            tone="accent"
            icon="moon-outline"
            label="Tổng kết ngày"
            onPress={() => router.push('/review')}
          />
        ) : (
          <Button
            isCompact
            tone="accent"
            icon="sunny-outline"
            label={hasPlanned ? 'Xem lại kế hoạch' : 'Lên kế hoạch ngày'}
            onPress={() => router.push('/plan')}
          />
        )}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  hero: { padding: 20, gap: 4, borderRadius: radius.sheet, backgroundColor: colors.hero },
  date: { opacity: 0.78 },
  progress: { gap: 7, paddingTop: 10 },
  actions: { flexDirection: 'row', paddingTop: 14 },
}));
