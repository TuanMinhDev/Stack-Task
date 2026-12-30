import type { SearchResult } from '@stack-task/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Avatar,
  Card,
  EmptyState,
  ListRow,
  QueryState,
  Screen,
  Section,
  TextField,
} from '@/components/ui';
import { ProjectCard } from '@/features/projects/components/project-card';
import { TaskRow } from '@/features/tasks/components/task-row';
import { api } from '@/lib/api-client';

const MIN_LENGTH = 2;

function useDelayed(value: string, delay = 300): string {
  const [delayed, setDelayed] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return delayed;
}

function Results({ tasks, projects, comments }: SearchResult) {
  if (tasks.length + projects.length + comments.length === 0) {
    return <EmptyState icon="search" title="Không tìm thấy" message="Thử từ ngắn hơn xem sao." />;
  }
  return (
    <>
      {projects.length > 0 && (
        <Section title="Dự án" count={projects.length}>
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </Section>
      )}
      {tasks.length > 0 && (
        <Section title="Công việc" count={tasks.length}>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </Section>
      )}
      {comments.length > 0 && (
        <Section title="Bình luận" count={comments.length}>
          <Card isFlush>
            {comments.map(({ id, taskId, taskTitle, author, body }) => (
              <ListRow
                key={id}
                title={body}
                subtitle={`${author.name}, trong “${taskTitle}”`}
                leading={<Avatar user={author} size={34} />}
                onPress={() => router.push(`/task/${taskId}`)}
              />
            ))}
          </Card>
        </Section>
      )}
    </>
  );
}

export default function SearchScreen() {
  const [text, setText] = useState('');
  const term = useDelayed(text.trim());
  const isReady = term.length >= MIN_LENGTH;
  const query = useQuery({
    queryKey: ['search', term],
    queryFn: () => api.get<SearchResult>(`/search?q=${encodeURIComponent(term)}`),
    enabled: isReady,
    placeholderData: keepPreviousData,
  });
  return (
    <Screen hasBack title="Tìm kiếm">
      <TextField
        autoFocus
        placeholder="Tên việc, dự án, bình luận"
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        value={text}
        onChangeText={setText}
        maxLength={100}
      />
      {isReady ? (
        <QueryState query={query}>{(result) => <Results {...result} />}</QueryState>
      ) : (
        <EmptyState
          icon="search"
          title="Tìm trong mọi nhóm"
          message="Gõ từ hai chữ trở lên, có dấu hay không dấu đều được."
        />
      )}
    </Screen>
  );
}
