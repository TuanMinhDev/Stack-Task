import type { Project } from '@stack-task/shared';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, ProgressBar, Text } from '@/components/ui';
import { ProjectIcon } from './project-icon';

export function ProjectCard({ project }: { project: Project }) {
  const { totalTasks, doneTasks } = project;
  const open = totalTasks - doneTasks;
  return (
    <Card style={styles.card} onPress={() => router.push(`/project/${project.id}`)}>
      <View style={styles.row}>
        <ProjectIcon icon={project.icon} color={project.color} />
        <View style={styles.texts}>
          <Text variant="heading" numberOfLines={1}>
            {project.name}
          </Text>
          <Text variant="small" color="muted" numberOfLines={1}>
            {totalTasks === 0
              ? 'Chưa có việc'
              : open === 0
                ? 'Đã xong hết'
                : `Còn ${open} việc, xong ${Math.round((doneTasks / totalTasks) * 100)}%`}
          </Text>
        </View>
      </View>
      {totalTasks > 0 && <ProgressBar value={doneTasks / totalTasks} tint={project.color} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, minWidth: 0 },
});
