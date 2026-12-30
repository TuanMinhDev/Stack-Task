import { useState } from 'react';
import { Button, Sheet, Text, TextField } from '@/components/ui';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { useAccountActions } from '../use-account';

const EMPTY = { currentPassword: '', newPassword: '', repeated: '' };

export function PasswordSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { changePassword } = useAccountActions();
  const [form, setForm] = useState(EMPTY);
  const { currentPassword, newPassword, repeated } = form;
  const isMismatch = repeated.length > 0 && repeated !== newPassword;
  const isReady = currentPassword && newPassword.length >= 8 && repeated === newPassword;
  const submit = () =>
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setForm(EMPTY);
          onClose();
          showToast('Đã đổi mật khẩu, thiết bị khác phải đăng nhập lại');
        },
      },
    );
  return (
    <Sheet
      isOpen={isOpen}
      title="Đổi mật khẩu"
      onClose={onClose}
      footer={
        <Button
          label="Đổi mật khẩu"
          isDisabled={!isReady}
          isLoading={changePassword.isPending}
          onPress={submit}
        />
      }
    >
      <TextField
        isPassword
        label="Mật khẩu hiện tại"
        autoComplete="current-password"
        value={currentPassword}
        onChangeText={(text) => setForm({ ...form, currentPassword: text })}
      />
      <TextField
        isPassword
        label="Mật khẩu mới"
        placeholder="Từ 8 ký tự"
        autoComplete="new-password"
        value={newPassword}
        onChangeText={(text) => setForm({ ...form, newPassword: text })}
      />
      <TextField
        isPassword
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        value={repeated}
        onChangeText={(text) => setForm({ ...form, repeated: text })}
        error={isMismatch ? 'Hai mật khẩu chưa giống nhau' : null}
      />
      {changePassword.error && <Text color="danger">{messageOf(changePassword.error)}</Text>}
    </Sheet>
  );
}
