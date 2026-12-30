import { type Project, hasRole } from '@stack-task/shared';
import { useProjects } from '@/features/projects/hooks/use-projects';
import { ProjectIcon } from '@/features/projects/components/project-icon';
import { useWorkspaces } from '@/features/workspaces/hooks/use-workspaces';
import { OptionSheet } from './option-sheet';

interface ProjectSheetProps {
  isOpen: boolean;
  selectedId?: string;
  onSelect: (project: Project) => void;
  onClose: () => void;
}

export function useWritableProjects(): Project[] {
  const { data: projects = [] } = useProjects();
  const { data: workspaces = [] } = useWorkspaces();
  return projects.filter(({ workspaceId }) => {
    const role = workspaces.find(({ id }) => id === workspaceId)?.role;
    return role !== undefined && hasRole(role, 'MEMBER');
  });
}

export function ProjectSheet({ isOpen, selectedId, onSelect, onClose }: ProjectSheetProps) {
  const projects = useWritableProjects();
  const { data: workspaces = [] } = useWorkspaces();
  return (
    <OptionSheet
      isOpen={isOpen}
      title="Dự án"
      selected={selectedId ? [selectedId] : []}
      options={projects.map((project) => ({
        value: project.id,
        label: project.name,
        subtitle: workspaces.find(({ id }) => id === project.workspaceId)?.name,
        leading: <ProjectIcon icon={project.icon} color={project.color} size={34} />,
      }))}
      onSelect={(id) => onSelect(projects.find((project) => project.id === id)!)}
      onClose={onClose}
    />
  );
}
