'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { usePlan } from '@/providers/plan-provider';
import { getScheduleForDay } from '@/lib/schedule';

export default function ReadDayPage() {
  const params = useParams();
  const dayNumber = parseInt(params.day as string);
  const { plan, toggleComplete, isEntryCompleted } = usePlan();

  if (!plan) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">플랜을 먼저 만들어주세요</p>
      </div>
    );
  }

  const entries = getScheduleForDay(plan.schedule, dayNumber);
  const totalDaysInPlan = Math.max(...plan.schedule.map(e => e.dayNumber));

  // 날짜 계산
  const date = new Date(plan.startDate);
  date.setDate(date.getDate() + dayNumber - 1);
  const dateStr = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;

  const allCompleted = entries.every((e) => isEntryCompleted(e.id));

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        {dayNumber > 1 ? (
          <Link href={`/read/${dayNumber - 1}`} className="text-blue-600 text-sm">
            ← 이전
          </Link>
        ) : <span />}
        <span className="text-sm text-gray-500">{dayNumber}일차</span>
        {dayNumber < totalDaysInPlan ? (
          <Link href={`/read/${dayNumber + 1}`} className="text-blue-600 text-sm">
            다음 →
          </Link>
        ) : <span />}
      </div>

      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">{dayNumber}일차 읽기</h1>
        <p className="text-sm text-gray-500">{dateStr}</p>
      </div>

      {/* Status */}
      {allCompleted && (
        <div className="bg-green-50 rounded-xl p-4 text-center">
          <p className="text-green-700 font-medium">오늘 분량을 모두 읽었어요! 🎉</p>
        </div>
      )}

      {/* Reading entries */}
      <div className="space-y-4">
        {entries.map((entry) => {
          const completed = isEntryCompleted(entry.id);
          const chaptersCount = entry.endChapter - entry.startChapter + 1;

          return (
            <div key={entry.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className={`font-semibold text-lg ${completed ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                      {entry.book}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {entry.startChapter}장{entry.startChapter !== entry.endChapter ? ` ~ ${entry.endChapter}장` : ''} ({chaptersCount}장)
                    </p>
                  </div>
                  <button
                    onClick={() => toggleComplete(entry.id)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition ${
                      completed
                        ? 'bg-green-100 text-green-700'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {completed ? '완료 ✓' : '읽기 완료'}
                  </button>
                </div>

                {/* Chapter list */}
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: chaptersCount }, (_, i) => entry.startChapter + i).map((ch) => (
                    <span
                      key={ch}
                      className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                    >
                      {ch}장
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mark all complete */}
      {!allCompleted && entries.length > 1 && (
        <button
          onClick={() => entries.forEach((e) => { if (!isEntryCompleted(e.id)) toggleComplete(e.id); })}
          className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition"
        >
          전체 읽기 완료
        </button>
      )}
    </div>
  );
}
