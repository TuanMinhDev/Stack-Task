import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { messageOf } from '@/lib/api-client';
import { useColors } from '@/theme';
import { EmptyState } from './empty-state';

interface QueryStateProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  const colors = useColors();
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title="Chưa tải được"
        message={messageOf(query.error)}
        action={{ label: 'Thử lại', onPress: () => void query.refetch() }}
      />
    );
  }
  return (
    <View style={{ padding: 40 }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
