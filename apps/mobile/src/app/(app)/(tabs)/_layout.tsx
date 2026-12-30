import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { useUnreadCount } from '@/features/notifications/hooks';
import { fonts, useColors } from '@/theme';

const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Hôm nay', icon: 'today-outline', active: 'today' },
  { name: 'stack', title: 'Chồng việc', icon: 'layers-outline', active: 'layers' },
  { name: 'projects', title: 'Dự án', icon: 'grid-outline', active: 'grid' },
  { name: 'inbox', title: 'Thông báo', icon: 'notifications-outline', active: 'notifications' },
  { name: 'me', title: 'Tôi', icon: 'person-circle-outline', active: 'person-circle' },
];

const WIDE_FROM = 900;
const BAR_HEIGHT = 56;

export default function TabsLayout() {
  const colors = useColors();
  const unread = useUnreadCount();
  const insets = useSafeAreaInsets();
  const isWide = useWindowDimensions().width >= WIDE_FROM;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: isWide ? 'left' : 'bottom',
        tabBarLabelPosition: isWide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: colors.primary,
        tabBarActiveBackgroundColor: isWide ? colors.primarySoft : undefined,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: isWide ? 15 : 11,
          lineHeight: isWide ? 22 : 15,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          ...(isWide ? { minWidth: 232, paddingTop: 20 } : { height: BAR_HEIGHT + insets.bottom }),
        },
        tabBarBadgeStyle: { backgroundColor: colors.danger, color: '#FFFFFF', fontSize: 11 },
      }}
    >
      {TABS.map(({ name, title, icon, active }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarBadge: name === 'inbox' && unread > 0 ? (unread > 9 ? '9+' : unread) : undefined,
            tabBarIcon: ({ focused }) => (
              <Icon
                name={focused ? active : icon}
                size={23}
                color={focused ? 'primary' : 'muted'}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
