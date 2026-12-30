import type { AppNotification } from '@stack-task/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Avatar, Button, Card, EmptyState, Icon, QueryState, Screen, Text } from '@/components/ui';
import { useMarkRead, useNotifications } from '@/features/notifications/hooks';
import {
  NOTIFICATION_META,
  notificationDetail,
  notificationText,
} from '@/features/notifications/notification-text';
import { formatAgo } from '@/lib/format';
import { createStyles, useColors } from '@/theme';

function NotificationRow({ item, onOpen }: { item: AppNotification; onOpen: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  const { icon, color } = NOTIFICATION_META[item.type];
  const isUnread = !item.readAt;
  const detail = notificationDetail(item);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isUnread ? 'Chưa đọc. ' : ''}${notificationText(item)}`}
      onPress={onOpen}
      style={({ pressed }) => [styles.row, isUnread && styles.unread, pressed && { opacity: 0.7 }]}
    >
      {item.actor ? (
        <View style={styles.avatar}>
          <Avatar user={item.actor} size={40} />
          <View style={[styles.badge, { backgroundColor: colors[color] }]}>
            <Icon name={icon} size={11} color="surface" />
          </View>
        </View>
      ) : (
        <View style={styles.icon}>
          <Icon name={icon} size={21} color={color} />
        </View>
      )}
      <View style={styles.texts}>
        <Text variant={isUnread ? 'strong' : 'body'}>{notificationText(item)}</Text>
        {detail && (
          <Text variant="small" color="muted" numberOfLines={2}>
            {detail}
          </Text>
        )}
        <Text variant="small" color="muted">
          {formatAgo(item.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function InboxScreen() {
  const query = useNotifications();
  const markRead = useMarkRead();
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const hasUnread = (query.data?.pages[0]?.unreadCount ?? 0) > 0;
  const open = (item: AppNotification) => {
    if (!item.readAt) markRead.mutate(item.id);
    if (item.taskId) router.push(`/task/${item.taskId}`);
    else if (item.type === 'MEMBER_JOINED' && item.workspaceId) {
      router.push(`/workspace/${item.workspaceId}`);
    }
  };
  return (
    <Screen
      title="Thông báo"
      actions={
        hasUnread && (
          <Button
            isCompact
            tone="ghost"
            label="Đọc hết"
            onPress={() => markRead.mutate(undefined)}
          />
        )
      }
      onRefresh={query.refetch}
      isRefreshing={query.isRefetching}
    >
      <QueryState query={query}>
        {() =>
          items.length === 0 ? (
            <EmptyState
              icon="notifications-outline"
              title="Chưa có thông báo"
              message="Khi ai đó giao việc, nhắc tên bạn hoặc gửi duyệt, thông báo sẽ hiện ở đây."
            />
          ) : (
            <Card isFlush>
              {items.map((item) => (
                <NotificationRow key={item.id} item={item} onOpen={() => open(item)} />
              ))}
            </Card>
          )
        }
      </QueryState>
      {query.hasNextPage && (
        <Button
          tone="soft"
          label="Xem thêm"
          isLoading={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        />
      )}
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  unread: { backgroundColor: colors.primarySoft },
  avatar: { alignSelf: 'flex-start' },
  texts: { flex: 1, minWidth: 0, gap: 1 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
