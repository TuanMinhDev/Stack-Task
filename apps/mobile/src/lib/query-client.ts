import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: WEEK_MS,
      retry: (count, error) => !(error instanceof ApiError) && count < 1,
      networkMode: 'offlineFirst',
    },
    mutations: { networkMode: 'always' },
  },
});

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: 'stacktask.cache' }),
  maxAge: WEEK_MS,
  buster: '1',
};
