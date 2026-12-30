import { Button, Card, ListRow, QueryState, Screen, Text } from '@/components/ui';
import { useRevokeSession, useSessions } from '@/features/account/use-account';
import { messageOf } from '@/lib/api-client';
import { formatAgo } from '@/lib/format';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

export default function DevicesScreen() {
  const query = useSessions();
  const revoke = useRevokeSession();
  const confirm = (title: string, id?: string) =>
    showAlert(title, 'Thiết bị đó phải nhập lại mật khẩu để dùng tiếp.', [
      { text: 'Thôi', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () =>
          revoke.mutate(id, {
            onError: (error) => showToast(messageOf(error), { tone: 'error' }),
          }),
      },
    ]);
  return (
    <Screen
      hasBack
      title="Thiết bị đang đăng nhập"
      onRefresh={query.refetch}
      isRefreshing={query.isRefetching}
    >
      <QueryState query={query}>
        {(sessions) => (
          <>
            <Card isFlush>
              {sessions.map(({ id, deviceName, lastUsedAt, isCurrent }) => (
                <ListRow
                  key={id}
                  icon="phone-portrait-outline"
                  title={deviceName}
                  subtitle={
                    isCurrent
                      ? 'Máy đang dùng'
                      : `Dùng lần cuối ${formatAgo(lastUsedAt).toLowerCase()}`
                  }
                  trailing={
                    !isCurrent && (
                      <Button
                        isCompact
                        tone="danger"
                        label="Đăng xuất"
                        onPress={() => confirm(`Đăng xuất ${deviceName}?`, id)}
                      />
                    )
                  }
                />
              ))}
            </Card>
            {sessions.length > 1 && (
              <Button
                tone="soft"
                label="Đăng xuất mọi thiết bị khác"
                onPress={() => confirm('Đăng xuất mọi thiết bị khác?')}
              />
            )}
            <Text variant="small" color="muted">
              Thấy thiết bị lạ thì đăng xuất thiết bị đó rồi đổi mật khẩu.
            </Text>
          </>
        )}
      </QueryState>
    </Screen>
  );
}
