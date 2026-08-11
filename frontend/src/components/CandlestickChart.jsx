import { useRef, useEffect, useCallback, memo } from 'react';

function CandlestickChart({ data = [], height = 320, showVolume = true, livePrice }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const crossRef = useRef({ x: -1, y: -1, idx: -1 });
  const rafRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !data.length) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = wrap.clientWidth;
    const h = height;
    if (w < 10) return;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    const candles = [...data];
    // Append live tick as last candle close for movement
    if (livePrice != null && candles.length) {
      const last = { ...candles[candles.length - 1] };
      last.close = livePrice;
      last.high = Math.max(last.high, livePrice);
      last.low = Math.min(last.low, livePrice);
      candles[candles.length - 1] = last;
    }

    const padL = 4;
    const padR = 54;
    const padT = 8;
    const volH = showVolume ? Math.floor(h * 0.16) : 0;
    const padB = 18 + volH;
    const chartH = h - padT - padB;
    const chartW = w - padL - padR;

    let minP = Infinity, maxP = -Infinity, maxVol = 1;
    for (const c of candles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if (c.volume > maxVol) maxVol = c.volume;
    }
    const range = maxP - minP || 1;
    minP -= range * 0.06;
    maxP += range * 0.06;
    const priceRange = maxP - minP;

    const n = candles.length;
    const gap = 0.5;
    const candleW = Math.max(1.5, Math.min(10, chartW / n - gap));
    const step = chartW / n;
    const yOf = (p) => padT + chartH * (1 - (p - minP) / priceRange);
    const xOf = (i) => padL + i * step + step / 2;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      const price = maxP - (priceRange / 4) * i;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '10px ui-monospace, SF Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(price > 50 ? price.toFixed(2) : price.toFixed(5), w - padR + 4, y + 3);
    }

    // Candles
    for (let i = 0; i < n; i++) {
      const c = candles[i];
      const x = xOf(i);
      const bull = c.close >= c.open;
      const color = bull ? '#26a69a' : '#ef5350';
      const yO = yOf(c.open), yC = yOf(c.close), yH = yOf(c.high), yL = yOf(c.low);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();

      const bodyTop = Math.min(yO, yC);
      const bodyH = Math.max(1, Math.abs(yC - yO));
      ctx.fillStyle = color;
      ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);

      if (showVolume && c.volume) {
        const vh = (c.volume / maxVol) * (volH - 4);
        ctx.fillStyle = bull ? 'rgba(38,166,154,0.3)' : 'rgba(239,83,80,0.3)';
        ctx.fillRect(x - candleW / 2, h - 14 - vh, candleW, vh);
      }
    }

    // Live price line
    if (livePrice != null) {
      const y = yOf(livePrice);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(w - padR + 2, y - 8, padR - 4, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(livePrice > 50 ? livePrice.toFixed(2) : livePrice.toFixed(5), w - padR + 4, y + 3);
    }

    // Crosshair
    const { x: mx, y: my, idx } = crossRef.current;
    if (mx >= padL && mx <= w - padR && idx >= 0 && idx < n) {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, padT);
      ctx.lineTo(mx, padT + chartH);
      ctx.moveTo(padL, my);
      ctx.lineTo(w - padR, my);
      ctx.stroke();
      ctx.setLineDash([]);
      const c = candles[idx];
      const label = `O ${c.open}  H ${c.high}  L ${c.low}  C ${c.close}`;
      ctx.font = '10px ui-monospace, monospace';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(20,20,20,0.9)';
      ctx.fillRect(Math.min(mx, w - padR - tw), 2, tw, 16);
      ctx.fillStyle = '#ddd';
      ctx.fillText(label, Math.min(mx, w - padR - tw) + 6, 13);
    }
  }, [data, height, showVolume, livePrice]);

  useEffect(() => {
    draw();
    const onResize = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(draw);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [draw]);

  const onMove = (e) => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !data.length) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const padL = 4, padR = 54;
    const chartW = wrap.clientWidth - padL - padR;
    const idx = Math.floor((x - padL) / (chartW / data.length));
    crossRef.current = { x, y, idx };
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
  };

  const onLeave = () => {
    crossRef.current = { x: -1, y: -1, idx: -1 };
    rafRef.current = requestAnimationFrame(draw);
  };

  return (
    <div ref={wrapRef} className="w-full relative select-none" style={{ height }}>
      <canvas ref={canvasRef} onMouseMove={onMove} onMouseLeave={onLeave} onTouchMove={(e) => {
        if (e.touches[0]) onMove({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
      }} className="w-full touch-none" style={{ height }} />
    </div>
  );
}

export default memo(CandlestickChart);
