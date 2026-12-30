import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui';

export const PROJECT_ICONS: Record<string, IconName> = {
  layers: 'layers-outline',
  inbox: 'file-tray-outline',
  rocket: 'rocket-outline',
  calendar: 'calendar-outline',
  code: 'code-slash-outline',
  book: 'book-outline',
  home: 'home-outline',
  heart: 'heart-outline',
  cart: 'cart-outline',
  brush: 'brush-outline',
  megaphone: 'megaphone-outline',
  briefcase: 'briefcase-outline',
  airplane: 'airplane-outline',
  fitness: 'barbell-outline',
};

interface ProjectIconProps {
  icon: string;
  color: string;
  size?: number;
}

export function ProjectIcon({ icon, color, size = 42 }: ProjectIconProps) {
  const shape = { width: size, height: size, borderRadius: size * 0.3, backgroundColor: color };
  return (
    <View style={[styles.box, shape]}>
      <Icon name={PROJECT_ICONS[icon] ?? 'layers-outline'} size={size * 0.52} tint="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center' } });
