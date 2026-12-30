import { type UserSummary, hasRole } from '@stack-task/shared';
import { Avatar, Icon } from '@/components/ui';
import { ROLE_LABELS } from '../meta';
import { useMembers } from '@/features/workspaces/hooks/use-workspaces';
import { OptionSheet } from './option-sheet';

interface PeopleSheetProps {
  isOpen: boolean;
  workspaceId: string;
  selectedId?: string | null;
  onSelect: (user: UserSummary | null) => void;
  onClose: () => void;
}

export function PeopleSheet({
  isOpen,
  workspaceId,
  selectedId = null,
  onSelect,
  onClose,
}: PeopleSheetProps) {
  const { data: members = [] } = useMembers(workspaceId);
  const people = members.filter(({ role }) => hasRole(role, 'MEMBER'));
  return (
    <OptionSheet<string | null>
      isOpen={isOpen}
      title="Người làm"
      selected={[selectedId]}
      options={[
        {
          value: null,
          label: 'Chưa giao',
          leading: <Icon name="person-outline" size={24} color="muted" />,
        },
        ...people.map(({ user, role }) => ({
          value: user.id,
          label: user.name,
          subtitle: ROLE_LABELS[role],
          leading: <Avatar user={user} size={32} />,
        })),
      ]}
      onSelect={(id) => onSelect(people.find(({ user }) => user.id === id)?.user ?? null)}
      onClose={onClose}
    />
  );
}
