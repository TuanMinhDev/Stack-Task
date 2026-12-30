import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore } from '@/stores/toast-store';
import { createStyles, radius } from '@/theme';
import { Text } from './text';

const TAB_BAR_SPACE = 74;

export function ToastHost() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { toast, hide } = useToastStore();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hide(toast.id), toast.action ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [toast, hide]);
  if (!toast) return null;
  const { id, message, action, tone } = toast;
  return (
    <Animated.View
      key={id}
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(150)}
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        tone === 'error' && styles.error,
        { bottom: insets.bottom + TAB_BAR_SPACE },
      ]}
    >
      <Text variant="label" color="onToast" style={styles.message}>
        {message}
      </Text>
      {action && (
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => {
            hide(id);
            action.onPress();
          }}
        >
          <Text variant="label" color="toastAction">
            {action.label}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const useStyles = createStyles((colors) => ({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    maxWidth: 560,
    marginHorizontal: 'auto',
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.toast,
  },
  error: { backgroundColor: '#8E1E33' },
  message: { flex: 1 },
}));
