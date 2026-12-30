import {
  type Member,
  ROLES,
  type Role,
  type Workspace,
  canManageMember,
  hasRole,
} from '@stack-task/shared';
import { useState } from 'react';

import { Avatar, Button, Card, ListRow, QueryState, Section, Sheet, Text } from '@/components/ui';
import { ROLE_LABELS } from '@/features/tasks/meta';
import { messageOf } from '@/lib/api-client';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';
import { useMembers, useWorkspaceActions } from '../hooks/use-workspaces';
import { showAlert } from '@/lib/alert';

const ROLE_NOTES: Record<Role, string> = {
  OWNER: 'Toàn quyền, chỉ có một người',
  ADMIN: 'Quản lý dự án và thành viên',
  MEMBER: 'Tạo, sửa và làm việc',
  VIEWER: 'Xem, không sửa',
};

export function MemberList({ workspace }: { workspace: Workspace }) {
  const query = useMembers(workspace.id);
  const userId = useSession((state) => state.user?.id);
  const { setRole, removeMember, transfer } = useWorkspaceActions(workspace.id);
  const [selected, setSelected] = useState<Member | null>(null);
  const assignable = ROLES.filter((role) => canManageMember(workspace.role, role));
  const close = () => setSelected(null);
  const onError = (error: Error) => showToast(messageOf(error), { tone: 'error' });

  const confirm = (title: string, message: string, label: string, onPress: () => void) => {
    close();
    setTimeout(
      () =>
        showAlert(title, message, [
          { text: 'Thôi', style: 'cancel' },
          { text: label, style: 'destructive', onPress },
        ]),
      400,
    );
  };

  return (
    <Section title="Thành viên" count={query.data?.length}>
      <QueryState query={query}>
        {(members) => (
          <Card isFlush>
            {members.map((member) => {
              const { user, role } = member;
              const canManage = canManageMember(workspace.role, role) && user.id !== userId;
              return (
                <ListRow
                  key={user.id}
                  title={user.id === userId ? `${user.name} (bạn)` : user.name}
                  subtitle={user.email}
                  leading={<Avatar user={user} size={38} />}
                  hasChevron={canManage}
                  trailing={
                    <Text variant="label" color={hasRole(role, 'ADMIN') ? 'primary' : 'muted'}>
                      {ROLE_LABELS[role]}
                    </Text>
                  }
                  onPress={canManage ? () => setSelected(member) : undefined}
                />
              );
            })}
          </Card>
        )}
      </QueryState>
      <Sheet isOpen={selected !== null} title={selected?.user.name ?? ''} onClose={close}>
        <Card isFlush>
          {assignable.map((role) => (
            <ListRow
              key={role}
              title={ROLE_LABELS[role]}
              subtitle={ROLE_NOTES[role]}
              isSelected={selected?.role === role}
              onPress={() => {
                setRole.mutate({ userId: selected!.user.id, role }, { onError });
                close();
              }}
            />
          ))}
        </Card>
        {workspace.role === 'OWNER' && (
          <Button
            tone="soft"
            label="Trao quyền chủ nhóm"
            onPress={() => {
              const { user } = selected!;
              confirm(
                'Trao quyền chủ nhóm?',
                `${user.name} sẽ là chủ nhóm, bạn thành quản trị.`,
                'Trao quyền',
                () => transfer.mutate(user.id, { onError }),
              );
            }}
          />
        )}
        <Button
          tone="danger"
          label="Đưa ra khỏi nhóm"
          onPress={() => {
            const { user } = selected!;
            confirm(
              'Đưa ra khỏi nhóm?',
              `Việc đang giao cho ${user.name} sẽ thành chưa giao.`,
              'Đưa ra',
              () => removeMember.mutate(user.id, { onError }),
            );
          }}
        />
      </Sheet>
    </Section>
  );
}
