import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { type, search } = req.query;
    const where = { isActive: true };
    if (type) where.type = type.toUpperCase();
    if (search) {
      where.OR = [
        { symbol: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }
    const instruments = await prisma.instrument.findMany({
      where,
      orderBy: { symbol: 'asc' },
    });
    res.json(instruments);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка загрузки инструментов' });
  }
});

router.get('/:symbol', async (req, res) => {
  try {
    const instrument = await prisma.instrument.findUnique({
      where: { symbol: req.params.symbol.toUpperCase() },
    });
    if (!instrument) return res.status(404).json({ error: 'Инструмент не найден' });
    res.json(instrument);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.get('/:symbol/history', async (req, res) => {
  try {
    const instrument = await prisma.instrument.findUnique({
      where: { symbol: req.params.symbol.toUpperCase() },
    });
    if (!instrument) return res.status(404).json({ error: 'Инструмент не найден' });

    const limit = Math.min(parseInt(req.query.limit) || 200, 500);
    const history = await prisma.priceHistory.findMany({
      where: { instrumentId: instrument.id },
      orderBy: { timestamp: 'asc' },
      take: limit,
    });

    // Add a bit of live simulation on top of last price
    const last = history[history.length - 1];
    if (last) {
      const change = (Math.random() - 0.5) * last.close * 0.002;
      history.push({
        id: 'live',
        instrumentId: instrument.id,
        timestamp: new Date(),
        open: last.close,
        high: Math.max(last.close, last.close + change),
        low: Math.min(last.close, last.close + change),
        close: +(last.close + change).toFixed(5),
        volume: Math.floor(Math.random() * 5000) + 100,
      });
    }

    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка истории' });
  }
});

router.get('/:symbol/quote', async (req, res) => {
  try {
    const instrument = await prisma.instrument.findUnique({
      where: { symbol: req.params.symbol.toUpperCase() },
    });
    if (!instrument) return res.status(404).json({ error: 'Не найден' });

    const last = await prisma.priceHistory.findFirst({
      where: { instrumentId: instrument.id },
      orderBy: { timestamp: 'desc' },
    });

    const base = last?.close || instrument.basePrice;
    const change = (Math.random() - 0.5) * base * 0.0015;
    const bid = +(base + change).toFixed(5);
    const ask = +(bid + instrument.spread).toFixed(5);

    res.json({
      symbol: instrument.symbol,
      bid,
      ask,
      spread: instrument.spread,
      change: +change.toFixed(5),
      changePercent: +((change / base) * 100).toFixed(3),
      timestamp: new Date(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка котировки' });
  }
});

export default router;
