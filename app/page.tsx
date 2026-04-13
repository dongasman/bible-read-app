'use client';

import Link from 'next/link';
import { usePlan } from '@/providers/plan-provider';

export default function Home() {
  const {
    plan, inviteCode, todayEntries, todayDay,
    progressPercentage, streak, toggleComplete, isEntryCompleted, loading
  } = usePlan();

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><p className="text-gray-400">로딩 중...</p></div>;
  }

  if (!plan) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">성경 통독 트래커</h1>
        <p className="text-gray-600 mb-8">매일 성경을 읽고 진행상황을 추적하세요</p>
        <div className="space-y-3 w-full max-w-xs">
          <Link
            href="/plan/new"
            className="block bg-blue-600 text-white px-6 py-3 rounded-xl font-medium text-lg hover:bg-blue-700 transition text-center"
          >
            통독 플랜 만들기
          </Link>
          <Link
            href="/group/join"
            className="block border border-gray-300 text-gray-700 px-6 py-3 rounded-xl font-medium hover:bg-gray-50 transition text-center"
          >
            초대 코드로 참여하기
          </Link>
        </div>
      </div>
    );
  }

  const totalDaysInPlan = plan.schedule.length > 0
    ? Math.max(...plan.schedule.map(e => e.dayNumber))
    : plan.totalDays;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{plan.name}</h1>
          <p className="text-sm text-gray-500">
            {todayDay > 0 && todayDay <= totalDaysInPlan
              ? `${todayDay}일차 / ${totalDaysInPlan}일`
              : todayDay <= 0
              ? '아직 시작 전이에요'
              : '통독 완료!'}
          </p>
        </div>
        {inviteCode && (
          <button
            onClick={() => {
              navigator.clipboard.writeText(inviteCode);
              alert(`초대 코드가 복사되었습니다: ${inviteCode}`);
            }}
            className="text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg font-mono font-bold"
            title="클릭하여 복사"
          >
            {inviteCode}
          </button>
        )}
      </div>

      {/* Progress Ring */}
      <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
        <div className="relative inline-flex items-center justify-center w-32 h-32">
          <svg className="w-32 h-32 -rotate-90">
            <circle cx="64" cy="64" r="56" fill="none" stroke="#e5e7eb" strokeWidth="8" />
            <circle
              cx="64" cy="64" r="56" fill="none" stroke="#2563eb" strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 56}`}
              strokeDashoffset={`${2 * Math.PI * 56 * (1 - progressPercentage / 100)}`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-2xl font-bold text-gray-900">{progressPercentage}%</span>
        </div>
        <div className="mt-4 flex justify-center gap-6 text-sm">
          <div>
            <span className="text-2xl font-bold text-orange-500">{streak}</span>
            <p className="text-gray-500">연속일</p>
          </div>
          <div>
            <span className="text-2xl font-bold text-blue-600">{todayEntries.length}</span>
            <p className="text-gray-500">오늘 할 것</p>
          </div>
        </div>
      </div>

      {/* Today's Reading */}
      {todayDay > 0 && todayDay <= totalDaysInPlan && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">오늘의 읽기</h2>
          {todayEntries.map((entry) => {
            const completed = isEntryCompleted(entry.id);
            return (
              <div
                key={entry.id}
                className={`bg-white rounded-xl p-4 shadow-sm flex items-center justify-between ${
                  completed ? 'opacity-60' : ''
                }`}
              >
                <div>
                  <p className={`font-medium ${completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    {entry.book} {entry.startChapter}
                    {entry.startChapter !== entry.endChapter ? `~${entry.endChapter}` : ''}장
                  </p>
                  <p className="text-xs text-gray-500">
                    {entry.endChapter - entry.startChapter + 1}장
                  </p>
                </div>
                <button
                  onClick={() => toggleComplete(entry.id)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                    completed
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-600'
                  }`}
                >
                  {completed ? '✓' : '○'}
                </button>
              </div>
            );
          })}
          {todayEntries.length > 0 && (
            <Link
              href={`/read/${todayDay}`}
              className="block text-center text-blue-600 text-sm font-medium py-2"
            >
              자세히 보기 →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
