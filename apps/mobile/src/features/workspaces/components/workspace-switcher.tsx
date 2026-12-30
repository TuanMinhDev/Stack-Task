import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Icon, Text } from '@/components/ui';
import { OptionSheet } from '@/features/tasks/components/option-sheet';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useCurrentWorkspace, useWorkspaces } from '../hooks/use-workspaces';
import { WorkspaceBadge } from './workspace-badge';

export function WorkspaceSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: workspaces = [] } = useWorkspaces();
  const current = useCurrentWorkspace();
  const go = (href: '/workspace/new' | '/workspace/join') => {
    setIsOpen(false);
    router.push(href);
  };
  if (!current) return null;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Nhóm ${current.name}, bấm để đổi`}
        onPress={() => setIsOpen(true)}
        style={styles.trigger}
      >
        <WorkspaceBadge workspace={current} size={30} />
        <Text variant="heading" numberOfLines={1} style={styles.name}>
          {current.name}
        </Text>
        <Icon name="chevron-down" size={17} color="muted" />
      </Pressable>
      <OptionSheet
        isOpen={isOpen}
        title="Nhóm làm việc"
        selected={[current.id]}
        options={workspaces.map((workspace) => ({
          value: workspace.id,
          label: workspace.name,
          subtitle: workspace.isPersonal ? 'Chỉ mình bạn' : `${workspace.memberCount} thành viên`,
          leading: <WorkspaceBadge workspace={workspace} />,
        }))}
        onSelect={(id) => useWorkspaceStore.getState().setWorkspace(id)}
        onClose={() => setIsOpen(false)}
      >
        <View style={styles.actions}>
          <Button
            tone="soft"
            icon="add"
            label="Tạo nhóm"
            style={styles.grow}
            onPress={() => go('/workspace/new')}
          />
          <Button
            tone="soft"
            icon="enter-outline"
            label="Vào nhóm"
            style={styles.grow}
            onPress={() => go('/workspace/join')}
          />
        </View>
      </OptionSheet>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44 },
  name: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
});
