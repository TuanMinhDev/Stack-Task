import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, ListRow, Screen, TextField } from '@/components/ui';
import { DeleteAccountSheet } from '@/features/account/components/delete-account-sheet';
import { PasswordSheet } from '@/features/account/components/password-sheet';
import { useAccountActions } from '@/features/account/use-account';
import { pickImage } from '@/features/attachments/pick-file';
import { messageOf } from '@/lib/api-client';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';

const onError = (error: Error) => showToast(messageOf(error), { tone: 'error' });

export default function AccountScreen() {
  const user = useSession((state) => state.user);
  const { update, setAvatar, removeAvatar } = useAccountActions();
  const [name, setName] = useState(user?.name ?? '');
  const [sheet, setSheet] = useState<'password' | 'delete' | null>(null);
  if (!user) return null;
  const changeAvatar = async () => {
    const image = await pickImage();
    if (image) setAvatar.mutate(image, { onError });
  };
  const save = () =>
    update.mutate({ name: name.trim() }, { onSuccess: () => showToast('Đã lưu'), onError });
  return (
    <Screen hasBack title="Tài khoản">
      <View style={styles.avatar}>
        <Avatar user={user} size={96} />
        <View style={styles.row}>
          <Button
            isCompact
            tone="soft"
            label="Đổi ảnh"
            isLoading={setAvatar.isPending}
            onPress={() => void changeAvatar()}
          />
          {user.avatarVersion && (
            <Button
              isCompact
              tone="ghost"
              label="Bỏ ảnh"
              onPress={() => removeAvatar.mutate(undefined, { onError })}
            />
          )}
        </View>
      </View>
      <TextField label="Họ và tên" value={name} onChangeText={setName} maxLength={100} />
      <TextField label="Email" value={user.email} editable={false} />
      {name.trim() !== user.name && (
        <Button
          label="Lưu tên"
          isDisabled={!name.trim()}
          isLoading={update.isPending}
          onPress={save}
        />
      )}
      <Card isFlush>
        <ListRow
          hasChevron
          icon="key-outline"
          title="Đổi mật khẩu"
          onPress={() => setSheet('password')}
        />
        <ListRow
          tone="danger"
          icon="trash-outline"
          title="Xóa tài khoản"
          onPress={() => setSheet('delete')}
        />
      </Card>
      <PasswordSheet isOpen={sheet === 'password'} onClose={() => setSheet(null)} />
      <DeleteAccountSheet isOpen={sheet === 'delete'} onClose={() => setSheet(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 8 },
});
