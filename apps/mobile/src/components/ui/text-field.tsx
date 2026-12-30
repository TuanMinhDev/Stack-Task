import { type ComponentProps, useState } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';
import { createStyles, fonts, radius, useColors } from '@/theme';
import { IconButton } from './icon-button';
import { Text } from './text';

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  isPassword?: boolean;
  ref?: ComponentProps<typeof TextInput>['ref'];
}

export function TextField({ label, error, isPassword, style, ref, ...props }: TextFieldProps) {
  const styles = useStyles();
  const colors = useColors();
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(true);
  return (
    <View style={styles.field}>
      {label && (
        <Text variant="label" aria-hidden>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.box,
          isFocused && { borderColor: colors.primary },
          Boolean(error) && { borderColor: colors.danger },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? props.placeholder}
          placeholderTextColor={colors.faint}
          maxFontSizeMultiplier={1.4}
          selectionColor={colors.primary}
          secureTextEntry={isPassword && isHidden}
          {...props}
          onFocus={(event) => {
            setIsFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, props.multiline && styles.multiline, style]}
        />
        {isPassword && (
          <IconButton
            icon={isHidden ? 'eye-outline' : 'eye-off-outline'}
            label={isHidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
            color="muted"
            onPress={() => setIsHidden(!isHidden)}
          />
        )}
      </View>
      {error && (
        <Text variant="small" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  field: { gap: 6 },
  box: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.medium,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
}));
