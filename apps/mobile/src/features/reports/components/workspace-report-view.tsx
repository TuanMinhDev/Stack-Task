import type { WorkspaceReport } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Avatar, Card, ProgressBar, Section, Text } from '@/components/ui';
import { formatMinutes } from '@/lib/format';
import { toBuckets } from '../buckets';
import { BarChart } from './bar-chart';
import { StatGrid } from './stat-grid';

export function WorkspaceReportView({ report }: { report: WorkspaceReport }) {
  const busiest = Math.max(1, ...report.workload.map(({ openTasks }) => openTasks));
  return (
    <>
      <StatGrid
        stats={[
          { label: 'Đã xong', value: String(report.completed) },
          {
            label: 'Đúng hạn',
            value: report.onTimeRate === null ? 'Chưa có' : `${report.onTimeRate}%`,
          },
          { label: 'Đang mở', value: String(report.open) },
          {
            label: 'Quá hạn',
            value: String(report.overdue),
            tone: report.overdue > 0 ? 'danger' : undefined,
          },
        ]}
      />
      <Section title="Việc tạo mới và đã xong">
        <Card>
          <BarChart
            buckets={toBuckets(report.days, (day) => [day.completed, day.created])}
            series={['Đã xong', 'Tạo mới']}
          />
        </Card>
      </Section>
      <Section title="Khối lượng từng người">
        <Card style={styles.people}>
          {report.workload.map((row) => (
            <View key={row.user.id} style={styles.person}>
              <Avatar user={row.user} size={36} />
              <View style={styles.texts}>
                <View style={styles.line}>
                  <Text variant="strong" numberOfLines={1} style={styles.name}>
                    {row.user.name}
                  </Text>
                  <Text variant="label">{row.openTasks} việc mở</Text>
                </View>
                <ProgressBar value={row.openTasks / busiest} />
                <Text variant="small" color={row.overdueTasks > 0 ? 'danger' : 'muted'}>
                  {[
                    `Đã xong ${row.completedTasks}`,
                    row.overdueTasks > 0 && `quá hạn ${row.overdueTasks}`,
                    row.estimateMinutes > 0 && `cần khoảng ${formatMinutes(row.estimateMinutes)}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  people: { gap: 16 },
  person: { flexDirection: 'row', gap: 12 },
  texts: { flex: 1, minWidth: 0, gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
});
