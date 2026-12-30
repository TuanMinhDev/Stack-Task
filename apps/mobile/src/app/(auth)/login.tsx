import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Text, TextField } from '@/components/ui';
import { AuthForm } from '@/features/auth/components/auth-form';
import { signIn } from '@/features/auth/session';
import { messageOf } from '@/lib/api-client';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useMutation({ mutationFn: signIn });
  const canSubmit = email.trim() !== '' && password !== '';
  const submit = () => canSubmit && login.mutate({ email, password });
  return (
    <AuthForm
      title="Chào bạn"
      message="Mở chồng việc của bạn và làm từng việc một."
      prompt="Chưa có tài khoản?"
      link={{ label: 'Đăng ký', href: '/register' }}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
      />
      <TextField
        label="Mật khẩu"
        isPassword
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {login.error && (
        <Text color="danger" accessibilityLiveRegion="polite">
          {messageOf(login.error)}
        </Text>
      )}
      <Button
        label="Đăng nhập"
        onPress={submit}
        isLoading={login.isPending}
        isDisabled={!canSubmit}
      />
    </AuthForm>
  );
}
