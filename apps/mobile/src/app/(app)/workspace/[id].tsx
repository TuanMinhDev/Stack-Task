import type { Workspace } from '@stack-task/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import {
  Button,
  Card,
  EmptyState,
  ListRow,
  QueryState,
  Screen,
  Section,
  SwatchPicker,
  TextField,
} from '@/components/ui';
import { InviteCard } from '@/features/workspaces/components/invite-card';
import { MemberList } from '@/features/workspaces/components/member-list';
import {
  useCan,
  useWorkspaceActions,
  useWorkspaces,
} from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

const onError = (error: Error) => showToast(messageOf(error), { tone: 'error' });

function WorkspaceForm({ workspace }: { workspace: Workspace }) {
  const { update } = useWorkspaceActions(workspace.id);
  const [name, setName] = useState(workspace.name);
  const [color, setColor] = useState(workspace.color);
  const isChanged = name.trim() !== workspace.name || color !== workspace.color;
  const save = () =>
    update.mutate(
      { name: name.trim(), color },
      { onSuccess: () => showToast('Đã lưu nhóm'), onError },
    );
  return (
    <Section title="Thông tin nhóm">
      <TextField label="Tên nhóm" value={name} onChangeText={setName} maxLength={100} />
      <SwatchPicker value={color} onChange={setColor} />
      {isChanged && (
        <Button
          label="Lưu nhóm"
          isDisabled={!name.trim()}
          isLoading={update.isPending}
          onPress={save}
        />
      )}
    </Section>
  );
}

function WorkspaceDetail({ workspace }: { workspace: Workspace }) {
  const canManage = useCan(workspace.id, 'ADMIN');
  const userId = useSession((state) => state.user?.id);
  const { removeMember, remove } = useWorkspaceActions(workspace.id);
  const isOwner = workspace.role === 'OWNER';
  const onSuccess = () => router.dismissTo('/projects');
  const confirmExit = () =>
    showAlert(
      isOwner ? 'Xóa nhóm?' : 'Rời nhóm?',
      isOwner
        ? 'Mọi dự án, công việc và tệp trong nhóm sẽ bị xóa vĩnh viễn.'
        : 'Việc đang giao cho bạn trong nhóm sẽ thành chưa giao.',
      [
        { text: 'Thôi', style: 'cancel' },
        {
          text: isOwner ? 'Xóa nhóm' : 'Rời nhóm',
          style: 'destructive',
          onPress: () =>
            isOwner
              ? remove.mutate(undefined, { onSuccess, onError })
              : removeMember.mutate(userId!, { onSuccess, onError }),
        },
      ],
    );
  return (
    <>
      {workspace.inviteCode && <InviteCard workspace={workspace} code={workspace.inviteCode} />}
      <MemberList workspace={workspace} />
      {canManage && <WorkspaceForm workspace={workspace} />}
      <Card isFlush>
        <ListRow
          tone="danger"
          icon={isOwner ? 'trash-outline' : 'exit-outline'}
          title={isOwner ? 'Xóa nhóm' : 'Rời nhóm'}
          onPress={confirmExit}
        />
      </Card>
    </>
  );
}

export default function WorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useWorkspaces();
  const workspace = query.data?.find((item) => item.id === id);
  return (
    <Screen hasBack title={workspace?.name ?? 'Nhóm'}>
      <QueryState query={query}>
        {() =>
          workspace ? (
            <WorkspaceDetail workspace={workspace} />
          ) : (
            <EmptyState icon="people-outline" title="Bạn không còn trong nhóm này" />
          )
        }
      </QueryState>
    </Screen>
  );
}
