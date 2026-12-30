import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '@/components/ui';
import { useColors } from '@/theme';

export default function NotFoundScreen() {
  const colors = useColors();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <EmptyState
        icon="help-circle-outline"
        title="Không có trang này"
        message="Đường dẫn sai hoặc nội dung đã bị xóa."
        action={{ label: 'Về trang chính', onPress: () => router.replace('/') }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, justifyContent: 'center' } });
