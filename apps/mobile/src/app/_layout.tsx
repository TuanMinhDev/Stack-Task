import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AlertHost, ToastHost } from '@/components/ui';
import { closeSession } from '@/features/auth/session';
import { setSignedOutHandler } from '@/lib/api-client';
import { persistOptions, queryClient } from '@/lib/query-client';
import { usePageColor } from '@/lib/page-color';
import { startWebApp } from '@/lib/web-app';
import { loadTokens } from '@/lib/tokens';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';
import { useColors, useIsDark } from '@/theme';

void SplashScreen.preventAutoHideAsync();
startWebApp();

function useRestoredSession(): boolean {
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    setSignedOutHandler(() => {
      void closeSession();
      showToast('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại', { tone: 'error' });
    });
    const finish = () =>
      loadTokens()
        .then((tokens) => {
          if (!tokens) useSession.getState().setUser(null);
        })
        .catch(() => useSession.getState().setUser(null))
        .finally(() => setIsReady(true));
    if (useSession.persist.hasHydrated()) void finish();
    else return useSession.persist.onFinishHydration(() => void finish());
  }, []);
  return isReady;
}

function RootNavigator() {
  const isSignedIn = useSession((state) => state.user !== null);
  const colors = useColors();
  const isFocusing = usePathname() === '/focus';
  usePageColor(isSignedIn && !isFocusing ? colors.background : colors.hero);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [hasFonts, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  });
  const hasSession = useRestoredSession();
  const isDark = useIsDark();
  const isReady = (hasFonts || fontError !== null) && hasSession;
  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);
  if (!isReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <RootNavigator />
        <ToastHost />
        <AlertHost />
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}
