import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const BUILTIN = [
  {
    id: 'first_5',
    title: 'Первые 5 сделок',
    description: 'Закройте 5 сделок в симуляторе. Цель — привыкнуть к процессу, не к прибыли.',
    goal: { type: 'closed_trades', count: 5 },
    rewardXp: 100,
  },
  {
    id: 'risk_disciple',
    title: 'Дисциплина риска',
    description: 'Добавьте Stop Loss в 3 сделках подряд.',
    goal: { type: 'with_sl', count: 3 },
    rewardXp: 150,
  },
  {
    id: 'journal_3',
    title: 'Дневник трейдера',
    description: 'Создайте 3 записи в торговом дневнике.',
    goal: { type: 'journal', count: 3 },
    rewardXp: 120,
  },
  {
    id: 'lesson_streak',
    title: 'Ученик',
    description: 'Завершите 3 урока.',
    goal: { type: 'lessons', count: 3 },
    rewardXp: 100,
  },
  {
    id: 'rr_practice',
    title: 'Risk/Reward',
    description: 'Закройте сделку с прибылью после установки TP.',
    goal: { type: 'with_tp_win', count: 1 },
    rewardXp: 150,
  },
];

router.get('/', async (req, res) => {
  try {
    const closed = await prisma.trade.count({
      where: { userId: req.user.id, status: 'CLOSED' },
    });
    const withSl = await prisma.trade.count({
      where: { userId: req.user.id, stopLoss: { not: null } },
    });
    const withTpWin = await prisma.trade.count({
      where: { userId: req.user.id, status: 'CLOSED', takeProfit: { not: null }, pnl: { gt: 0 } },
    });
    const journal = await prisma.journalEntry.count({ where: { userId: req.user.id } }).catch(() => 0);
    const lessons = await prisma.userProgress.count({
      where: { userId: req.user.id, completed: true },
    });

    const stats = { closed, withSl, withTpWin, journal, lessons };

    const list = BUILTIN.map((c) => {
      let current = 0;
      if (c.goal.type === 'closed_trades') current = closed;
      if (c.goal.type === 'with_sl') current = withSl;
      if (c.goal.type === 'journal') current = journal;
      if (c.goal.type === 'lessons') current = lessons;
      if (c.goal.type === 'with_tp_win') current = withTpWin;
      const done = current >= c.goal.count;
      return {
        ...c,
        current: Math.min(current, c.goal.count),
        target: c.goal.count,
        completed: done,
        progressPct: Math.min(100, Math.round((current / c.goal.count) * 100)),
      };
    });

    res.json({ challenges: list, stats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка челленджей' });
  }
});

export default router;
