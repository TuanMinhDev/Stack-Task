import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Text, TextField } from '@/components/ui';
import { AuthForm } from '@/features/auth/components/auth-form';
import { signUp } from '@/features/auth/session';
import { messageOf } from '@/lib/api-client';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const register = useMutation({ mutationFn: signUp });
  const isShort = password !== '' && password.length < 8;
  const isMismatch = confirmation !== '' && confirmation !== password;
  const canSubmit =
    name.trim() !== '' && email.trim() !== '' && password.length >= 8 && confirmation === password;
  const submit = () => canSubmit && register.mutate({ name, email, password });
  return (
    <AuthForm
      title="Tạo tài khoản"
      message="Dùng cho việc riêng, hoặc mời cả nhóm cùng làm."
      prompt="Đã có tài khoản?"
      link={{ label: 'Đăng nhập', href: '/login' }}
    >
      <TextField label="Họ tên" value={name} onChangeText={setName} autoComplete="name" />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        label="Mật khẩu"
        isPassword
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        error={isShort ? 'Mật khẩu cần ít nhất 8 ký tự' : null}
      />
      <TextField
        label="Nhập lại mật khẩu"
        isPassword
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="none"
        autoComplete="new-password"
        error={isMismatch ? 'Hai mật khẩu chưa giống nhau' : null}
        onSubmitEditing={submit}
      />
      {register.error && (
        <Text color="danger" accessibilityLiveRegion="polite">
          {messageOf(register.error)}
        </Text>
      )}
      <Button
        label="Tạo tài khoản"
        onPress={submit}
        isLoading={register.isPending}
        isDisabled={!canSubmit}
      />
    </AuthForm>
  );
}
