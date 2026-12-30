import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Screen, SwatchPicker, Text, TextField } from '@/components/ui';
import { WorkspaceBadge } from '@/features/workspaces/components/workspace-badge';
import { useCreateWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { SWATCHES } from '@/theme';

export default function NewWorkspaceScreen() {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SWATCHES[2]!);
  const create = useCreateWorkspace();
  const submit = () =>
    create.mutate(
      { name: name.trim(), color },
      { onSuccess: ({ id }) => router.replace(`/workspace/${id}`) },
    );
  return (
    <Screen
      isModal
      title="Tạo nhóm"
      footer={
        <Button
          label="Tạo nhóm"
          isDisabled={!name.trim()}
          isLoading={create.isPending}
          onPress={submit}
        />
      }
    >
      <View style={styles.preview}>
        <WorkspaceBadge
          size={76}
          workspace={{ name: name.trim() || 'Nhóm', color, isPersonal: false }}
        />
      </View>
      <TextField
        autoFocus
        label="Tên nhóm"
        placeholder="Ví dụ: Nhóm thiết kế"
        value={name}
        onChangeText={setName}
        maxLength={100}
        error={create.error && messageOf(create.error)}
      />
      <Text variant="label">Màu</Text>
      <SwatchPicker value={color} onChange={setColor} />
      <Text color="muted">Tạo xong bạn sẽ có mã mời và mã QR để gọi mọi người vào.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ preview: { alignItems: 'center', paddingVertical: 12 } });
