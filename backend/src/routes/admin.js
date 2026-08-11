import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireAdmin, requireModerator } from '../middleware/auth.js';
import { hashPassword } from '../utils/auth.js';

const router = Router();

router.use(authenticate, requireModerator);

async function logAction(actorId, action, target, details) {
  await prisma.adminLog.create({
    data: { actorId, action, target, details },
  });
}

router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    const [
      usersCount,
      activeUsers,
      tradesCount,
      openPositions,
      coursesCount,
      lessonsCount,
      recentTrades,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true, isBlocked: false } }),
      prisma.trade.count(),
      prisma.position.count({ where: { status: 'OPEN' } }),
      prisma.course.count(),
      prisma.lesson.count(),
      prisma.trade.findMany({
        take: 10,
        orderBy: { openedAt: 'desc' },
        include: { user: { select: { username: true } }, instrument: true },
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, username: true, email: true, role: true, createdAt: true, isActive: true },
      }),
    ]);

    res.json({
      stats: {
        usersCount,
        activeUsers,
        tradesCount,
        openPositions,
        coursesCount,
        lessonsCount,
      },
      recentTrades,
      recentUsers,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка dashboard' });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const where = {};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: { profile: true },
        orderBy: { createdAt: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка пользователей' });
  }
});

router.patch('/users/:id', requireAdmin, async (req, res) => {
  try {
    const { role, isActive, isBlocked, virtualBalance } = req.body;
    const data = {};
    if (role) data.role = role;
    if (typeof isActive === 'boolean') data.isActive = isActive;
    if (typeof isBlocked === 'boolean') data.isBlocked = isBlocked;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      include: { profile: true },
    });

    if (typeof virtualBalance === 'number') {
      await prisma.profile.update({
        where: { userId: user.id },
        data: { virtualBalance },
      });
    }

    await logAction(req.user.id, 'UPDATE_USER', user.id, req.body);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления' });
  }
});

router.delete('/users/:id', requireAdmin, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Нельзя удалить себя' });
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    await logAction(req.user.id, 'DELETE_USER', req.params.id, {});
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

router.get('/courses', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: { lessons: true },
      orderBy: { order: 'asc' },
    });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.post('/courses', requireAdmin, async (req, res) => {
  try {
    const { title, slug, description, level, order, xpReward } = req.body;
    const course = await prisma.course.create({
      data: { title, slug, description, level, order: order || 0, xpReward: xpReward || 100 },
    });
    await logAction(req.user.id, 'CREATE_COURSE', course.id, { title });
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка создания курса' });
  }
});

router.patch('/courses/:id', requireAdmin, async (req, res) => {
  try {
    const course = await prisma.course.update({
      where: { id: req.params.id },
      data: req.body,
    });
    await logAction(req.user.id, 'UPDATE_COURSE', course.id, req.body);
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.post('/lessons', requireAdmin, async (req, res) => {
  try {
    const { courseId, title, slug, content, order, xpReward, durationMin } = req.body;
    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        slug,
        content: content || '',
        order: order || 0,
        xpReward: xpReward || 25,
        durationMin: durationMin || 10,
      },
    });
    await logAction(req.user.id, 'CREATE_LESSON', lesson.id, { title });
    res.status(201).json(lesson);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка создания урока' });
  }
});

router.patch('/lessons/:id', requireAdmin, async (req, res) => {
  try {
    const lesson = await prisma.lesson.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(lesson);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.get('/logs', requireAdmin, async (req, res) => {
  try {
    const logs = await prisma.adminLog.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { username: true } } },
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка логов' });
  }
});

router.get('/stats/platform', requireAdmin, async (req, res) => {
  try {
    const tradesByDay = await prisma.$queryRaw`
      SELECT DATE("openedAt") as day, COUNT(*)::int as count
      FROM "Trade"
      WHERE "openedAt" > NOW() - INTERVAL '30 days'
      GROUP BY DATE("openedAt")
      ORDER BY day
    `.catch(() => []);

    res.json({ tradesByDay });
  } catch (err) {
    res.json({ tradesByDay: [] });
  }
});


router.get('/settings', requireAdmin, async (req, res) => {
  try {
    const rows = await prisma.appSetting.findMany();
    const map = {};
    for (const r of rows) map[r.key] = r.value;
    res.json({
      social: map.social || {
        telegram: '',
        youtube: '',
        instagram: '',
        twitter: '',
        discord: '',
        website: '',
      },
      app: map.app_name || 'TradeBULL',
      defaultBalance: map.default_balance || 10000,
      supportEmail: map.support_email || '',
      maintenanceMode: map.maintenance_mode || false,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка настроек' });
  }
});

router.put('/settings', requireAdmin, async (req, res) => {
  try {
    const { social, supportEmail, defaultBalance, maintenanceMode } = req.body;
    if (social) {
      await prisma.appSetting.upsert({
        where: { key: 'social' },
        create: { key: 'social', value: social },
        update: { value: social },
      });
    }
    if (supportEmail !== undefined) {
      await prisma.appSetting.upsert({
        where: { key: 'support_email' },
        create: { key: 'support_email', value: supportEmail },
        update: { value: supportEmail },
      });
    }
    if (defaultBalance !== undefined) {
      await prisma.appSetting.upsert({
        where: { key: 'default_balance' },
        create: { key: 'default_balance', value: defaultBalance },
        update: { value: defaultBalance },
      });
    }
    if (maintenanceMode !== undefined) {
      await prisma.appSetting.upsert({
        where: { key: 'maintenance_mode' },
        create: { key: 'maintenance_mode', value: maintenanceMode },
        update: { value: maintenanceMode },
      });
    }
    await logAction(req.user.id, 'UPDATE_SETTINGS', null, req.body);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сохранения' });
  }
});


export default router;
