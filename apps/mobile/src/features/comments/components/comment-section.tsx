import { type Task, type TaskComment, foldText } from '@stack-task/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Chip, IconButton, Section, Text, TextField } from '@/components/ui';
import { useCan, useMembers } from '@/features/workspaces/hooks/use-workspaces';
import { formatAgo } from '@/lib/format';
import { useCurrentUser } from '@/stores/session-store';
import { addComment, changeComment, useComments } from '../comments';
import { CommentText } from './comment-text';
import { showAlert } from '@/lib/alert';

const MENTION_PATTERN = /@([^@\n]{0,30})$/;

export function CommentSection({ task, canEdit }: { task: Task; canEdit: boolean }) {
  const user = useCurrentUser();
  const isManager = useCan(task.workspaceId, 'ADMIN');
  const { data: comments = [] } = useComments(task.id);
  const { data: members = [] } = useMembers(task.workspaceId);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const people = members.map((member) => member.user);
  const query = MENTION_PATTERN.exec(text)?.[1];
  const matches =
    query === undefined
      ? []
      : people.filter(
          ({ id, name }) => id !== user.id && foldText(name).includes(foldText(query.trim())),
        );
  const isComplete = matches.some(({ name }) => query === `${name} `);

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    const mentionIds = people.filter(({ name }) => body.includes(`@${name}`)).map(({ id }) => id);
    if (editingId) void changeComment(task.id, editingId, { body, mentionIds });
    else void addComment(task, body, mentionIds);
    setText('');
    setEditingId(null);
  };
  const openMenu = (comment: TaskComment) => {
    const isAuthor = comment.author.id === user.id;
    if (!isAuthor && !isManager) return;
    showAlert('Bình luận', undefined, [
      ...(isAuthor
        ? [
            {
              text: 'Sửa',
              onPress: () => {
                setEditingId(comment.id);
                setText(comment.body);
              },
            },
          ]
        : []),
      {
        text: 'Xóa',
        style: 'destructive' as const,
        onPress: () => void changeComment(task.id, comment.id, null),
      },
      { text: 'Đóng', style: 'cancel' as const },
    ]);
  };

  return (
    <Section title="Bình luận" count={comments.length || undefined}>
      {comments.map((comment) => (
        <Pressable
          key={comment.id}
          accessibilityHint="Giữ để sửa hoặc xóa"
          onLongPress={() => openMenu(comment)}
          style={styles.comment}
        >
          <Avatar user={comment.author} size={32} />
          <Card style={styles.bubble}>
            <View style={styles.meta}>
              <Text variant="label">{comment.author.name}</Text>
              <Text variant="small" color="muted">
                {formatAgo(comment.createdAt)}
                {comment.editedAt ? ', đã sửa' : ''}
              </Text>
            </View>
            <CommentText
              body={comment.body}
              mentioned={people.filter(({ id }) => comment.mentionIds.includes(id))}
            />
          </Card>
        </Pressable>
      ))}
      {canEdit && (
        <>
          {matches.length > 0 && !isComplete && (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.matches}
            >
              {matches.map(({ id, name }) => (
                <Chip
                  key={id}
                  icon="at"
                  label={name}
                  onPress={() => setText(text.replace(MENTION_PATTERN, `@${name} `))}
                />
              ))}
            </ScrollView>
          )}
          <View style={styles.composer}>
            <View style={styles.grow}>
              <TextField
                placeholder="Viết bình luận, gõ @ để nhắc tên"
                multiline
                style={styles.input}
                value={text}
                onChangeText={setText}
                maxLength={5000}
              />
            </View>
            <IconButton
              icon="send"
              label="Gửi bình luận"
              color="primary"
              isDisabled={!text.trim()}
              onPress={submit}
            />
          </View>
          {editingId && (
            <Button
              isCompact
              tone="ghost"
              label="Hủy sửa"
              onPress={() => {
                setEditingId(null);
                setText('');
              }}
            />
          )}
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  comment: { flexDirection: 'row', gap: 10 },
  bubble: { flex: 1, padding: 12, gap: 2 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  matches: { gap: 8 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  input: { minHeight: 48 },
});
