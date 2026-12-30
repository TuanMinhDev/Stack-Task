import { type Href, router } from 'expo-router';
import { useEffect } from 'react';

export function useNotificationTaps(): void {
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return;
    const open = ({ data }: MessageEvent<{ type?: string; url?: string }>) => {
      if (data.type === 'OPEN' && data.url?.startsWith('/')) router.push(data.url as Href);
    };
    worker.addEventListener('message', open);
    return () => worker.removeEventListener('message', open);
  }, []);
}
