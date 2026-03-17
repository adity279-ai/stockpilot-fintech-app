
import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, StatusBar } from 'react-native';
import Svg, { Rect, Line, Polyline } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { getQuotes, getCandles } from './src/services/marketData';
import { computeSignal, computePortfolioAnalytics } from './src/utils/signals';

const DEFAULT_PORTFOLIO = [
  { symbol: 'TCS', qty: 5, avg: 4000 },
  { symbol: 'INFY', qty: 4, avg: 1750 },
  { symbol: 'RELIANCE', qty: 2, avg: 2840 },
];

export default function App() {
  const [tab, setTab] = useState('home');
  const [search, setSearch] = useState('');
  const [stocks, setStocks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [candles, setCandles] = useState([]);
  const [portfolio] = useState(DEFAULT_PORTFOLIO);
  const [status, setStatus] = useState('Loading...');
  const [timeframe, setTimeframe] = useState('day');

  useEffect(() => {
    loadQuotes();
  }, []);

  useEffect(() => {
    if (selected?.symbol) loadCandles(selected.symbol, timeframe);
  }, [selected?.symbol, timeframe]);

  async function loadQuotes() {
    const result = await getQuotes(['TCS', 'INFY', 'RELIANCE', 'HDFCBANK']);
    setStocks(result);
    setSelected(result[0] || null);
    setStatus(result.length ? 'Ready' : 'No data');
  }

  async function loadCandles(symbol, tf) {
    const result = await getCandles(symbol, tf);
    setCandles(result);
  }

  const filtered = useMemo(
    () => stocks.filter(s => s.symbol.toLowerCase().includes(search.toLowerCase())),
    [stocks, search]
  );

  const signal = useMemo(() => computeSignal(candles), [candles]);

  const enrichedPortfolio = useMemo(() => {
    return portfolio.map((p) => {
      const live = stocks.find(s => s.symbol === p.symbol)?.price ?? p.avg;
      return { ...p, live, value: live * p.qty, pnl: (live - p.avg) * p.qty };
    });
  }, [portfolio, stocks]);

  const analytics = useMemo(() => computePortfolioAnalytics(enrichedPortfolio), [enrichedPortfolio]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.title}>StockPilot Next</Text>
        <Text style={styles.sub}>Live API + AI Signal Engine + Analytics</Text>
        <Text style={styles.status}>{status}</Text>
      </View>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {tab === 'home' && (
          <>
            <View style={styles.row}>
              <MiniCard label="Signal" value={signal.action} />
              <MiniCard label="Confidence" value={`${signal.confidence}%`} />
              <MiniCard label="Trend" value={signal.trend} />
            </View>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search symbol"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />

            {selected && (
              <View style={styles.hero}>
                <View style={styles.heroTop}>
                  <View>
                    <Text style={styles.heroLabel}>Selected</Text>
                    <Text style={styles.heroSymbol}>{selected.symbol}</Text>
                    <Text style={styles.heroPrice}>₹{selected.price.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: signal.action === 'BUY' ? '#052e16' : signal.action === 'SELL' ? '#450a0a' : '#3f2d00' }]}>
                    <Text style={styles.badgeText}>{signal.action}</Text>
                  </View>
                </View>

                <View style={styles.tfRow}>
                  {['day','week','month'].map(tf => (
                    <TouchableOpacity key={tf} style={[styles.tfBtn, timeframe === tf && styles.tfBtnActive]} onPress={() => setTimeframe(tf)}>
                      <Text style={[styles.tfText, timeframe === tf && styles.tfTextActive]}>{tf}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <CandlesChart data={candles} />
                <Text style={styles.reason}>{signal.reason}</Text>
              </View>
            )}

            <Text style={styles.section}>Market Movers</Text>
            {filtered.map((s) => (
              <TouchableOpacity key={s.symbol} style={styles.card} onPress={() => setSelected(s)}>
                <View>
                  <Text style={styles.cardTitle}>{s.symbol}</Text>
                  <Text style={styles.cardSub}>{s.sector} • Vol {s.volume}M</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardTitle}>₹{s.price.toLocaleString('en-IN')}</Text>
                  <Text style={[styles.cardSub, { color: s.change >= 0 ? '#22c55e' : '#ef4444' }]}>
                    {s.change >= 0 ? '+' : ''}{s.change}%
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {tab === 'portfolio' && (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>Portfolio Value</Text>
              <Text style={styles.heroSymbol}>₹{analytics.totalValue.toLocaleString('en-IN')}</Text>
              <Text style={[styles.reason, { color: analytics.totalPnl >= 0 ? '#86efac' : '#fca5a5' }]}>
                {analytics.totalPnl >= 0 ? '+' : ''}₹{analytics.totalPnl.toLocaleString('en-IN')} total P&L
              </Text>
            </View>

            <View style={styles.row}>
              <MiniCard label="Win Rate" value={`${analytics.winRate}%`} />
              <MiniCard label="Best" value={analytics.bestSymbol} />
              <MiniCard label="Risk" value={analytics.risk} />
            </View>

            {enrichedPortfolio.map((p, i) => (
              <View key={i} style={styles.card}>
                <View>
                  <Text style={styles.cardTitle}>{p.symbol}</Text>
                  <Text style={styles.cardSub}>{p.qty} shares • Avg ₹{p.avg}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardTitle}>₹{p.value.toLocaleString('en-IN')}</Text>
                  <Text style={[styles.cardSub, { color: p.pnl >= 0 ? '#22c55e' : '#ef4444' }]}>
                    {p.pnl >= 0 ? '+' : ''}₹{p.pnl.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.tabbar}>
        <TabButton label="Home" icon="home" active={tab === 'home'} onPress={() => setTab('home')} />
        <TabButton label="Portfolio" icon="pie-chart" active={tab === 'portfolio'} onPress={() => setTab('portfolio')} />
      </View>
    </SafeAreaView>
  );
}

function TabButton({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity style={styles.tab} onPress={onPress}>
      <Ionicons name={icon} size={18} color={active ? '#60a5fa' : '#64748b'} />
      <Text style={[styles.tabText, { color: active ? '#60a5fa' : '#64748b' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function MiniCard({ label, value }) {
  return (
    <View style={styles.miniCard}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={styles.miniValue}>{value}</Text>
    </View>
  );
}

function CandlesChart({ data }) {
  if (!data?.length) return <Text style={styles.reason}>No candle data</Text>;
  const width = 320;
  const height = 180;
  const all = data.flatMap(d => [d.o, d.h, d.l, d.c]);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const range = max - min || 1;
  const mapY = (v) => height - ((v - min) / range) * (height - 20) - 10;
  const candleW = 24;
  const gap = 40;

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
        <Line key={i} x1="0" y1={height * t} x2={width} y2={height * t} stroke="#1e293b" strokeWidth="1" />
      ))}
      {data.map((c, i) => {
        const x = 18 + i * gap;
        const bullish = c.c >= c.o;
        const top = mapY(Math.max(c.o, c.c));
        const bottom = mapY(Math.min(c.o, c.c));
        return (
          <React.Fragment key={i}>
            <Line x1={x + candleW / 2} y1={mapY(c.h)} x2={x + candleW / 2} y2={mapY(c.l)} stroke={bullish ? '#22c55e' : '#ef4444'} strokeWidth="2" />
            <Rect x={x} y={top} width={candleW} height={Math.max(bottom - top, 4)} rx="4" fill={bullish ? '#22c55e' : '#ef4444'} />
          </React.Fragment>
        );
      })}
      <Polyline points={data.map((c, i) => `${30 + i * gap},${mapY(c.c)}`).join(' ')} fill="none" stroke="#60a5fa" strokeWidth="2" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#020617' },
  header: { padding: 20, paddingTop: 28, borderBottomWidth: 1, borderBottomColor: '#0f172a' },
  title: { color: 'white', fontSize: 30, fontWeight: '800' },
  sub: { color: '#94a3b8', marginTop: 6 },
  status: { color: '#60a5fa', marginTop: 6, fontWeight: '700' },
  body: { flex: 1, padding: 16 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  miniCard: { flex: 1, backgroundColor: '#0b1224', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#1e293b' },
  miniLabel: { color: '#94a3b8', fontSize: 11 },
  miniValue: { color: '#f8fafc', fontSize: 14, fontWeight: '700', marginTop: 6 },
  input: { backgroundColor: '#020617', borderColor: '#1e3a8a', borderWidth: 1, color: '#f8fafc', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14, marginBottom: 14 },
  hero: { backgroundColor: '#0b1224', borderRadius: 24, padding: 18, borderWidth: 1, borderColor: '#1d4ed8', marginBottom: 16 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { color: '#93c5fd', fontSize: 13 },
  heroSymbol: { color: 'white', fontSize: 28, fontWeight: '800', marginTop: 8 },
  heroPrice: { color: '#dbeafe', marginTop: 6, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeText: { color: 'white', fontSize: 11, fontWeight: '800' },
  tfRow: { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 8 },
  tfBtn: { backgroundColor: '#111827', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  tfBtnActive: { backgroundColor: '#1d4ed8' },
  tfText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  tfTextActive: { color: 'white' },
  reason: { color: '#94a3b8', marginTop: 10, lineHeight: 18 },
  section: { color: '#f8fafc', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  card: { backgroundColor: '#0f172a', borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#1e293b', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700' },
  cardSub: { color: '#94a3b8', marginTop: 4, fontSize: 13 },
  tabbar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#0f172a', margin: 12, borderRadius: 26, paddingVertical: 12, borderWidth: 1, borderColor: '#1e293b' },
  tab: { alignItems: 'center' },
  tabText: { marginTop: 4, fontSize: 11, fontWeight: '700' },
});
