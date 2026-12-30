import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui';
import { createStyles, radius } from '@/theme';
import { StackMark } from './stack-mark';

interface AuthFormProps {
  title: string;
  message: string;
  prompt: string;
  link: { label: string; href: '/login' | '/register' };
  children: ReactNode;
}

export function AuthForm({ title, message, prompt, link, children }: AuthFormProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.screen}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + 36 }]}>
          <StackMark />
          <Text variant="display" color="onHero">
            {title}
          </Text>
          <Text color="onHero" style={styles.message}>
            {message}
          </Text>
        </View>
        <View style={[styles.form, { paddingBottom: insets.bottom + 24 }]}>
          {children}
          <View style={styles.prompt}>
            <Text color="muted">{prompt}</Text>
            <Link href={link.href} replace>
              <Text variant="strong" color="primary">
                {link.label}
              </Text>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.hero },
  scroll: { flexGrow: 1 },
  hero: { paddingHorizontal: 24, paddingBottom: 28, gap: 8 },
  message: { opacity: 0.8, maxWidth: 420 },
  form: {
    flex: 1,
    padding: 24,
    gap: 16,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.background,
  },
  prompt: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 8 },
}));
