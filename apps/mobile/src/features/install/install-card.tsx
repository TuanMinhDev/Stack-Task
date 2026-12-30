import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Icon, type IconName, ListRow, Sheet, Text } from '@/components/ui';
import { isInstallable, promptInstall } from '@/lib/web-app';

const STEPS: { icon: IconName; text: string }[] = [
  {
    icon: 'share-outline',
    text: 'Trên iPhone, mở trang này bằng Safari rồi bấm Chia sẻ. Máy đời mới: bấm nút ba chấm ở góc dưới, chọn Chia sẻ.',
  },
  {
    icon: 'add-circle-outline',
    text: 'Chọn Thêm vào Màn hình chính. Không thấy thì bấm Thêm (nút ba chấm) để hiện đủ mục.',
  },
  {
    icon: 'checkmark-circle-outline',
    text: 'Để bật “Mở dưới dạng ứng dụng web”, rồi bấm Thêm.',
  },
  { icon: 'apps-outline', text: 'Mở StackTask từ biểu tượng mới và đăng nhập lại một lần.' },
];

export function InstallCard() {
  const [isOpen, setIsOpen] = useState(false);
  if (!isInstallable) return null;
  const install = async () => {
    if (!(await promptInstall())) setIsOpen(true);
  };
  return (
    <Card isFlush>
      <ListRow
        hasChevron
        icon="download-outline"
        title="Cài ra màn hình chính"
        subtitle="Mở toàn màn hình như ứng dụng, không còn thanh địa chỉ"
        onPress={() => void install()}
      />
      <Sheet isOpen={isOpen} title="Cài ra màn hình chính" onClose={() => setIsOpen(false)}>
        {STEPS.map(({ icon, text }) => (
          <View key={icon} style={styles.step}>
            <Icon name={icon} size={24} color="primary" />
            <Text style={styles.text}>{text}</Text>
          </View>
        ))}
        <Text variant="small" color="muted">
          Trên Android và máy tính, mở menu của Chrome rồi chọn Cài đặt ứng dụng.
        </Text>
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 },
  text: { flex: 1 },
});
