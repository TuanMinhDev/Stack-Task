import type { Priority } from '@stack-task/shared';
import { Icon } from '@/components/ui';
import { PRIORITY_META, PRIORITY_ORDER } from '../meta';
import { OptionSheet } from './option-sheet';

interface PrioritySheetProps {
  isOpen: boolean;
  value?: Priority;
  onChange: (priority: Priority) => void;
  onClose: () => void;
}

export function PrioritySheet({ isOpen, value, onChange, onClose }: PrioritySheetProps) {
  return (
    <OptionSheet
      isOpen={isOpen}
      title="Mức ưu tiên"
      selected={value ? [value] : []}
      options={PRIORITY_ORDER.map((priority) => ({
        value: priority,
        label: PRIORITY_META[priority].label,
        leading: <Icon name="flag" color={PRIORITY_META[priority].color} />,
      }))}
      onSelect={onChange}
      onClose={onClose}
    />
  );
}
