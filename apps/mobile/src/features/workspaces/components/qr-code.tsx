import createQr from 'qrcode-generator';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const QUIET = 2;

export function QrCode({ value, size = 196 }: { value: string; size?: number }) {
  const { path, count } = useMemo(() => {
    const qr = createQr(0, 'M');
    qr.addData(value);
    qr.make();
    const modules = qr.getModuleCount();
    const cells: string[] = [];
    for (let row = 0; row < modules; row += 1) {
      for (let column = 0; column < modules; column += 1) {
        if (qr.isDark(row, column)) cells.push(`M${column + QUIET} ${row + QUIET}h1v1h-1z`);
      }
    }
    return { path: cells.join(''), count: modules + QUIET * 2 };
  }, [value]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Mã QR vào nhóm">
      <Svg width={size} height={size} viewBox={`0 0 ${count} ${count}`}>
        <Path d={`M0 0h${count}v${count}h-${count}z`} fill="#FFFFFF" />
        <Path d={path} fill="#1C1B3A" />
      </Svg>
    </View>
  );
}
