import { Platform, Switch } from 'react-native';
import { ListRow } from '@/components/ui';
import { useColors } from '@/theme';

const WEB_PROPS = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {};

interface SwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ title, subtitle, value, onChange }: SwitchRowProps) {
  const colors = useColors();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      trailing={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.line }}
          thumbColor={Platform.OS === 'ios' ? undefined : '#FFFFFF'}
          {...WEB_PROPS}
        />
      }
    />
  );
}
