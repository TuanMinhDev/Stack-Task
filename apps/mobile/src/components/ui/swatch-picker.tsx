import { Pressable, StyleSheet, View } from 'react-native';
import { SWATCHES, useColors } from '@/theme';
import { Icon } from './icon';

interface SwatchPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export function SwatchPicker({ value, onChange }: SwatchPickerProps) {
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {SWATCHES.map((color, index) => {
        const isSelected = color.toLowerCase() === value.toLowerCase();
        return (
          <Pressable
            key={color}
            accessibilityRole="radio"
            accessibilityLabel={`Màu ${index + 1}`}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onChange(color)}
            style={[styles.ring, { borderColor: isSelected ? colors.ink : 'transparent' }]}
          >
            <View style={[styles.swatch, { backgroundColor: color }]}>
              {isSelected && <Icon name="checkmark" size={17} tint="#FFFFFF" />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ring: { padding: 3, borderWidth: 2, borderRadius: 14 },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
