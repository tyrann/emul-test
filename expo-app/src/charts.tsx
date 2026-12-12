import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { C } from './theme';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

type BarProps = {
  labels: string[];
  values: number[];
  showValues: boolean;
  showAvg: boolean;
  onSelect?: (i: number | null) => void;
  selected: number | null;
};

export function BarChart({ labels, values, showValues, showAvg, selected, onSelect }: BarProps) {
  const [w, setW] = useState(0);
  const H = 190;
  const top = 18;
  const pb = 22;
  const n = values.length;
  const max = Math.max(1, ...values) * 1.08;
  const gap = n > 8 ? 4 : 8;
  const bw = w > 0 ? (w - gap * (n - 1)) / n : 0;
  const peak = values.indexOf(Math.max(...values));
  const avg = values.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const y = (v: number) => H - pb - ((H - pb - top) * v) / max;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 && (
        <Svg width={w} height={H}>
          {values.map((v, i) => {
            const x = i * (bw + gap);
            const dim = selected !== null && selected !== i;
            return (
              <Rect
                key={i}
                x={x}
                y={y(v)}
                width={bw}
                height={H - pb - y(v)}
                fill={i === peak ? C.red : C.sky}
                opacity={dim ? 0.35 : 1}
                onPress={() => onSelect?.(selected === i ? null : i)}
              />
            );
          })}
          <Line x1={0} x2={w} y1={H - pb} y2={H - pb} stroke={C.ink} strokeWidth={2} />
          {labels.map((l, i) => (
            <SvgText key={i} x={i * (bw + gap) + bw / 2} y={H - 5} fontSize={11} fill={C.mute} textAnchor="middle">
              {l}
            </SvgText>
          ))}
          {showValues &&
            values.map((v, i) => (
              <SvgText key={'v' + i} x={i * (bw + gap) + bw / 2} y={y(v) - 4} fontSize={9} fill={C.ink} textAnchor="middle">
                {v >= 10000 ? Math.round(v / 1000) + 'k' : fmt(v)}
              </SvgText>
            ))}
          {showAvg && (
            <>
              <Line x1={0} x2={w} y1={y(avg)} y2={y(avg)} stroke={C.ink} strokeWidth={1} strokeDasharray="3 4" />
              <SvgText x={w} y={10} fontSize={11} fill={C.ink} textAnchor="end">
                {'avg. ' + fmt(avg)}
              </SvgText>
            </>
          )}
        </Svg>
      )}
    </View>
  );
}

export function TrendLine({ values }: { values: number[] }) {
  const [w, setW] = useState(0);
  const H = 110;
  const sm = values.map((_, i) => {
    const s = values.slice(Math.max(0, i - 2), i + 1);
    return s.reduce((a, b) => a + b, 0) / s.length;
  });
  const min = Math.min(...sm) * 0.95;
  const max = Math.max(...sm) * 1.05 || 1;
  const pts = sm.map((v, i) => [(i * w) / Math.max(1, sm.length - 1), H - 10 - ((H - 20) * (v - min)) / (max - min || 1)]);
  const d = 'M' + pts.map((p) => p.join(',')).join('L');
  const last = pts[pts.length - 1] ?? [0, 0];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 && pts.length > 1 && (
        <Svg width={w} height={H}>
          <Path d={`${d}L${w},${H}L0,${H}Z`} fill={C.sage} opacity={0.35} />
          <Path d={d} fill="none" stroke={C.ink} strokeWidth={2.5} />
          <Circle cx={last[0]} cy={last[1]} r={6} fill={C.red} />
        </Svg>
      )}
    </View>
  );
}

export function Kpi({ title, value, delta, unit }: { title: string; value: string; delta: number; unit: string }) {
  const up = delta >= 0;
  return (
    <View style={{ flex: 1, paddingVertical: 16 }}>
      <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1.3, color: C.mute }}>{title.toUpperCase()}</Text>
      <Text style={{ fontSize: 40, fontWeight: '700', letterSpacing: -1.2, color: C.ink, marginTop: 2 }}>{value}</Text>
      <Text style={{ fontSize: 13, fontWeight: '700', color: up ? C.up : C.down }}>
        {(up ? '↑ ' : '↓ ') + Math.abs(delta).toFixed(1) + unit}
      </Text>
    </View>
  );
}
