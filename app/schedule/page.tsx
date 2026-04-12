'use client';

import Link from 'next/link';
import { usePlan } from '@/providers/plan-provider';
import { getScheduleForDay } from '@/lib/schedule';

export default function SchedulePage() {
  const { plan, progress, todayDay, isEntryCompleted } = usePlan();

  if (!plan) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 mb-4">아직 플랜이 없어요</p>
        <Link href="/plan/new" className="text-blue-600 font-medium">
          플랜 만들기 →
        </Link>
      </div>
    );
  }

  const totalDaysInPlan = Math.max(...plan.schedule.map(e => e.dayNumber));
  const days = Array.from({ length: totalDaysInPlan }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">스케줄</h1>
        <span className="text-sm text-gray-500">{totalDaysInPlan}일 플랜</span>
      </div>

      <div className="space-y-2">
        {days.map((day) => {
          const entries = getScheduleForDay(plan.schedule, day);
          const allCompleted = entries.every((e) => isEntryCompleted(e.id));
          const someCompleted = entries.some((e) => isEntryCompleted(e.id));
          const isToday = day === todayDay;

          // 날짜 계산
          const date = new Date(plan.startDate);
          date.setDate(date.getDate() + day - 1);
          const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;

          return (
            <Link
              key={day}
              href={`/read/${day}`}
              className={`block bg-white rounded-xl p-4 shadow-sm transition hover:shadow-md ${
                isToday ? 'ring-2 ring-blue-500' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                      allCompleted
                        ? 'bg-green-100 text-green-700'
                        : someCompleted
                        ? 'bg-yellow-100 text-yellow-700'
                        : isToday
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {allCompleted ? '✓' : day}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {entries.map((e) =>
                        `${e.book} ${e.startChapter}${e.startChapter !== e.endChapter ? `~${e.endChapter}` : ''}장`
                      ).join(', ')}
                    </p>
                    <p className="text-xs text-gray-500">
                      {dateStr} · {entries.reduce((sum, e) => sum + (e.endChapter - e.startChapter + 1), 0)}장
                    </p>
                  </div>
                </div>
                {isToday && (
                  <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded-full">오늘</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
