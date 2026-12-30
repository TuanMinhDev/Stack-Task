import { type Workspace, initialsOf } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from '@/components/ui';

interface WorkspaceBadgeProps {
  workspace: Pick<Workspace, 'name' | 'color' | 'isPersonal'>;
  size?: number;
}

export function WorkspaceBadge({ workspace, size = 36 }: WorkspaceBadgeProps) {
  const shape = {
    width: size,
    height: size,
    borderRadius: size * 0.3,
    backgroundColor: workspace.color,
  };
  return (
    <View style={[styles.badge, shape]}>
      {workspace.isPersonal ? (
        <Icon name="person" size={size * 0.5} tint="#FFFFFF" />
      ) : (
        <Text variant="strong" style={{ color: '#FFFFFF', fontSize: size * 0.36 }}>
          {initialsOf(workspace.name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ badge: { alignItems: 'center', justifyContent: 'center' } });
