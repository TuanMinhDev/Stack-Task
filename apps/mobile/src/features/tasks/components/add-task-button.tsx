import { type Href, router } from 'expo-router';
import { Pressable } from 'react-native';
import { Icon } from '@/components/ui';
import { createStyles } from '@/theme';

export function AddTaskButton({ projectId }: { projectId?: string }) {
  const styles = useStyles();
  const href = (projectId ? `/task/new?projectId=${projectId}` : '/task/new') as Href;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Thêm việc"
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.button, pressed && { transform: [{ scale: 0.95 }] }]}
    >
      <Icon name="add" size={30} color="onAccent" />
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  button: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.background,
  },
}));
