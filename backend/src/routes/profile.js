import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        profile: true,
        certificates: true,
        achievements: { include: { achievement: true } },
      },
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка профиля' });
  }
});

router.patch('/', async (req, res) => {
  try {
    const { username, avatarUrl } = req.body;
    const data = {};
    if (username) data.username = username;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      include: { profile: true },
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления' });
  }
});

router.post('/reset-balance', async (req, res) => {
  try {
    const profile = await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        virtualBalance: 10000,
        initialBalance: 10000,
        totalPnL: 0,
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        maxDrawdown: 0,
      },
    });

    // Close all open positions/trades for clean start
    await prisma.position.updateMany({
      where: { userId: req.user.id, status: 'OPEN' },
      data: { status: 'CLOSED', closedAt: new Date() },
    });
    await prisma.trade.updateMany({
      where: { userId: req.user.id, status: 'OPEN' },
      data: { status: 'CANCELLED', closedAt: new Date() },
    });

    res.json({ profile, message: 'Виртуальный баланс сброшен до $10,000' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сброса' });
  }
});

export default router;

/** Public app settings (social links) — any authenticated user */
router.get('/public-settings', async (req, res) => {
  try {
    const rows = await prisma.appSetting.findMany({
      where: { key: { in: ['social', 'support_email', 'app_name'] } },
    });
    const map = {};
    for (const r of rows) map[r.key] = r.value;
    res.json({
      social: map.social || {},
      supportEmail: map.support_email || '',
      appName: map.app_name || 'TradeBULL',
    });
  } catch {
    res.json({ social: {}, supportEmail: '', appName: 'TradeBULL' });
  }
});
