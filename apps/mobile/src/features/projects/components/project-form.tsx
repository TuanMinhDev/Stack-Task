import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Icon, SwatchPicker, Text, TextField } from '@/components/ui';
import { radius, useColors } from '@/theme';
import type { ProjectInput } from '../hooks/use-projects';
import { PROJECT_ICONS } from './project-icon';
import { SwitchRow } from '@/features/settings/components/switch-row';

interface ProjectFormProps {
  value: ProjectInput;
  isPersonal: boolean;
  onChange: (value: ProjectInput) => void;
}

export function ProjectForm({ value, isPersonal, onChange }: ProjectFormProps) {
  const colors = useColors();
  const set = (changes: Partial<ProjectInput>) => onChange({ ...value, ...changes });
  return (
    <>
      <TextField
        label="Tên dự án"
        value={value.name}
        onChangeText={(name) => set({ name })}
        maxLength={120}
      />
      <TextField
        label="Mô tả"
        multiline
        value={value.description}
        onChangeText={(description) => set({ description })}
        maxLength={2000}
      />
      <View style={styles.field}>
        <Text variant="label">Màu</Text>
        <SwatchPicker value={value.color} onChange={(color) => set({ color })} />
      </View>
      <View style={styles.field}>
        <Text variant="label">Biểu tượng</Text>
        <View accessibilityRole="radiogroup" style={styles.icons}>
          {Object.entries(PROJECT_ICONS).map(([icon, name], index) => {
            const isSelected = icon === value.icon;
            return (
              <Pressable
                key={icon}
                accessibilityRole="radio"
                accessibilityLabel={`Biểu tượng ${index + 1}`}
                accessibilityState={{ checked: isSelected }}
                onPress={() => set({ icon })}
                style={[
                  styles.icon,
                  { backgroundColor: isSelected ? value.color : colors.surface },
                  { borderColor: isSelected ? value.color : colors.line },
                ]}
              >
                <Icon name={name} tint={isSelected ? '#FFFFFF' : colors.muted} />
              </Pressable>
            );
          })}
        </View>
      </View>
      {!isPersonal && (
        <Card isFlush>
          <SwitchRow
            title="Duyệt việc trước khi xong"
            subtitle="Người làm gửi duyệt, người giao hoặc quản trị đồng ý thì việc mới tính là xong."
            value={value.requiresReview}
            onChange={(requiresReview) => set({ requiresReview })}
          />
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  icon: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
