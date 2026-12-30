import { useState } from 'react';
import { Button, Sheet, Text, TextField } from '@/components/ui';
import { messageOf } from '@/lib/api-client';
import { useAccountActions } from '../use-account';

export function DeleteAccountSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { remove } = useAccountActions();
  const [password, setPassword] = useState('');
  return (
    <Sheet
      isOpen={isOpen}
      title="Xóa tài khoản"
      onClose={onClose}
      footer={
        <Button
          tone="danger"
          label="Xóa tài khoản vĩnh viễn"
          isDisabled={!password}
          isLoading={remove.isPending}
          onPress={() => remove.mutate(password)}
        />
      }
    >
      <Text>
        Không gian cá nhân và mọi việc trong đó sẽ bị xóa, không lấy lại được. Nếu bạn là chủ một
        nhóm còn người khác, hãy trao quyền chủ nhóm trước.
      </Text>
      <TextField
        isPassword
        label="Nhập mật khẩu để xác nhận"
        value={password}
        onChangeText={setPassword}
        error={remove.error && messageOf(remove.error)}
      />
    </Sheet>
  );
}
