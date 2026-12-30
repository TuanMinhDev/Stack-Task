import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardInset } from '@/lib/keyboard-inset';
import { useColors } from '@/theme';
import { IconButton } from './icon-button';
import { Text } from './text';

interface ScreenProps {
  title?: string;
  subtitle?: string;
  hasBack?: boolean;
  isModal?: boolean;
  actions?: ReactNode;
  footer?: ReactNode;
  isScrollable?: boolean;
  onRefresh?: () => Promise<unknown>;
  isRefreshing?: boolean;
  children: ReactNode;
}

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Screen({
  title,
  subtitle,
  hasBack = false,
  isModal = false,
  actions,
  footer,
  isScrollable = true,
  onRefresh,
  isRefreshing = false,
  children,
}: ScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const { height: windowHeight } = useWindowDimensions();
  const [height, setHeight] = useState(windowHeight);
  const isSheet = isModal && Platform.OS === 'ios';
  return (
    <KeyboardAvoidingView
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
      keyboardVerticalOffset={isSheet ? Math.max(0, windowHeight - height) : 0}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.screen, { backgroundColor: colors.background, paddingBottom: keyboard }]}
    >
      <View style={[styles.header, { paddingTop: isSheet ? 16 : insets.top + 8 }]}>
        {(hasBack || isModal) && (
          <IconButton
            icon={isModal ? 'close' : 'chevron-back'}
            label={isModal ? 'Đóng' : 'Quay lại'}
            onPress={goBack}
          />
        )}
        <View style={styles.titles}>
          {title && (
            <Text
              accessibilityRole="header"
              variant={hasBack || isModal ? 'heading' : 'title'}
              numberOfLines={1}
            >
              {title}
            </Text>
          )}
          {subtitle && (
            <Text variant="small" color="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {actions}
      </View>
      {isScrollable ? (
        <ScrollView
          style={styles.body}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: footer ? 24 : insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh && (
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => void onRefresh()}
                tintColor={colors.primary}
              />
            )
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.body}>{children}</View>
      )}
      {footer && (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: keyboard ? 12 : Math.max(insets.bottom, 12),
              backgroundColor: colors.surface,
              borderTopColor: colors.line,
            },
          ]}
        >
          <View style={styles.footerContent}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
    minHeight: 52,
  },
  titles: { flex: 1, minWidth: 0 },
  body: { flex: 1 },
  content: {
    padding: 16,
    paddingTop: 6,
    gap: 14,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  footerContent: { width: '100%', maxWidth: 728, alignSelf: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
