import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui';
import { useColors } from '@/theme';

export function StackMark({ size = 72 }: { size?: number }) {
  const colors = useColors();
  const card = { width: size, height: size * 0.62, borderRadius: size * 0.17 };
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden>
      <View
        style={[
          styles.card,
          card,
          { top: 0, backgroundColor: colors.heroSoft, transform: [{ scale: 0.76 }] },
        ]}
      />
      <View
        style={[
          styles.card,
          card,
          { top: size * 0.15, backgroundColor: colors.heroMark, transform: [{ scale: 0.88 }] },
        ]}
      />
      <View style={[styles.card, card, { top: size * 0.34, backgroundColor: colors.accent }]}>
        <Icon name="checkmark-sharp" size={size * 0.44} color="onAccent" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
