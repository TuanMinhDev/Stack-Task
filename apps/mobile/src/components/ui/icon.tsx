import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { type Colors, useColors } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: keyof Colors;
  tint?: string;
}

export function Icon({ name, size = 20, color = 'ink', tint }: IconProps) {
  const colors = useColors();
  return <Ionicons name={name} size={size} color={tint ?? colors[color]} />;
}
