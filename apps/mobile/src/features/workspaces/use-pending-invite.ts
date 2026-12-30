import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { codeFromLink } from './invite';

let isHandled = false;

export function usePendingInvite(): void {
  useEffect(() => {
    if (isHandled) return;
    isHandled = true;
    void Linking.getInitialURL().then((url) => {
      const code = url && codeFromLink(url);
      if (code) router.navigate(`/workspace/join?code=${code}`);
    });
  }, []);
}
