import { useEffect, useState, memo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { educationApi } from '../api/client';
import { useAuthStore } from '../store/authStore';

function Lesson() {
  const { id } = useParams();
  const { refreshMe } = useAuthStore();
  const [lesson, setLesson] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    educationApi.lesson(id).then((r) => setLesson(r.data)).catch(() => {});
  }, [id]);

  const complete = async () => {
    setLoading(true);
    try {
      await educationApi.completeLesson(id);
      await refreshMe();
      setLesson((prev) => ({ ...prev, progress: { ...prev?.progress, completed: true } }));
    } catch {}
    setLoading(false);
  };

  const submitQuiz = async (quizId) => {
    setLoading(true);
    try {
      const { data } = await educationApi.submitQuiz(quizId, answers);
      setQuizResult(data);
      if (data.passed) {
        await refreshMe();
        setLesson((prev) => ({
          ...prev,
          progress: { ...prev?.progress, completed: true, score: data.score },
        }));
      }
    } catch {}
    setLoading(false);
  };

  if (!lesson) return <div className="text-[#636366]">Загрузка урока...</div>;

  const quiz = lesson.quizzes?.[0];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link to="/education" className="text-[13px] text-[#636366] hover:text-[#30d158]">
        ← Назад к курсам
      </Link>

      <div className="card">
        <div className="text-[11px] text-[#636366] uppercase tracking-wider mb-1">{lesson.course?.title}</div>
        <h1 className="text-[22px] font-semibold text-white">{lesson.title}</h1>
        <div className="flex gap-3 mt-2 text-[12px] text-[#636366]">
          <span>{lesson.durationMin} мин</span>
          <span>{lesson.xpReward} XP</span>
          {lesson.progress?.completed && <span className="text-[#30d158]">Завершён</span>}
        </div>
      </div>

      <div className="card">
        <div
          className="whitespace-pre-wrap text-[#e5e5e5] leading-relaxed text-[14px]"
          dangerouslySetInnerHTML={{
            __html: (lesson.content || '')
              .replace(/^### (.*$)/gim, '<h3 class="text-[16px] font-semibold mt-4 mb-2 text-white">$1</h3>')
              .replace(/^## (.*$)/gim, '<h2 class="text-[18px] font-semibold mt-5 mb-2 text-white">$1</h2>')
              .replace(/^# (.*$)/gim, '<h1 class="text-[20px] font-bold mt-2 mb-3 text-white">$1</h1>')
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              .replace(/^- (.*$)/gim, '<li class="ml-4 list-disc">$1</li>')
              .replace(/^> (.*$)/gim, '<blockquote class="border-l-2 border-[#30d158] pl-3 text-[#a1a1a6] italic my-3">$1</blockquote>'),
          }}
        />
      </div>

      {quiz && (
        <div className="card space-y-4">
          <h2 className="font-semibold text-[16px] text-white">{quiz.title}</h2>
          {quiz.questions?.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <p className="text-[14px] font-medium text-white">{idx + 1}. {q.question}</p>
              <div className="space-y-1">
                {q.options.map((opt, oi) => (
                  <label
                    key={oi}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-[13px] transition-colors ${
                      answers[q.id] === oi
                        ? 'bg-[#30d158]/15 border border-[#30d158]/40 text-white'
                        : 'bg-white/[0.03] border border-white/[0.06] text-[#a1a1a6]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === oi}
                      onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                      className="accent-[#30d158]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {!quizResult && (
            <button
              onClick={() => submitQuiz(quiz.id)}
              disabled={loading || Object.keys(answers).length < (quiz.questions?.length || 0)}
              className="btn-primary"
            >
              Отправить ответы
            </button>
          )}
          {quizResult && (
            <div className={`p-4 rounded-xl ${quizResult.passed ? 'bg-profit text-profit' : 'bg-loss text-loss'}`}>
              <p className="font-semibold">{quizResult.passed ? 'Тест пройден' : 'Недостаточно баллов'}</p>
              <p className="text-[13px] mt-1">
                Результат: {quizResult.score}% ({quizResult.correct}/{quizResult.total})
              </p>
            </div>
          )}
        </div>
      )}

      {!lesson.progress?.completed && !quiz && (
        <button onClick={complete} disabled={loading} className="btn-primary">
          {loading ? '...' : 'Отметить урок завершённым'}
        </button>
      )}
    </div>
  );
}

export default memo(Lesson);
