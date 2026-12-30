import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { radius } from '@/theme';
import { codeFromScan } from '../invite';

export function CodeScanner({ onScan }: { onScan: (code: string) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const isScanned = useRef(false);
  if (!permission) return null;
  if (!permission.granted) {
    return (
      <View style={styles.ask}>
        <Text color="muted" align="center">
          Cần quyền dùng máy ảnh để quét mã QR.
        </Text>
        <Button
          tone="soft"
          label={permission.canAskAgain ? 'Cho phép máy ảnh' : 'Mở cài đặt'}
          onPress={() =>
            void (permission.canAskAgain ? requestPermission() : Linking.openSettings())
          }
        />
      </View>
    );
  }
  return (
    <View style={styles.frame}>
      <CameraView
        style={styles.camera}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          const code = codeFromScan(data);
          if (!code || isScanned.current) return;
          isScanned.current = true;
          onScan(code);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 12, padding: 16 },
  frame: { aspectRatio: 1, borderRadius: radius.large, overflow: 'hidden' },
  camera: { flex: 1 },
});
