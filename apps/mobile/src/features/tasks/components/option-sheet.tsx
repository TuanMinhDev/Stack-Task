import type { ReactNode } from 'react';
import { Card, ListRow, Sheet } from '@/components/ui';

interface OptionSheetProps<T> {
  isOpen: boolean;
  title: string;
  options: { value: T; label: string; subtitle?: string; leading?: ReactNode }[];
  selected?: T[];
  isMultiple?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
  onSelect: (value: T) => void;
  onClose: () => void;
}

export function OptionSheet<T extends string | null>({
  isOpen,
  title,
  options,
  selected = [],
  isMultiple = false,
  footer,
  children,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  return (
    <Sheet isOpen={isOpen} title={title} onClose={onClose} footer={footer}>
      {options.length > 0 && (
        <Card isFlush>
          {options.map(({ value, label, subtitle, leading }) => (
            <ListRow
              key={value ?? 'none'}
              title={label}
              subtitle={subtitle}
              leading={leading}
              isSelected={selected.includes(value)}
              onPress={() => {
                onSelect(value);
                if (!isMultiple) onClose();
              }}
            />
          ))}
        </Card>
      )}
      {children}
    </Sheet>
  );
}
