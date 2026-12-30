import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Screen, Text, TextField } from '@/components/ui';
import { CodeScanner } from '@/features/workspaces/components/code-scanner';
import { useJoinWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { normalizeCode } from '@/features/workspaces/invite';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';

export default function JoinWorkspaceScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(normalizeCode(params.code ?? ''));
  const [isScanning, setIsScanning] = useState(false);
  const join = useJoinWorkspace();
  const submit = () =>
    join.mutate(code, {
      onSuccess: ({ name }) => {
        showToast(`Đã vào nhóm ${name}`);
        router.dismissTo('/projects');
      },
    });
  return (
    <Screen
      isModal
      title="Vào nhóm"
      footer={
        <Button
          label="Vào nhóm"
          isDisabled={code.length < 6}
          isLoading={join.isPending}
          onPress={submit}
        />
      }
    >
      <TextField
        label="Mã mời"
        placeholder="Nhập mã được gửi cho bạn"
        autoCapitalize="characters"
        autoCorrect={false}
        value={code}
        onChangeText={(text) => setCode(normalizeCode(text))}
        maxLength={16}
        error={join.error && messageOf(join.error)}
      />
      {isScanning ? (
        <CodeScanner
          onScan={(scanned) => {
            setCode(scanned);
            setIsScanning(false);
          }}
        />
      ) : (
        <Button
          tone="soft"
          icon="qr-code-outline"
          label="Quét mã QR"
          onPress={() => setIsScanning(true)}
        />
      )}
      <Text color="muted">Chủ nhóm hoặc quản trị xem được mã mời trong phần cài đặt nhóm.</Text>
    </Screen>
  );
}
