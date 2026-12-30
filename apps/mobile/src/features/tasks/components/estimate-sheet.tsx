import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Sheet, TextField } from '@/components/ui';
import { formatMinutes } from '@/lib/format';

const PRESETS = [15, 25, 30, 45, 60, 90, 120, 180, 240];

interface EstimateSheetProps {
  isOpen: boolean;
  title?: string;
  presets?: number[];
  canClear?: boolean;
  value: number | null;
  onChange: (minutes: number | null) => void;
  onClose: () => void;
}

export function EstimateSheet({
  isOpen,
  title = 'Thời gian dự kiến',
  presets = PRESETS,
  canClear = true,
  value,
  onChange,
  onClose,
}: EstimateSheetProps) {
  const [text, setText] = useState('');
  const custom = Number(text);
  const isValid = Number.isInteger(custom) && custom > 0 && custom <= 1440;
  const pick = (minutes: number | null) => {
    onChange(minutes);
    setText('');
    onClose();
  };
  return (
    <Sheet
      isOpen={isOpen}
      title={title}
      onClose={onClose}
      footer={
        text ? (
          <Button label="Dùng số phút này" isDisabled={!isValid} onPress={() => pick(custom)} />
        ) : undefined
      }
    >
      <View style={styles.row}>
        {presets.map((minutes) => (
          <Chip
            key={minutes}
            label={formatMinutes(minutes)}
            isActive={value === minutes}
            onPress={() => pick(minutes)}
          />
        ))}
        {canClear && value !== null && (
          <Chip label="Bỏ dự kiến" icon="close" onPress={() => pick(null)} />
        )}
      </View>
      <TextField
        label="Số phút khác"
        keyboardType="number-pad"
        placeholder="Ví dụ 75"
        value={text}
        onChangeText={setText}
        maxLength={4}
        error={text && !isValid ? 'Nhập từ 1 đến 1440 phút' : null}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
