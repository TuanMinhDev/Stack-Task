import { Pressable, View, type ViewProps } from 'react-native';
import { createStyles, radius } from '@/theme';

interface CardProps extends ViewProps {
  onPress?: () => void;
  onLongPress?: () => void;
  isFlush?: boolean;
}

export function Card({ onPress, onLongPress, isFlush = false, style, ...props }: CardProps) {
  const styles = useStyles();
  const cardStyle = [styles.card, !isFlush && styles.padded, style];
  if (!onPress) return <View {...props} style={cardStyle} />;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} onLongPress={onLongPress}>
      {({ pressed }) => <View {...props} style={[cardStyle, pressed && styles.pressed]} />}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    borderRadius: radius.large,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  padded: { padding: 16 },
  pressed: { opacity: 0.75 },
}));
