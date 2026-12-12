import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart, Kpi, TrendLine } from './src/charts';
import { addVisits, deleteDay, DayRow, getSetting, isoDay, migrate, Period, recentDays, seed, series, Series, setSetting } from './src/db';
import { C, label } from './src/theme';

type Tab = 'overview' | 'log' | 'settings';
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="statistics.db" onInit={migrate}>
        <Main />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

function Main() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('overview');
  const [version, setVersion] = useState(0); // bump to reload data after a write
  const [showValues, setShowValues] = useState(false);
  const [showAvg, setShowAvg] = useState(true);

  useEffect(() => {
    (async () => {
      setShowValues((await getSetting(db, 'showValues', '0')) === '1');
      setShowAvg((await getSetting(db, 'showAvg', '1')) === '1');
    })();
  }, [db]);

  const toggle = async (key: 'showValues' | 'showAvg', v: boolean) => {
    (key === 'showValues' ? setShowValues : setShowAvg)(v);
    await setSetting(db, key, v ? '1' : '0');
  };
  const changed = () => setVersion((v) => v + 1);

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style={tab === 'overview' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'overview' && <Overview showValues={showValues} showAvg={showAvg} version={version} topInset={insets.top} />}
        {tab === 'log' && <Log onChange={changed} version={version} topInset={insets.top} />}
        {tab === 'settings' && (
          <Settings showValues={showValues} showAvg={showAvg} onToggle={toggle} onReset={changed} topInset={insets.top} />
        )}
      </View>
      <View style={[s.nav, { paddingBottom: insets.bottom }]}>
        {(['overview', 'log', 'settings'] as Tab[]).map((t) => (
          <Pressable key={t} style={[s.navBtn, tab === t && s.navOn]} onPress={() => setTab(t)}>
            <Text style={[s.navTxt, tab === t && { color: C.paper }]}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ---------------- Overview ----------------
function Overview({ showValues, showAvg, version, topInset }: { showValues: boolean; showAvg: boolean; version: number; topInset: number }) {
  const db = useSQLiteContext();
  const [period, setPeriod] = useState<Period>('month');
  const [data, setData] = useState<Series | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    series(db, period).then(setData);
    setSelected(null);
  }, [db, period, version]);

  const v = data?.values ?? [];
  const total = v.reduce((a, b) => a + b, 0);
  const half = Math.floor(v.length / 2);
  const avgOf = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const delta = v.length ? (avgOf(v.slice(half)) / Math.max(1, avgOf(v.slice(0, half))) - 1) * 100 : 0;
  const conv = { week: [3.8, -0.3], month: [4.2, 0.6], year: [3.9, 0.2] }[period];

  return (
    <ScrollView>
      <View style={[s.poster, { paddingTop: topInset }]}>
        <View style={s.c1} />
        <View style={s.c2} />
        <View style={s.c3} />
        <Text style={[s.meta, { top: topInset + 16 }]}>REPORT · {new Date().getFullYear()}</Text>
        <Text style={s.title}>{'Stat-\nistics'}</Text>
      </View>
      <View style={s.wrap}>
        <View style={s.seg}>
          {(['week', 'month', 'year'] as Period[]).map((p) => (
            <Pressable key={p} style={[s.segBtn, period === p && s.segOn]} onPress={() => setPeriod(p)}>
              <Text style={[s.segTxt, period === p && { color: C.ink }]}>{p.toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>
        <View style={s.kpis}>
          <Kpi title="Visits" value={total >= 100000 ? Math.round(total / 1000) + 'k' : fmt(total)} delta={delta} unit="%" />
          <View style={{ width: 1, backgroundColor: C.rule, marginRight: 16 }} />
          <Kpi title="Conversion" value={conv[0].toFixed(1) + '%'} delta={conv[1]} unit=" pt" />
        </View>
        <View style={s.section}>
          <View style={s.h2}>
            <Text style={s.h2Txt}>VISITS</Text>
            <Text style={s.h2Cap}>{data?.caption}</Text>
          </View>
          {data && (
            <BarChart labels={data.labels} values={data.values} showValues={showValues} showAvg={showAvg} selected={selected} onSelect={setSelected} />
          )}
          <Text style={s.tip}>{selected !== null && data ? `${data.labels[selected]} — ${fmt(data.values[selected])} visits` : 'Tap a bar'}</Text>
        </View>
        <View style={[s.section, { borderBottomWidth: 0 }]}>
          <View style={s.h2}>
            <Text style={s.h2Txt}>TREND</Text>
            <Text style={s.h2Cap}>rolling average</Text>
          </View>
          <TrendLine values={v} />
        </View>
      </View>
    </ScrollView>
  );
}

// ---------------- Log: writes to SQLite ----------------
function Log({ onChange, version, topInset }: { onChange: () => void; version: number; topInset: number }) {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<DayRow[]>([]);
  const [amount, setAmount] = useState('');
  const today = isoDay(new Date());

  const load = useCallback(() => recentDays(db, 14).then(setRows), [db]);
  useEffect(() => {
    load();
  }, [load, version]);

  const add = async (n: number) => {
    if (!Number.isFinite(n) || n === 0) return;
    await addVisits(db, today, n);
    setAmount('');
    await load();
    onChange();
  };
  const remove = (day: string) =>
    Alert.alert('Delete entry', `Delete visits for ${day}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteDay(db, day); await load(); onChange(); } },
    ]);

  const todayCount = rows.find((r) => r.day === today)?.count ?? 0;

  return (
    <ScrollView contentContainerStyle={[s.wrap, { paddingTop: topInset + 20 }]} keyboardShouldPersistTaps="handled">
      <Text style={s.pageTitle}>Log</Text>
      <Text style={label}>Today · {today}</Text>
      <Text style={s.big}>{fmt(todayCount)}</Text>
      <View style={s.row}>
        {[1, 10, 100].map((n) => (
          <Pressable key={n} style={s.chip} onPress={() => add(n)}>
            <Text style={s.chipTxt}>+{n}</Text>
          </Pressable>
        ))}
        <Pressable style={[s.chip, { backgroundColor: C.paper, borderWidth: 2, borderColor: C.ink }]} onPress={() => add(-10)}>
          <Text style={[s.chipTxt, { color: C.ink }]}>−10</Text>
        </Pressable>
      </View>
      <View style={[s.row, { marginTop: 10 }]}>
        <TextInput
          style={s.input}
          value={amount}
          onChangeText={setAmount}
          keyboardType="number-pad"
          placeholder="Custom amount"
          placeholderTextColor={C.mute}
          onSubmitEditing={() => add(parseInt(amount, 10))}
        />
        <Pressable style={[s.chip, { backgroundColor: C.ink }]} onPress={() => add(parseInt(amount, 10))}>
          <Text style={s.chipTxt}>Add</Text>
        </Pressable>
      </View>

      <View style={[s.h2, { marginTop: 28 }]}>
        <Text style={s.h2Txt}>LAST 14 DAYS</Text>
        <Text style={s.h2Cap}>stored in SQLite</Text>
      </View>
      {rows.map((r) => (
        <Pressable key={r.day} onLongPress={() => remove(r.day)} style={s.listRow}>
          <Text style={s.listDay}>{r.day}</Text>
          <Text style={s.listVal}>{fmt(r.count)}</Text>
        </Pressable>
      ))}
      <Text style={[s.h2Cap, { marginTop: 10 }]}>Long-press a day to delete it.</Text>
    </ScrollView>
  );
}

// ---------------- Settings ----------------
function Settings(props: {
  showValues: boolean;
  showAvg: boolean;
  onToggle: (k: 'showValues' | 'showAvg', v: boolean) => void;
  onReset: () => void;
  topInset: number;
}) {
  const db = useSQLiteContext();
  const reset = () =>
    Alert.alert('Reset data', 'Replace all visits with fresh demo data?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: async () => { await seed(db); props.onReset(); } },
    ]);
  return (
    <ScrollView contentContainerStyle={[s.wrap, { paddingTop: props.topInset + 20 }]}>
      <Text style={s.pageTitle}>Settings</Text>
      <View style={s.listRow}>
        <Text style={s.listDay}>Show values on bars</Text>
        <Switch value={props.showValues} onValueChange={(v) => props.onToggle('showValues', v)} trackColor={{ true: C.sage, false: C.rule }} thumbColor="#fff" />
      </View>
      <View style={s.listRow}>
        <Text style={s.listDay}>Show average</Text>
        <Switch value={props.showAvg} onValueChange={(v) => props.onToggle('showAvg', v)} trackColor={{ true: C.sage, false: C.rule }} thumbColor="#fff" />
      </View>
      <Pressable style={[s.chip, { backgroundColor: C.red, marginTop: 24, alignSelf: 'flex-start' }]} onPress={reset}>
        <Text style={s.chipTxt}>Reset demo data</Text>
      </Pressable>
      <Text style={[s.h2Cap, { marginTop: 16 }]}>Settings and visits are saved on this phone in a local SQLite database.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingBottom: 24 },
  poster: { height: 230, backgroundColor: C.red, overflow: 'hidden' },
  c1: { position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: C.sand, right: -60, top: -60 },
  c2: { position: 'absolute', width: 120, height: 130, backgroundColor: C.sky, right: 70, bottom: -10 },
  c3: { position: 'absolute', width: 8, top: 0, bottom: 0, left: '56%', backgroundColor: C.paper },
  meta: { position: 'absolute', left: 20, fontSize: 11, fontWeight: '700', letterSpacing: 1.6, color: C.paper },
  title: { position: 'absolute', left: 20, bottom: 14, fontSize: 54, lineHeight: 50, fontWeight: '800', letterSpacing: -2.5, color: C.paper },
  seg: { flexDirection: 'row', borderBottomWidth: 2, borderColor: C.ink, marginTop: 20 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  segOn: { borderBottomWidth: 4, borderColor: C.ink, marginBottom: -2 },
  segTxt: { fontSize: 13, fontWeight: '700', letterSpacing: 0.8, color: C.mute },
  kpis: { flexDirection: 'row', borderBottomWidth: 1, borderColor: C.rule },
  section: { paddingVertical: 22, borderBottomWidth: 1, borderColor: C.rule },
  h2: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 },
  h2Txt: { fontSize: 13, fontWeight: '700', letterSpacing: 1.3, color: C.ink },
  h2Cap: { fontSize: 13, color: C.mute },
  tip: { fontSize: 13, fontWeight: '700', marginTop: 8, color: C.ink },
  nav: { flexDirection: 'row', backgroundColor: C.ink },
  navBtn: { flex: 1, height: 62, alignItems: 'center', justifyContent: 'center' },
  navOn: { borderTopWidth: 4, borderColor: C.red },
  navTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 1.3, color: '#9c978d' },
  pageTitle: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: C.ink, marginBottom: 18 },
  big: { fontSize: 64, fontWeight: '800', letterSpacing: -2.5, color: C.ink, marginVertical: 6 },
  row: { flexDirection: 'row', gap: 8 },
  chip: { backgroundColor: C.red, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center' },
  chipTxt: { color: C.paper, fontWeight: '700', fontSize: 15 },
  input: { flex: 1, minWidth: 0, borderWidth: 2, borderColor: C.ink, paddingHorizontal: 12, fontSize: 16, color: C.ink },
  listRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderColor: C.rule },
  listDay: { fontSize: 16, color: C.ink },
  listVal: { fontSize: 16, fontWeight: '700', color: C.ink, fontVariant: ['tabular-nums'] },
});
