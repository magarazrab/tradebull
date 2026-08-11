import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/** Live price with mild random walk so chart feels alive */
async function getLivePrice(instrument) {
  const last = await prisma.priceHistory.findFirst({
    where: { instrumentId: instrument.id },
    orderBy: { timestamp: 'desc' },
  });
  let base = last?.close || instrument.basePrice;
  // Persist a small tick so subsequent history moves
  const change = (Math.random() - 0.48) * base * 0.0008;
  const close = +(base + change).toFixed(5);
  const high = +Math.max(base, close).toFixed(5);
  const low = +Math.min(base, close).toFixed(5);
  try {
    await prisma.priceHistory.create({
      data: {
        instrumentId: instrument.id,
        timestamp: new Date(),
        open: base,
        high: +(high * (1 + Math.random() * 0.0003)).toFixed(5),
        low: +(low * (1 - Math.random() * 0.0003)).toFixed(5),
        close,
        volume: Math.floor(Math.random() * 800) + 50,
      },
    });
  } catch {
    // unique timestamp collision — ignore
  }
  return close;
}

function calcPnl(side, entry, exit, volume) {
  // volume = lots * contract size simplified: 1 unit = 1 of base currency exposure
  if (side === 'BUY') return (exit - entry) * volume;
  return (entry - exit) * volume;
}

const orderSchema = z.object({
  symbol: z.string().min(1),
  side: z.enum(['BUY', 'SELL']),
  quantity: z.number().positive().max(1000000),
  stopLoss: z.number().optional().nullable(),
  takeProfit: z.number().optional().nullable(),
  type: z.enum(['MARKET', 'LIMIT', 'STOP']).default('MARKET'),
});

router.post('/order', async (req, res) => {
  try {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Неверные параметры', details: parsed.error.flatten() });
    }
    const { symbol, side, quantity, stopLoss, takeProfit, type } = parsed.data;

    const instrument = await prisma.instrument.findUnique({
      where: { symbol: symbol.toUpperCase() },
    });
    if (!instrument?.isActive) return res.status(404).json({ error: 'Инструмент не найден' });

    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(400).json({ error: 'Профиль не найден' });

    const mid = await getLivePrice(instrument);
    const halfSpread = (instrument.spread || 0) / 2;
    const entryPrice = side === 'BUY' ? +(mid + halfSpread).toFixed(5) : +(mid - halfSpread).toFixed(5);
    const notional = entryPrice * quantity;
    const marginRequired = notional * 0.01; // 1% margin educational
    const commission = +(quantity * (instrument.commission || 0)).toFixed(2);

    if (marginRequired + commission > profile.virtualBalance) {
      return res.status(400).json({
        error: `Недостаточно маржи. Нужно ~$${marginRequired.toFixed(2)} (+комиссия)`,
      });
    }

    // Reserve margin + commission from balance
    await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        virtualBalance: { decrement: commission },
        totalTrades: { increment: 1 },
      },
    });

    const trade = await prisma.trade.create({
      data: {
        userId: req.user.id,
        instrumentId: instrument.id,
        side,
        type,
        status: 'OPEN',
        quantity,
        entryPrice,
        stopLoss: stopLoss || null,
        takeProfit: takeProfit || null,
        commission,
        notes: JSON.stringify({ mode: 'CFD', margin: marginRequired, mid }),
      },
      include: { instrument: true },
    });

    await prisma.position.create({
      data: {
        userId: req.user.id,
        instrumentId: instrument.id,
        side,
        quantity,
        entryPrice,
        currentPrice: entryPrice,
        stopLoss: stopLoss || null,
        takeProfit: takeProfit || null,
        status: 'OPEN',
      },
    });

    const updatedProfile = await prisma.profile.findUnique({ where: { userId: req.user.id } });

    res.status(201).json({
      trade,
      margin: marginRequired,
      commission,
      balance: updatedProfile?.virtualBalance,
      message: 'Ордер исполнен (учебный CFD)',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка ордера' });
  }
});

