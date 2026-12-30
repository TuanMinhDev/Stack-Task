import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { Text } from '@/components/ui';
import { useColors, useIsDark } from '@/theme';
import type { Bucket } from '../buckets';

const HEIGHT = 132;
const TOP = 6;
const SERIES = { light: ['#4B48B5', '#0E9AA7'], dark: ['#7D79F0', '#169AA8'] };

function barPath(x: number, width: number, height: number): string {
  const corner = Math.min(4, width / 2, height);
  const top = HEIGHT - height;
  return [
    `M${x} ${HEIGHT}V${top + corner}`,
    `Q${x} ${top} ${x + corner} ${top}H${x + width - corner}`,
    `Q${x + width} ${top} ${x + width} ${top + corner}V${HEIGHT}Z`,
  ].join('');
}

function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 6, 8, 10].map((n) => n * step).find((limit) => limit >= value)!;
}

interface BarChartProps {
  buckets: Bucket[];
  series: string[];
  format?: (value: number) => string;
}

export function BarChart({ buckets, series, format = String }: BarChartProps) {
  const colors = useColors();
  const palette = SERIES[useIsDark() ? 'dark' : 'light'];
  const [width, setWidth] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const max = niceMax(Math.max(...buckets.flatMap(({ values }) => values)));
  const slot = width / buckets.length;
  const barWidth = Math.max(
    2,
    Math.min(22, (slot * 0.68 - (series.length - 1) * 2) / series.length),
  );
  const groupWidth = barWidth * series.length + (series.length - 1) * 2;
  const labelEvery = Math.ceil(buckets.length / 7);
  const selected = buckets.find(({ key }) => key === selectedKey) ?? buckets.at(-1)!;
  return (
    <View style={styles.chart}>
      <View style={styles.legend}>
        <Text variant="small" color="muted">
          {selected.title}
        </Text>
        <View style={styles.values}>
          {series.map((name, index) => (
            <View key={name} style={styles.value}>
              <View style={[styles.key, { backgroundColor: palette[index] }]} />
              <Text variant="label">{`${name}: ${format(selected.values[index]!)}`}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.plot} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT}>
            {[0, 0.5, 1].map((ratio) => {
              const y = HEIGHT - 0.5 - ratio * (HEIGHT - TOP);
              return (
                <Line
                  key={ratio}
                  x1={0}
                  x2={width}
                  y1={y}
                  y2={y}
                  stroke={colors.line}
                  strokeWidth={1}
                />
              );
            })}
            {buckets.flatMap(({ key, values }, index) =>
              values.map((value, order) => {
                if (value === 0) return null;
                const x = slot * index + (slot - groupWidth) / 2 + order * (barWidth + 2);
                const height = Math.max(3, (value / max) * (HEIGHT - TOP));
                return (
                  <Path
                    key={`${key}-${order}`}
                    d={barPath(x, barWidth, height)}
                    fill={palette[order]}
                    opacity={selectedKey === null || key === selectedKey ? 1 : 0.4}
                  />
                );
              }),
            )}
          </Svg>
        )}
        <View style={[StyleSheet.absoluteFill, styles.hits]}>
          {buckets.map(({ key, title, values }) => (
            <Pressable
              key={key}
              style={styles.hit}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${series
                .map((name, index) => `${name} ${format(values[index]!)}`)
                .join(', ')}`}
              onPress={() => setSelectedKey(key === selectedKey ? null : key)}
            />
          ))}
        </View>
      </View>
      <View style={styles.labels}>
        {buckets.map(({ key, label }, index) => {
          const isShown = (buckets.length - 1 - index) % labelEvery === 0;
          return (
            <View key={key} style={styles.hit}>
              {isShown && (
                <Text variant="small" color="muted" numberOfLines={1} style={styles.label}>
                  {label}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 8 },
  legend: { gap: 2 },
  values: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { width: 10, height: 10, borderRadius: 3 },
  plot: { height: HEIGHT },
  hits: { flexDirection: 'row' },
  hit: { flex: 1, alignItems: 'center' },
  labels: { flexDirection: 'row', height: 18 },
  label: { width: 44, textAlign: 'center', fontSize: 11 },
});
