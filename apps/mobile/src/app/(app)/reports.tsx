import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { QueryState, Screen, Segmented } from '@/components/ui';
import { PersonalReportView } from '@/features/reports/components/personal-report-view';
import { WorkspaceReportView } from '@/features/reports/components/workspace-report-view';
import { usePersonalReport, useWorkspaceReport } from '@/features/reports/use-reports';
import { useWorkspace } from '@/features/workspaces/hooks/use-workspaces';

type Range = '7' | '30' | '90';

const RANGES: { value: Range; label: string }[] = [
  { value: '7', label: '7 ngày' },
  { value: '30', label: '30 ngày' },
  { value: '90', label: '90 ngày' },
];

export default function ReportsScreen() {
  const { workspaceId } = useLocalSearchParams<{ workspaceId?: string }>();
  const workspace = useWorkspace(workspaceId);
  const [range, setRange] = useState<Range>('7');
  const personal = usePersonalReport(Number(range), !workspaceId);
  const team = useWorkspaceReport(workspaceId, Number(range));
  return (
    <Screen
      hasBack
      title={workspaceId ? 'Thống kê của nhóm' : 'Thống kê của tôi'}
      subtitle={workspace?.name}
    >
      <Segmented options={RANGES} value={range} onChange={setRange} />
      {workspaceId ? (
        <QueryState query={team}>{(report) => <WorkspaceReportView report={report} />}</QueryState>
      ) : (
        <QueryState query={personal}>
          {(report) => <PersonalReportView report={report} />}
        </QueryState>
      )}
    </Screen>
  );
}
