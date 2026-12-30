import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Icon, Text } from '@/components/ui';
import { useOutbox } from '@/stores/outbox-store';
import { radius, useColors } from '@/theme';

export function SyncBanner() {
  const colors = useColors();
  const items = useOutbox((state) => state.items);
  if (items.length === 0) return null;
  const problems = items.filter(({ status }) => status !== 'pending').length;
  const label =
    problems > 0
      ? `${problems} thay đổi cần bạn xem lại`
      : `${items.length} thay đổi sẽ gửi khi có mạng`;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/sync')}
      style={[
        styles.banner,
        { backgroundColor: problems > 0 ? colors.dangerSoft : colors.warningSoft },
      ]}
    >
      <Icon
        name={problems > 0 ? 'alert-circle-outline' : 'cloud-offline-outline'}
        size={18}
        color={problems > 0 ? 'danger' : 'warning'}
      />
      <Text variant="label" color={problems > 0 ? 'danger' : 'warning'} style={styles.label}>
        {label}
      </Text>
      <Icon name="chevron-forward" size={16} color={problems > 0 ? 'danger' : 'warning'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.medium,
  },
  label: { flex: 1 },
});
