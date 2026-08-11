import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { chatWithAI } from '../services/ai.js';

const router = Router();

router.get('/courses', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
      include: {
        lessons: {
          where: { isPublished: true },
          orderBy: { order: 'asc' },
          select: { id: true, title: true, slug: true, order: true, xpReward: true, durationMin: true },
        },
      },
      orderBy: { order: 'asc' },
    });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка курсов' });
  }
});

router.get('/courses/:slug', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { slug: req.params.slug },
      include: {
        lessons: {
          where: { isPublished: true },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!course) return res.status(404).json({ error: 'Курс не найден' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.get('/lessons/:id', authenticate, async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: req.params.id },
      include: {
        course: true,
        quizzes: {
          include: { questions: { orderBy: { order: 'asc' } } },
        },
      },
    });
    if (!lesson) return res.status(404).json({ error: 'Урок не найден' });

    const progress = await prisma.userProgress.findUnique({
      where: {
        userId_lessonId: { userId: req.user.id, lessonId: lesson.id },
      },
    });

    res.json({ ...lesson, progress });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка урока' });
  }
});

router.post('/lessons/:id/complete', authenticate, async (req, res) => {
  try {
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id } });
    if (!lesson) return res.status(404).json({ error: 'Урок не найден' });

    const progress = await prisma.userProgress.upsert({
      where: {
        userId_lessonId: { userId: req.user.id, lessonId: lesson.id },
      },
      create: {
        userId: req.user.id,
        lessonId: lesson.id,
        completed: true,
        completedAt: new Date(),
        score: 100,
      },
      update: {
        completed: true,
        completedAt: new Date(),
      },
    });

    // Award XP
    await prisma.profile.update({
      where: { userId: req.user.id },
      data: {
        xp: { increment: lesson.xpReward },
        knowledgeScore: { increment: 2 },
      },
    });

    // Level up logic
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    const newLevel = Math.min(5, Math.floor(profile.xp / 500) + 1);
    if (newLevel > profile.level) {
      await prisma.profile.update({
        where: { userId: req.user.id },
        data: { level: newLevel },
      });
    }

    res.json({ progress, xpGained: lesson.xpReward });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка завершения урока' });
  }
});

router.post('/quiz/:quizId/submit', authenticate, async (req, res) => {
  try {
    const { answers } = req.body; // { questionId: selectedIndex }
    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.quizId },
      include: { questions: true, lesson: true },
    });
    if (!quiz) return res.status(404).json({ error: 'Тест не найден' });

    let correct = 0;
    for (const q of quiz.questions) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    const score = Math.round((correct / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: req.user.id,
        quizId: quiz.id,
        score,
        answers,
        passed,
      },
    });

    if (passed) {
      await prisma.userProgress.upsert({
        where: {
          userId_lessonId: { userId: req.user.id, lessonId: quiz.lessonId },
        },
        create: {
          userId: req.user.id,
          lessonId: quiz.lessonId,
          completed: true,
          score,
          completedAt: new Date(),
        },
        update: {
          completed: true,
          score,
          completedAt: new Date(),
        },
      });
      await prisma.profile.update({
        where: { userId: req.user.id },
        data: {
          xp: { increment: quiz.lesson.xpReward },
          knowledgeScore: { increment: 3 },
        },
      });
    }

    res.json({
      attempt,
      score,
      passed,
      correct,
      total: quiz.questions.length,
      explanations: quiz.questions.map((q) => ({
        id: q.id,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка теста' });
  }
});

router.get('/progress', authenticate, async (req, res) => {
  try {
    const progress = await prisma.userProgress.findMany({
      where: { userId: req.user.id },
      include: { lesson: { include: { course: true } } },
    });
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    const certificates = await prisma.certificate.findMany({
      where: { userId: req.user.id },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({ progress, profile, certificates });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка прогресса' });
  }
});

router.get('/achievements', authenticate, async (req, res) => {
  try {
    const all = await prisma.achievement.findMany();
    const unlocked = await prisma.userAchievement.findMany({
      where: { userId: req.user.id },
      include: { achievement: true },
    });
    res.json({ all, unlocked });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка достижений' });
  }
});

router.post('/ai-coach', authenticate, async (req, res) => {
  try {
    const { message, context, history } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Пустое сообщение' });
    }
    const result = await chatWithAI(String(message).trim(), { ...context, history });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка AI Coach' });
  }
});

export default router;
