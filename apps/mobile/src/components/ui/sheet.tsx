import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardInset } from '@/lib/keyboard-inset';
import { createStyles, radius } from '@/theme';
import { IconButton } from './icon-button';
import { Text } from './text';

interface SheetProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export function Sheet({ isOpen, title, onClose, footer, children }: SheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={[styles.root, { paddingBottom: keyboard }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.root}
        >
          <Pressable accessibilityLabel="Đóng" style={styles.scrim} onPress={onClose} />
          <View
            style={[styles.sheet, { paddingBottom: keyboard ? 16 : Math.max(insets.bottom, 16) }]}
          >
            <View style={styles.header}>
              <Text variant="heading" accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
              <IconButton icon="close" label="Đóng" onPress={onClose} />
            </View>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
            {footer}
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = createStyles((colors) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '86%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.background,
  },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  title: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 12, paddingTop: 6, paddingBottom: 14 },
}));
