import { useEffect, useState, memo } from 'react';
import { Link } from 'react-router-dom';
import { educationApi } from '../api/client';
import { IconBook } from '../components/Icons';

const levelLabels = { 1: 'Beginner', 2: 'Elementary', 3: 'Intermediate', 4: 'Advanced', 5: 'Professional' };

function Education() {
  const [courses, setCourses] = useState([]);
  const [progress, setProgress] = useState([]);

  useEffect(() => {
    educationApi.courses().then((r) => setCourses(r.data)).catch(() => {});
    educationApi.progress().then((r) => setProgress(r.data.progress || [])).catch(() => {});
  }, []);

  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold text-white tracking-tight">Обучение</h1>
        <p className="text-[13px] text-[#636366] mt-0.5">Путь от новичка до Professional · XP и сертификаты</p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {courses.map((course) => {
          const done = course.lessons?.filter((l) => completedIds.has(l.id)).length || 0;
          const total = course.lessons?.length || 0;
          const pct = total ? Math.round((done / total) * 100) : 0;

          return (
            <div key={course.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#636366]">
                    {levelLabels[course.level]} · Lv.{course.level}
                  </span>
                  <h2 className="font-semibold text-[15px] text-white mt-0.5">{course.title}</h2>
                </div>
                <IconBook size={18} className="text-[#636366] shrink-0" />
              </div>
              <p className="text-[13px] text-[#a1a1a6] flex-1 line-clamp-2">{course.description}</p>
              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-[#636366] mb-1">
                  <span>{done}/{total} уроков</span>
                  <span>{course.xpReward} XP</span>
                </div>
                <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-[#30d158] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="mt-2 space-y-0.5">
                {course.lessons?.map((lesson) => {
                  const isDone = completedIds.has(lesson.id);
                  return (
                    <Link
                      key={lesson.id}
                      to={`/education/lesson/${lesson.id}`}
                      className="flex items-center gap-2 text-[13px] px-2 py-1.5 rounded-lg hover:bg-white/[0.04]"
                    >
                      <div className={`w-3.5 h-3.5 rounded-full border shrink-0 ${isDone ? 'bg-[#30d158] border-[#30d158]' : 'border-[#48484a]'}`} />
                      <span className={isDone ? 'text-[#a1a1a6]' : 'text-[#e5e5e5]'}>{lesson.title}</span>
                      <span className="ml-auto text-[10px] text-[#636366]">{lesson.xpReward} XP</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default memo(Education);
