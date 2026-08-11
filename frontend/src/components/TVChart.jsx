import { useEffect, useRef, memo } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

function TVChart({ data = [], height = 320, livePrice }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const volumeRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#000000' },
        textColor: '#787b86',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.04)' },
        horzLines: { color: 'rgba(255,255,255,0.04)' },
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.08)' },
      timeScale: { borderColor: 'rgba(255,255,255,0.08)', timeVisible: true },
      width: containerRef.current.clientWidth,
    });
    const candle = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderUpColor: '#26a69a',
      borderDownColor: '#ef5350',
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });
    const volume = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });
    chartRef.current = chart;
    seriesRef.current = candle;
    volumeRef.current = volume;

    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [height]);

  useEffect(() => {
    if (!seriesRef.current || !data.length) return;
    const candles = data.map((c, i) => ({
      time: Math.floor(new Date(c.timestamp || Date.now() - (data.length - i) * 3600000).getTime() / 1000),
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    // unique times
    const seen = new Set();
    const unique = [];
    for (const c of candles) {
      let t = c.time;
      while (seen.has(t)) t += 1;
      seen.add(t);
      unique.push({ ...c, time: t });
    }
    seriesRef.current.setData(unique);
    if (volumeRef.current) {
      volumeRef.current.setData(
        unique.map((c, i) => ({
          time: c.time,
          value: data[i]?.volume || 0,
          color: c.close >= c.open ? 'rgba(38,166,154,0.4)' : 'rgba(239,83,80,0.4)',
        }))
      );
    }
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  useEffect(() => {
    if (!seriesRef.current || livePrice == null || !data.length) return;
    try {
      const last = data[data.length - 1];
      const t = Math.floor(Date.now() / 1000);
      seriesRef.current.update({
        time: t,
        open: last.close,
        high: Math.max(last.close, livePrice),
        low: Math.min(last.close, livePrice),
        close: livePrice,
      });
    } catch {}
  }, [livePrice, data]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}

export default memo(TVChart);
