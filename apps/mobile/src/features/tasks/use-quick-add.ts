import {
  type Label,
  type Priority,
  type Project,
  type Recurrence,
  type UserSummary,
  foldText,
  hasRole,
  parseQuickAdd,
} from '@stack-task/shared';
import { useMemo, useState } from 'react';
import {
  useLabelActions,
  useLabels,
  useMembers,
  useWorkspace,
} from '@/features/workspaces/hooks/use-workspaces';
import { currentTime, todayDate } from '@/lib/format';
import { useCurrentUser } from '@/stores/session-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { SWATCHES } from '@/theme';
import { createTask } from './actions';
import { useWritableProjects } from './components/project-sheet';

interface Overrides {
  dueDate?: string | null;
  dueTime?: string | null;
  recurrence?: Recurrence | null;
  priority?: Priority;
  estimateMinutes?: number | null;
  assignee?: UserSummary | null;
  labels?: Label[];
}

const squash = (value: string) => foldText(value).replace(/[\s_-]+/g, '');

export function useQuickAdd(initialProjectId?: string) {
  const projects = useWritableProjects();
  const user = useCurrentUser();
  const lastProjectId = useWorkspaceStore((state) => state.lastProjectId);
  const [projectId, setProjectId] = useState(initialProjectId ?? lastProjectId);
  const [text, setText] = useState('');
  const [description, setDescription] = useState('');
  const [overrides, setOverrides] = useState<Overrides>({});
  const project: Project | undefined = projects.find(({ id }) => id === projectId) ?? projects[0];
  const workspaceId = project?.workspaceId;
  const workspace = useWorkspace(workspaceId);
  const { data: members = [] } = useMembers(workspaceId);
  const { data: allLabels = [] } = useLabels(workspaceId);
  const { create: createLabel } = useLabelActions(workspaceId ?? '');
  const parsed = useMemo(() => parseQuickAdd(text, todayDate(), currentTime()), [text]);

  const mentioned = parsed.mention
    ? members.find(
        ({ user: member, role }) =>
          hasRole(role, 'MEMBER') && squash(member.name).includes(squash(parsed.mention!)),
      )?.user
    : undefined;
  const matchLabel = (name: string) =>
    allLabels.find((label) => squash(label.name) === squash(name));
  const parsedLabels = parsed.labels.flatMap((name) => matchLabel(name) ?? []);
  const newLabels = overrides.labels ? [] : parsed.labels.filter((name) => !matchLabel(name));
  const me: UserSummary = { id: user.id, name: user.name, avatarVersion: user.avatarVersion };

  const values = {
    dueDate: overrides.dueDate === undefined ? parsed.dueDate : overrides.dueDate,
    dueTime: overrides.dueTime === undefined ? parsed.dueTime : overrides.dueTime,
    recurrence: overrides.recurrence === undefined ? parsed.recurrence : overrides.recurrence,
    priority: overrides.priority ?? parsed.priority ?? ('NORMAL' as Priority),
    estimateMinutes:
      overrides.estimateMinutes === undefined ? parsed.estimateMinutes : overrides.estimateMinutes,
    assignee:
      overrides.assignee === undefined
        ? (mentioned ?? (workspace?.isPersonal ? me : null))
        : overrides.assignee,
    labels: overrides.labels ?? parsedLabels,
  };

  const chooseProject = (next: Project) => {
    setProjectId(next.id);
    if (next.workspaceId !== workspaceId) {
      setOverrides(({ assignee: _assignee, labels: _labels, ...kept }) => kept);
    }
  };

  const submit = async () => {
    if (!project || parsed.title === '') return null;
    useWorkspaceStore.getState().setLastProject(project.id);
    const created = await Promise.all(
      newLabels.map((name, index) =>
        createLabel
          .mutateAsync({ name, color: SWATCHES[(allLabels.length + index) % SWATCHES.length]! })
          .catch(() => null),
      ),
    );
    const labels = [...values.labels, ...created.filter((label) => label !== null)];
    const task = await createTask({ ...values, title: parsed.title, description, project, labels });
    setText('');
    setDescription('');
    setOverrides({});
    return task;
  };

  return {
    text,
    setText,
    description,
    setDescription,
    title: parsed.title,
    values,
    newLabels,
    project,
    isPersonal: workspace?.isPersonal ?? true,
    chooseProject,
    override: (changes: Overrides) => setOverrides((current) => ({ ...current, ...changes })),
    submit,
  };
}