router.post('/close/:tradeId', async (req, res) => {
  try {
    const trade = await prisma.trade.findFirst({
      where: { id: req.params.tradeId, userId: req.user.id, status: 'OPEN' },
      include: { instrument: true },
    });
    if (!trade) return res.status(404).json({ error: 'Сделка не найдена' });

    const mid = await getLivePrice(trade.instrument);
    const halfSpread = (trade.instrument.spread || 0) / 2;
    const exitPrice =
      trade.side === 'BUY' ? +(mid - halfSpread).toFixed(5) : +(mid + halfSpread).toFixed(5);

    const pnl = calcPnl(trade.side, trade.entryPrice, exitPrice, trade.quantity) - (trade.commission || 0);
    const pnlPercent = (pnl / (trade.entryPrice * trade.quantity)) * 100;

    const updated = await prisma.trade.update({
      where: { id: trade.id },
      data: {
        status: 'CLOSED',
        exitPrice,
        pnl: +pnl.toFixed(2),
        pnlPercent: +pnlPercent.toFixed(3),
        closedAt: new Date(),
      },
      include: { instrument: true },
    });

    await prisma.position.updateMany({
      where: {
        userId: req.user.id,
        instrumentId: trade.instrumentId,
        status: 'OPEN',
        side: trade.side,
      },
      data: {
        status: 'CLOSED',
        currentPrice: exitPrice,
        unrealizedPnl: +pnl.toFixed(2),
        closedAt: new Date(),
      },
    });

    const isWin = pnl > 0;
    const profile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        virtualBalance: { increment: pnl },
        totalPnL: { increment: pnl },
        winningTrades: isWin ? { increment: 1 } : undefined,
        losingTrades: !isWin ? { increment: 1 } : undefined,
      },
    });

    res.json({
      trade: updated,
      pnl: +pnl.toFixed(2),
      exitPrice,
      balance: profile.virtualBalance,
      message: isWin ? `Прибыль +$${pnl.toFixed(2)}` : `Убыток $${pnl.toFixed(2)}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка закрытия' });
  }
});

router.get('/positions', async (req, res) => {
  try {
    const trades = await prisma.trade.findMany({
      where: { userId: req.user.id, status: 'OPEN' },
      include: { instrument: true },
      orderBy: { openedAt: 'desc' },
    });

    const enriched = await Promise.all(
      trades.map(async (t) => {
        const mid = await getLivePrice(t.instrument);
        const halfSpread = (t.instrument.spread || 0) / 2;
        const currentPrice =
          t.side === 'BUY' ? +(mid - halfSpread).toFixed(5) : +(mid + halfSpread).toFixed(5);
        const unrealizedPnl = +calcPnl(t.side, t.entryPrice, currentPrice, t.quantity).toFixed(2);
        const unrealizedPct = +((unrealizedPnl / (t.entryPrice * t.quantity)) * 100).toFixed(3);

        // Auto SL/TP
        let shouldClose = false;
        if (t.stopLoss != null) {
          if (t.side === 'BUY' && currentPrice <= t.stopLoss) shouldClose = true;
          if (t.side === 'SELL' && currentPrice >= t.stopLoss) shouldClose = true;
        }
        if (t.takeProfit != null) {
          if (t.side === 'BUY' && currentPrice >= t.takeProfit) shouldClose = true;
          if (t.side === 'SELL' && currentPrice <= t.takeProfit) shouldClose = true;
        }

        return {
          id: t.id,
          tradeId: t.id,
          instrument: t.instrument,
          side: t.side,
          quantity: t.quantity,
          entryPrice: t.entryPrice,
          currentPrice,
          stopLoss: t.stopLoss,
          takeProfit: t.takeProfit,
          unrealizedPnl,
          unrealizedPct,
          commission: t.commission,
          shouldClose,
          openedAt: t.openedAt,
          status: 'OPEN',
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка позиций' });
  }
});

router.get('/history', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const trades = await prisma.trade.findMany({
      where: { userId: req.user.id },
      include: { instrument: true },
      orderBy: { openedAt: 'desc' },
      take: limit,
    });
    res.json(trades);
  } catch {
    res.status(500).json({ error: 'Ошибка истории' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    const closed = await prisma.trade.findMany({
      where: { userId: req.user.id, status: 'CLOSED' },
    });
    const wins = closed.filter((t) => (t.pnl || 0) > 0);
    const losses = closed.filter((t) => (t.pnl || 0) <= 0);
    const totalWin = wins.reduce((s, t) => s + (t.pnl || 0), 0);
    const totalLoss = Math.abs(losses.reduce((s, t) => s + (t.pnl || 0), 0));
    const winRate = closed.length ? (wins.length / closed.length) * 100 : 0;
    const profitFactor = totalLoss > 0 ? totalWin / totalLoss : totalWin > 0 ? 999 : 0;

    res.json({
      balance: profile?.virtualBalance || 0,
      initialBalance: profile?.initialBalance || 10000,
      totalPnL: profile?.totalPnL || 0,
      totalTrades: closed.length,
      winningTrades: wins.length,
      losingTrades: losses.length,
      winRate: +winRate.toFixed(1),
      profitFactor: +profitFactor.toFixed(2),
      averageWin: wins.length ? +(totalWin / wins.length).toFixed(2) : 0,
      averageLoss: losses.length ? +(totalLoss / losses.length).toFixed(2) : 0,
      riskReward: losses.length && wins.length ? +((totalWin / wins.length) / (totalLoss / losses.length)).toFixed(2) : 0,
      maxDrawdown: profile?.maxDrawdown || 0,
      tradingSkillScore: profile?.tradingSkillScore || 0,
    });
  } catch {
    res.status(500).json({ error: 'Ошибка статистики' });
  }
});

router.get('/config', (req, res) => {
  res.json({
    mode: 'CFD',
    marginPercent: 1,
    minVolume: 0.01,
    maxVolume: 100,
  });
});

export default router;
