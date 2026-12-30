import { type AlertButton, Modal, Pressable, View } from 'react-native';
import { useAlertStore } from '@/stores/alert-store';
import { createStyles, radius } from '@/theme';
import { Button } from './button';
import { Text } from './text';

const TONES = { default: 'primary', cancel: 'soft', destructive: 'danger' } as const;

export function AlertHost() {
  const styles = useStyles();
  const alert = useAlertStore((state) => state.alert);
  if (!alert) return null;
  const close = (button?: AlertButton) => {
    useAlertStore.setState({ alert: null });
    button?.onPress?.();
  };
  const cancel = () => close(alert.buttons.find(({ style }) => style === 'cancel'));
  const isRow = alert.buttons.length <= 2;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={cancel}>
      <View style={styles.root}>
        <Pressable aria-hidden focusable={false} style={styles.scrim} onPress={cancel} />
        <View role="alertdialog" aria-label={alert.title} style={styles.box}>
          <Text variant="heading">{alert.title}</Text>
          {alert.message && <Text color="muted">{alert.message}</Text>}
          <View style={[styles.buttons, isRow && styles.row]}>
            {alert.buttons.map((button) => (
              <Button
                key={button.text}
                label={button.text ?? 'Đóng'}
                tone={TONES[button.style ?? 'default']}
                style={isRow ? styles.grow : undefined}
                onPress={() => close(button)}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createStyles((colors) => ({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.scrim,
  },
  box: {
    width: '100%',
    maxWidth: 380,
    padding: 20,
    gap: 6,
    borderRadius: radius.sheet,
    backgroundColor: colors.raised,
  },
  buttons: { gap: 8, marginTop: 14 },
  row: { flexDirection: 'row' },
  grow: { flex: 1 },
}));
