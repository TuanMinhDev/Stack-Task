import type { Workspace } from '@stack-task/shared';
import * as Clipboard from 'expo-clipboard';
import { Share, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@/components/ui';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { radius } from '@/theme';
import { useWorkspaceActions } from '../hooks/use-workspaces';
import { inviteLink } from '../invite';
import { QrCode } from './qr-code';
import { showAlert } from '@/lib/alert';

export function InviteCard({ workspace, code }: { workspace: Workspace; code: string }) {
  const { resetCode } = useWorkspaceActions(workspace.id);
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    showToast('Đã chép mã mời');
  };
  const share = () =>
    void Share.share({
      message: `Vào nhóm ${workspace.name} trên StackTask bằng mã ${code}\n${inviteLink(code)}`,
    }).catch((error: Error) => (error.name === 'AbortError' ? undefined : copy()));
  const confirmReset = () =>
    showAlert('Đổi mã mời?', 'Mã và mã QR cũ sẽ không dùng được nữa.', [
      { text: 'Giữ mã cũ', style: 'cancel' },
      {
        text: 'Đổi mã',
        onPress: () =>
          resetCode.mutate(undefined, {
            onSuccess: () => showToast('Đã đổi mã mời'),
            onError: (error) => showToast(messageOf(error), { tone: 'error' }),
          }),
      },
    ]);
  return (
    <Card style={styles.card}>
      <View style={styles.qr}>
        <QrCode value={inviteLink(code)} />
      </View>
      <Text selectable variant="title" style={styles.code}>
        {code}
      </Text>
      <Text variant="small" color="muted" align="center">
        Người có mã này sẽ vào nhóm với quyền thành viên.
      </Text>
      <View style={styles.row}>
        <Button
          isCompact
          tone="soft"
          icon="copy-outline"
          label="Chép"
          onPress={() => void copy()}
        />
        <Button isCompact tone="soft" icon="share-outline" label="Gửi" onPress={share} />
        <Button isCompact tone="ghost" label="Đổi mã" onPress={confirmReset} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 10 },
  qr: { padding: 8, borderRadius: radius.medium, backgroundColor: '#FFFFFF' },
  code: { letterSpacing: 3 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
});
