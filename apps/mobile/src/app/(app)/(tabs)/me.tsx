import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Avatar, Card, type IconName, ListRow, Screen, Text } from '@/components/ui';
import { signOut } from '@/features/auth/session';
import { InstallCard } from '@/features/install/install-card';
import { SyncBanner } from '@/features/sync/components/sync-banner';
import { useCurrentWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { useOutbox } from '@/stores/outbox-store';
import { useSession } from '@/stores/session-store';
import { showAlert } from '@/lib/alert';

const GROUPS: { icon: IconName; title: string; href: Href }[][] = [
  [
    { icon: 'timer-outline', title: 'Tập trung', href: '/focus' },
    { icon: 'bar-chart-outline', title: 'Thống kê của tôi', href: '/reports' },
    { icon: 'sunny-outline', title: 'Kế hoạch sáng', href: '/plan' },
    { icon: 'moon-outline', title: 'Nhìn lại buổi tối', href: '/review' },
  ],
  [
    { icon: 'funnel-outline', title: 'Bộ lọc đã lưu', href: '/filters' },
    { icon: 'copy-outline', title: 'Mẫu dự án và mẫu việc', href: '/templates' },
    { icon: 'pricetags-outline', title: 'Nhãn', href: '/labels' },
    { icon: 'trash-outline', title: 'Thùng rác', href: '/trash' },
  ],
  [
    { icon: 'options-outline', title: 'Tùy chỉnh', href: '/preferences' },
    { icon: 'phone-portrait-outline', title: 'Thiết bị đang đăng nhập', href: '/devices' },
  ],
];

function confirmSignOut(): void {
  const waiting = useOutbox.getState().items.length;
  const message =
    waiting > 0
      ? `${waiting} thay đổi chưa gửi sẽ mất. Hãy nối mạng và chờ gửi xong trước khi đăng xuất.`
      : 'Dữ liệu lưu trên máy này sẽ được xóa, dữ liệu trên máy chủ vẫn còn.';
  showAlert('Đăng xuất?', message, [
    { text: 'Ở lại', style: 'cancel' },
    { text: 'Đăng xuất', style: 'destructive', onPress: () => void signOut() },
  ]);
}

export default function MeScreen() {
  const user = useSession((state) => state.user);
  const workspace = useCurrentWorkspace();
  if (!user) return null;
  return (
    <Screen title="Tôi">
      <SyncBanner />
      <InstallCard />
      <Card isFlush>
        <ListRow
          hasChevron
          title={user.name}
          subtitle={user.email}
          leading={<Avatar user={user} size={52} />}
          onPress={() => router.push('/account')}
        />
      </Card>
      {GROUPS.map((group) => (
        <Card key={group[0]!.title} isFlush>
          {group.map(({ icon, title, href }) => (
            <ListRow
              key={title}
              hasChevron
              icon={icon}
              title={title}
              subtitle={title === 'Nhãn' ? workspace?.name : undefined}
              onPress={() => router.push(href)}
            />
          ))}
        </Card>
      ))}
      <Card isFlush>
        <ListRow icon="log-out-outline" title="Đăng xuất" tone="danger" onPress={confirmSignOut} />
      </Card>
      <View style={styles.version}>
        <Text variant="small" color="muted">
          StackTask 1.0.0
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ version: { alignItems: 'center' } });
