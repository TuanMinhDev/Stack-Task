import { Button, EmptyState, Screen } from '@/components/ui';
import { OutboxCard } from '@/features/sync/components/outbox-card';
import { flushOutbox } from '@/features/sync/outbox';
import { useOutbox } from '@/stores/outbox-store';

export default function SyncScreen() {
  const { items, isFlushing } = useOutbox();
  const hasPending = items.some(({ status }) => status === 'pending');
  const ordered = [...items].sort(
    (a, b) => Number(a.status === 'pending') - Number(b.status === 'pending'),
  );
  return (
    <Screen
      hasBack
      title="Thay đổi chưa gửi"
      footer={
        hasPending && (
          <Button label="Gửi ngay" isLoading={isFlushing} onPress={() => void flushOutbox()} />
        )
      }
    >
      {items.length === 0 && (
        <EmptyState
          icon="cloud-done-outline"
          title="Đã gửi hết"
          message="Mọi thay đổi của bạn đều đã lên máy chủ."
        />
      )}
      {ordered.map((item) => (
        <OutboxCard key={item.id} item={item} />
      ))}
    </Screen>
  );
}
