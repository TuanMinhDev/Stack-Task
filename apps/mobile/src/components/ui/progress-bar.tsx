import { StyleSheet, View } from 'react-native';
import { type Colors, useColors } from '@/theme';

interface ProgressBarProps {
  value: number;
  tint?: string;
  color?: keyof Colors;
  track?: keyof Colors;
}

export function ProgressBar({ value, tint, color = 'primary', track = 'line' }: ProgressBarProps) {
  const colors = useColors();
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: colors[track] }]}
    >
      <View
        style={[styles.fill, { width: `${percent}%`, backgroundColor: tint ?? colors[color] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
