import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Card, Chip, ListRow, Screen, Section, Segmented, Text } from '@/components/ui';
import { useAccountActions } from '@/features/account/use-account';
import { requestPermission } from '@/features/notifications/reminders';
import { SwitchRow } from '@/features/settings/components/switch-row';
import { EstimateSheet } from '@/features/tasks/components/estimate-sheet';
import { messageOf } from '@/lib/api-client';
import { formatMinutes } from '@/lib/format';
import { type Appearance, usePreferences } from '@/stores/preferences-store';
import { useSession } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';

const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'Theo máy' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
];

const REMINDER_NOTE =
  Platform.OS === 'web'
    ? 'Bản web chỉ nhắc khi StackTask đang mở'
    : 'Nhắc những việc giao cho bạn, cả khi không có mạng';

interface ChoiceProps<T> {
  label: string;
  options: T[];
  value: T;
  format: (value: T) => string;
  onChange: (value: T) => void;
}

function Choice<T extends string | number>({
  label,
  options,
  value,
  format,
  onChange,
}: ChoiceProps<T>) {
  return (
    <View style={styles.choice}>
      <Text variant="label">{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <Chip
            key={option}
            label={format(option)}
            isActive={option === value}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}

export default function PreferencesScreen() {
  const preferences = usePreferences();
  const capacity = useSession((state) => state.user?.dailyCapacityMinutes ?? 480);
  const { update: updateProfile } = useAccountActions();
  const [isEditingCapacity, setIsEditingCapacity] = useState(false);
  const { update } = preferences;

  const toggleReminders = async (remindersEnabled: boolean) => {
    if (remindersEnabled && !(await requestPermission())) {
      showToast('Hãy bật thông báo cho StackTask trong Cài đặt máy', { tone: 'error' });
      return;
    }
    update({ remindersEnabled });
  };

  return (
    <Screen hasBack title="Tùy chỉnh">
      <Section title="Giao diện">
        <Segmented
          options={APPEARANCES}
          value={preferences.appearance}
          onChange={(appearance) => update({ appearance })}
        />
      </Section>
      <Section title="Nhắc hạn">
        <Card isFlush>
          <SwitchRow
            title="Nhắc trên máy này"
            subtitle={REMINDER_NOTE}
            value={preferences.remindersEnabled}
            onChange={(value) => void toggleReminders(value)}
          />
          {preferences.remindersEnabled && (
            <>
              <Choice
                label="Việc có giờ, nhắc trước"
                options={[0, 10, 30, 60]}
                value={preferences.reminderMinutes}
                format={(value) => (value === 0 ? 'Đúng giờ' : formatMinutes(value))}
                onChange={(reminderMinutes) => update({ reminderMinutes })}
              />
              <Choice
                label="Việc cả ngày, nhắc lúc"
                options={['07:00', '08:00', '09:00', '12:00']}
                value={preferences.allDayReminderTime}
                format={String}
                onChange={(allDayReminderTime) => update({ allDayReminderTime })}
              />
            </>
          )}
        </Card>
      </Section>
      <Section title="Tập trung">
        <Card isFlush>
          <Choice
            label="Một phiên làm"
            options={[15, 25, 45, 60]}
            value={preferences.focusMinutes}
            format={formatMinutes}
            onChange={(focusMinutes) => update({ focusMinutes })}
          />
          <Choice
            label="Nghỉ giữa phiên"
            options={[5, 10, 15]}
            value={preferences.breakMinutes}
            format={formatMinutes}
            onChange={(breakMinutes) => update({ breakMinutes })}
          />
        </Card>
      </Section>
      <Section title="Kế hoạch ngày">
        <Card isFlush>
          <ListRow
            hasChevron
            title="Sức làm mỗi ngày"
            subtitle="App cảnh báo khi kế hoạch vượt mức này"
            trailing={<Text variant="strong">{formatMinutes(capacity)}</Text>}
            onPress={() => setIsEditingCapacity(true)}
          />
        </Card>
      </Section>
      <EstimateSheet
        isOpen={isEditingCapacity}
        title="Sức làm mỗi ngày"
        presets={[120, 240, 360, 420, 480, 600]}
        canClear={false}
        value={capacity}
        onClose={() => setIsEditingCapacity(false)}
        onChange={(dailyCapacityMinutes) =>
          dailyCapacityMinutes &&
          updateProfile.mutate(
            { dailyCapacityMinutes },
            { onError: (error) => showToast(messageOf(error), { tone: 'error' }) },
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  choice: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
