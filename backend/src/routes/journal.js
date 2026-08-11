import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const entries = await prisma.journalEntry.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка дневника' });
  }
});

router.post('/', async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(1).max(200),
      content: z.string().min(1).max(5000),
      tags: z.array(z.string()).optional().default([]),
      mood: z.string().optional().nullable(),
      rating: z.number().int().min(1).max(5).optional().nullable(),
      tradeId: z.string().optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Неверные данные' });

    const entry = await prisma.journalEntry.create({
      data: { userId: req.user.id, ...parsed.data },
    });

    // Discipline score bump
    await prisma.profile.update({
      where: { userId: req.user.id },
      data: { disciplineScore: { increment: 1 } },
    });

    res.status(201).json(entry);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка создания' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.journalEntry.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

export default router;
