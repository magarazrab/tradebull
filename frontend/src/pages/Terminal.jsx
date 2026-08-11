import { useEffect, useState, useMemo, useCallback, memo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { instrumentsApi, tradingApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import TVChart from '../components/TVChart';
import CandlestickChart from '../components/CandlestickChart';
import { IconSearch, IconTrendUp, IconTrendDown } from '../components/Icons';

function Terminal() {
  const [searchParams] = useSearchParams();
  const { refreshMe, user, setUser } = useAuthStore();
  const [instruments, setInstruments] = useState([]);
  const [symbol, setSymbol] = useState(searchParams.get('symbol') || 'EURUSD');
  const [history, setHistory] = useState([]);
  const [quote, setQuote] = useState(null);
  const [positions, setPositions] = useState([]);
  const [side, setSide] = useState('BUY');
  const [volume, setVolume] = useState(0.1);
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState(null);
  const [showAssets, setShowAssets] = useState(false);
  const [tick, setTick] = useState(0);
  const chartReload = useRef(0);

  useEffect(() => {
    instrumentsApi.list().then((r) => setInstruments(r.data)).catch(() => {});
  }, []);

  const loadChart = useCallback(async () => {
    try {
      const { data } = await instrumentsApi.history(symbol, 100);
      setHistory(
        data.map((c) => ({
          time: new Date(c.timestamp).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume || 0,
        }))
      );
    } catch {}
  }, [symbol]);

  const loadPositions = useCallback(async () => {
    try {
      const { data } = await tradingApi.positions();
      setPositions(data);
      // Auto-close SL/TP
      for (const p of data) {
        if (p.shouldClose && p.tradeId) {
          try {
            await tradingApi.close(p.tradeId);
            await refreshMe();
          } catch {}
        }
      }
    } catch {}
  }, [refreshMe]);

  useEffect(() => {
    loadChart();
    loadPositions();
    let alive = true;

    const poll = async () => {
      if (!alive) return;
      try {
        const q = await instrumentsApi.quote(symbol);
        if (alive) {
          setQuote(q.data);
          setTick((t) => t + 1);
          // Append live movement to last candle locally
          setHistory((prev) => {
            if (!prev.length || !q.data?.bid) return prev;
            const next = [...prev];
            const last = { ...next[next.length - 1] };
            const price = q.data.bid;
            last.close = price;
            last.high = Math.max(last.high, price);
            last.low = Math.min(last.low, price);
            next[next.length - 1] = last;
            return next;
          });
        }
      } catch {}
      try {
        if (alive) await loadPositions();
      } catch {}
    };

    poll();
    const id = setInterval(poll, 2000);
    // Full chart reload every 30s
    const chartId = setInterval(() => {
      chartReload.current += 1;
      if (chartReload.current % 15 === 0) loadChart();
    }, 2000);

    return () => {
      alive = false;
      clearInterval(id);
      clearInterval(chartId);
    };
  }, [symbol, loadChart, loadPositions]);

  const placeOrder = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const { data } = await tradingApi.order({
        symbol,
        side,
        quantity: Number(volume),
        stopLoss: stopLoss ? Number(stopLoss) : null,
        takeProfit: takeProfit ? Number(takeProfit) : null,
      });
      setMessage({
        type: 'success',
        text: `${side} ${symbol} · объём ${volume} · вход ${data.trade?.entryPrice}`,
      });
      if (data.balance != null && user) {
        setUser({ ...user, profile: { ...user.profile, virtualBalance: data.balance } });
      } else await refreshMe();
      loadPositions();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Ошибка' });
    }
    setLoading(false);
  };

  const closePos = async (tradeId) => {
    try {
      const { data } = await tradingApi.close(tradeId);
      setMessage({
        type: data.pnl >= 0 ? 'success' : 'error',
        text: data.message || `P/L ${data.pnl}`,
      });
      if (data.balance != null && user) {
        setUser({ ...user, profile: { ...user.profile, virtualBalance: data.balance } });
      } else await refreshMe();
      loadPositions();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Ошибка' });
    }
  };

  const filtered = useMemo(() => {
    if (!search) return instruments;
    const s = search.toLowerCase();
    return instruments.filter(
      (i) => i.symbol.toLowerCase().includes(s) || i.name.toLowerCase().includes(s)
    );
  }, [instruments, search]);

  const current = useMemo(() => instruments.find((i) => i.symbol === symbol), [instruments, symbol]);
  const digits = current?.type === 'FOREX' ? 5 : 2;
  const livePrice = quote?.bid ?? history[history.length - 1]?.close;
  const balance = user?.profile?.virtualBalance || 0;

  const totalFloat = positions.reduce((s, p) => s + (p.unrealizedPnl || 0), 0);

  return (
    <div className="space-y-0 -mx-4 md:-mx-6 -mt-2 md:-mt-4 min-h-[calc(100vh-3rem)] flex flex-col bg-black">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06] bg-[#0a0a0a] sticky top-0 z-20">
        <Link to="/" className="text-[12px] text-[#636366] hover:text-white">← Выход</Link>
        <button
          onClick={() => setShowAssets(!showAssets)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.06]"
        >
          <span className="font-price font-semibold text-[15px] text-white">{symbol}</span>
          <span className="text-[10px] text-[#636366]">{current?.type}</span>
        </button>
        <div className="text-right">
          <div className="text-[11px] text-[#636366]">Баланс</div>
          <div className="font-price text-[13px] text-white font-semibold">
            ${balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Asset picker overlay */}
      {showAssets && (
        <div className="absolute inset-x-0 top-12 z-30 mx-auto max-w-[430px] bg-[#111] border border-white/[0.08] rounded-b-2xl max-h-72 overflow-y-auto shadow-2xl">
          <div className="p-2 sticky top-0 bg-[#111]">
            <div className="relative">
              <IconSearch size={14} className="absolute left-3 top-2.5 text-[#636366]" />
              <input
                className="input-dark pl-8 text-[13px] py-2"
                placeholder="Поиск инструмента"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          {filtered.map((inst) => (
            <button
              key={inst.id}
              onClick={() => {
                setSymbol(inst.symbol);
                setShowAssets(false);
              }}
              className={`w-full flex justify-between px-4 py-3 text-left border-b border-white/[0.04] ${
                symbol === inst.symbol ? 'bg-[#26a69a]/15' : ''
              }`}
            >
              <div>
                <div className="font-price text-[14px] text-white">{inst.symbol}</div>
                <div className="text-[11px] text-[#636366]">{inst.name}</div>
              </div>
              <div className="text-[11px] text-[#636366]">{inst.type}</div>
            </button>
          ))}
        </div>
      )}

      {/* Price header */}
      <div className="px-3 py-2 flex items-end justify-between border-b border-white/[0.04]">
        <div>
          <div className="flex items-baseline gap-2">
            <span
              className={`font-price text-[28px] font-bold tabular-nums transition-colors ${
                tick % 2 === 0 ? 'text-white' : 'text-[#e0e0e0]'
              }`}
            >
              {livePrice != null ? Number(livePrice).toFixed(digits) : '—'}
            </span>
            {quote && (
              <span
                className={`text-[13px] font-price flex items-center gap-0.5 ${
                  (quote.changePercent || 0) >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                }`}
              >
                {(quote.changePercent || 0) >= 0 ? <IconTrendUp size={12} /> : <IconTrendDown size={12} />}
                {(quote.changePercent || 0) >= 0 ? '+' : ''}
                {quote.changePercent}%
              </span>
            )}
          </div>
          {quote && (
            <div className="text-[11px] text-[#636366] font-price mt-0.5">
              Bid {quote.bid?.toFixed(digits)} · Ask {quote.ask?.toFixed(digits)} · Spr {quote.spread}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-[10px] text-[#636366]">Плавающий P/L</div>
          <div
            className={`font-price text-[16px] font-bold ${
              totalFloat >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
            }`}
          >
            {totalFloat >= 0 ? '+' : ''}
            {totalFloat.toFixed(2)}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`mx-3 mt-2 text-[12px] px-3 py-2 rounded-xl ${
            message.type === 'success' ? 'bg-[#26a69a]/15 text-[#26a69a]' : 'bg-[#ef5350]/15 text-[#ef5350]'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Chart */}
      <div className="flex-1 min-h-[280px] px-0">
        <TVChart
          data={history.map((c, i) => ({
            ...c,
            timestamp: Date.now() - (history.length - i) * 3600000,
          }))}
          height={300}
          livePrice={livePrice}
        />
      </div>

      {/* Open positions */}
      {positions.length > 0 && (
        <div className="px-3 py-2 border-t border-white/[0.06] space-y-1.5 max-h-36 overflow-y-auto">
          {positions.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                (p.unrealizedPnl || 0) >= 0
                  ? 'border-[#26a69a]/30 bg-[#26a69a]/10'
                  : 'border-[#ef5350]/30 bg-[#ef5350]/10'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      p.side === 'BUY' ? 'bg-[#26a69a] text-black' : 'bg-[#ef5350] text-white'
                    }`}
                  >
                    {p.side}
                  </span>
                  <span className="font-price text-[13px] text-white">{p.instrument?.symbol}</span>
                  <span className="text-[11px] text-[#636366]">vol {p.quantity}</span>
                </div>
                <div className="text-[10px] text-[#636366] font-price mt-0.5">
                  {p.entryPrice} → {p.currentPrice}
                  {p.stopLoss ? ` · SL ${p.stopLoss}` : ''}
                  {p.takeProfit ? ` · TP ${p.takeProfit}` : ''}
                </div>
              </div>
              <div className="text-right flex items-center gap-2">
                <div>
                  <div
                    className={`font-price text-[15px] font-bold ${
                      (p.unrealizedPnl || 0) >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                    }`}
                  >
                    {(p.unrealizedPnl || 0) >= 0 ? '+' : ''}
                    {p.unrealizedPnl?.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-[#636366]">{p.unrealizedPct}%</div>
                </div>
                <button
                  onClick={() => closePos(p.tradeId)}
                  className="text-[11px] px-2 py-1.5 rounded-lg bg-white/[0.08] text-white"
                >
                  Закрыть
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order ticket */}
      <div className="px-3 py-3 border-t border-white/[0.08] bg-[#0a0a0a] space-y-2.5 pb-safe">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSide('BUY')}
            className={`py-2.5 rounded-xl font-bold text-[14px] ${
              side === 'BUY' ? 'bg-[#26a69a] text-black' : 'bg-white/[0.06] text-[#a1a1a6]'
            }`}
          >
            BUY
          </button>
          <button
            onClick={() => setSide('SELL')}
            className={`py-2.5 rounded-xl font-bold text-[14px] ${
              side === 'SELL' ? 'bg-[#ef5350] text-white' : 'bg-white/[0.06] text-[#a1a1a6]'
            }`}
          >
            SELL
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-[#636366]">Объём</label>
            <input
              type="number"
              className="input-dark text-[14px] font-price py-2"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              min="0.01"
              step="0.01"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#636366]">Stop Loss</label>
            <input
              type="number"
              className="input-dark text-[13px] font-price py-2"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder="—"
              step="any"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#636366]">Take Profit</label>
            <input
              type="number"
              className="input-dark text-[13px] font-price py-2"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              placeholder="—"
              step="any"
            />
          </div>
        </div>

        <div className="flex gap-1">
          {[0.01, 0.1, 0.5, 1, 2].map((v) => (
            <button
              key={v}
              onClick={() => setVolume(v)}
              className={`flex-1 py-1 rounded-lg text-[11px] ${
                Number(volume) === v ? 'bg-white/[0.12] text-white' : 'bg-white/[0.04] text-[#636366]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <button
          onClick={placeOrder}
          disabled={loading}
          className={`w-full py-3.5 rounded-2xl font-bold text-[15px] ${
            side === 'BUY' ? 'bg-[#26a69a] text-black' : 'bg-[#ef5350] text-white'
          } disabled:opacity-40`}
        >
          {loading ? '...' : `${side} ${symbol}`}
        </button>
        <p className="text-[9px] text-center text-[#48484a]">
          Учебный CFD · Маржа 1% · P/L от движения цены · Не реальный брокер
        </p>
      </div>
    </div>
  );
}

export default memo(Terminal);
