import type { UserSummary } from '@stack-task/shared';
import { Text } from '@/components/ui';

interface CommentTextProps {
  body: string;
  mentioned: UserSummary[];
}

export function CommentText({ body, mentioned }: CommentTextProps) {
  const names = mentioned.map(({ name }) => `@${name}`);
  if (names.length === 0) return <Text>{body}</Text>;
  const escaped = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = body.split(new RegExp(`(${escaped.join('|')})`, 'g'));
  return (
    <Text>
      {parts.map((part, index) =>
        names.includes(part) ? (
          <Text key={index} variant="strong" color="primary">
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}
