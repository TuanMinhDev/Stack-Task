import type { Label } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, SwatchPicker, TextField } from '@/components/ui';
import { useLabelActions, useLabels } from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { SWATCHES } from '@/theme';
import { OptionSheet } from './option-sheet';

interface LabelSheetProps {
  isOpen: boolean;
  workspaceId: string;
  selected: Label[];
  onChange: (labels: Label[]) => void;
  onClose: () => void;
}

export function LabelDot({ color }: { color: string }) {
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

export function LabelSheet({ isOpen, workspaceId, selected, onChange, onClose }: LabelSheetProps) {
  const { data: labels = [] } = useLabels(workspaceId);
  const { create } = useLabelActions(workspaceId);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SWATCHES[1]!);
  const ids = selected.map(({ id }) => id);

  const toggle = (id: string) => {
    if (ids.includes(id)) return onChange(selected.filter((label) => label.id !== id));
    const label = labels.find((item) => item.id === id);
    if (label) onChange([...selected, label]);
  };
  const add = () =>
    create.mutate(
      { name: name.trim(), color },
      {
        onSuccess: (label) => {
          setName('');
          onChange([...selected, label]);
        },
      },
    );

  return (
    <OptionSheet
      isOpen={isOpen}
      title="Nhãn"
      isMultiple
      selected={ids}
      options={labels.map((label) => ({
        value: label.id,
        label: label.name,
        leading: <LabelDot color={label.color} />,
      }))}
      footer={<Button label="Xong" onPress={onClose} />}
      onSelect={toggle}
      onClose={onClose}
    >
      <TextField
        label="Tạo nhãn mới"
        placeholder="Tên nhãn"
        value={name}
        onChangeText={setName}
        maxLength={50}
        error={create.error && messageOf(create.error)}
      />
      {name.trim().length > 0 && (
        <>
          <SwatchPicker value={color} onChange={setColor} />
          <Button tone="soft" label="Thêm nhãn" isLoading={create.isPending} onPress={add} />
        </>
      )}
    </OptionSheet>
  );
}

const styles = StyleSheet.create({ dot: { width: 16, height: 16, borderRadius: 6 } });
