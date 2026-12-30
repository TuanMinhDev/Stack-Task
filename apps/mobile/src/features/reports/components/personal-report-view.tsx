import type { PersonalReport } from '@stack-task/shared';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, EmptyState, ListRow, Section, Text } from '@/components/ui';
import { formatMinutes, formatSeconds } from '@/lib/format';
import { toBuckets } from '../buckets';
import { BarChart } from './bar-chart';
import { StatGrid } from './stat-grid';

function ratioNote(ratio: number): string {
  const percent = Math.round(Math.abs(ratio - 1) * 100);
  if (percent <= 10) return 'Bạn ước lượng khá sát.';
  return ratio > 1
    ? `Bạn thường làm lâu hơn dự kiến ${percent}%. Khi đặt giờ hãy cộng thêm chừng đó.`
    : `Bạn thường xong nhanh hơn dự kiến ${percent}%.`;
}

export function PersonalReportView({ report }: { report: PersonalReport }) {
  const completed = report.days.reduce((sum, day) => sum + day.completed, 0);
  return (
    <>
      <StatGrid
        stats={[
          { label: 'Việc đã xong', value: String(completed) },
          {
            label: 'Đúng hạn',
            value: report.onTimeRate === null ? 'Chưa có' : `${report.onTimeRate}%`,
          },
          {
            label: 'Chuỗi ngày',
            value: `${report.streak} ngày`,
            note: `Dài nhất ${report.bestStreak} ngày`,
          },
          {
            label: 'Tập trung',
            value: report.focusSeconds > 0 ? formatSeconds(report.focusSeconds) : '0 phút',
          },
        ]}
      />
      <Section title="Việc đã xong">
        <Card>
          <BarChart
            buckets={toBuckets(report.days, (day) => [day.completed])}
            series={['Đã xong']}
          />
        </Card>
      </Section>
      <Section title="Thời gian tập trung">
        <Card>
          <BarChart
            buckets={toBuckets(report.days, (day) => [Math.round(day.focusSeconds / 60)])}
            series={['Đã làm']}
            format={formatMinutes}
          />
        </Card>
      </Section>
      <Section title="Dự kiến và thực tế">
        {report.estimates.length === 0 ? (
          <EmptyState
            icon="hourglass-outline"
            title="Chưa đủ dữ liệu"
            message="Đặt thời gian dự kiến và ghi giờ cho việc, app sẽ so sánh khi việc xong."
          />
        ) : (
          <>
            {report.estimateRatio !== null && <Text>{ratioNote(report.estimateRatio)}</Text>}
            <Card isFlush>
              {report.estimates.map(({ taskId, title, estimateMinutes, actualMinutes }) => (
                <ListRow
                  key={taskId}
                  title={title}
                  subtitle={`Dự kiến ${formatMinutes(estimateMinutes)}`}
                  trailing={
                    <View style={styles.actual}>
                      <Text
                        variant="strong"
                        color={actualMinutes > estimateMinutes * 1.1 ? 'warning' : 'success'}
                      >
                        {formatMinutes(actualMinutes)}
                      </Text>
                    </View>
                  }
                  onPress={() => router.push(`/task/${taskId}`)}
                />
              ))}
            </Card>
          </>
        )}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({ actual: { alignItems: 'flex-end' } });
