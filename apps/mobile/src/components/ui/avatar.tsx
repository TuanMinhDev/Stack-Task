import { type UserSummary, initialsOf } from '@stack-task/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { API_URL } from '@/lib/config';
import { getTokens } from '@/lib/tokens';
import { SWATCHES } from '@/theme';
import { Text } from './text';

function colorOf(id: string): string {
  const sum = [...id].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return SWATCHES[sum % SWATCHES.length]!;
}

export function Avatar({ user, size = 28 }: { user: UserSummary; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (user.avatarVersion) {
    return (
      <Image
        accessibilityLabel={user.name}
        style={shape}
        source={{
          uri: `${API_URL}/users/${user.id}/avatar?v=${user.avatarVersion}`,
          headers: { Authorization: `Bearer ${getTokens()?.accessToken}` },
          cacheKey: user.avatarVersion,
        }}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={user.name}
      style={[styles.fallback, shape, { backgroundColor: colorOf(user.id) }]}
    >
      <Text variant="strong" style={[styles.initials, { fontSize: size * 0.38 }]}>
        {initialsOf(user.name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#FFFFFF', lineHeight: undefined },
});
