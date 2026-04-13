'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePlan } from '@/providers/plan-provider';

const PRESET_DAYS = [
  { label: '100일', value: 100 },
  { label: '180일', value: 180 },
  { label: '1년', value: 365 },
  { label: '2년', value: 730 },
];

export default function NewPlanPage() {
  const router = useRouter();
  const { createPlan } = usePlan();
  const [name, setName] = useState('성경 통독');
  const [totalDays, setTotalDays] = useState(365);
  const [customDays, setCustomDays] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [useCustom, setUseCustom] = useState(false);

  const effectiveDays = useCustom ? parseInt(customDays) || 365 : totalDays;
  const chaptersPerDay = Math.ceil(1189 / effectiveDays);

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (effectiveDays <= 0 || submitting) return;
    setSubmitting(true);
    await createPlan(name, effectiveDays, startDate);
    router.push('/');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">새 통독 플랜</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Plan Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">플랜 이름</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="예: 2026년 성경 통독"
          />
        </div>

        {/* Duration */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">기간</label>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {PRESET_DAYS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => { setTotalDays(preset.value); setUseCustom(false); }}
                className={`py-3 px-4 rounded-xl border text-sm font-medium transition ${
                  !useCustom && totalDays === preset.value
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUseCustom(true)}
              className={`py-2 px-3 rounded-lg border text-sm ${
                useCustom ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500'
              }`}
            >
              직접 입력
            </button>
            {useCustom && (
              <input
                type="number"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                className="w-24 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="일수"
                min="1"
                max="3650"
              />
            )}
          </div>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">시작일</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Preview */}
        <div className="bg-blue-50 rounded-xl p-4">
          <p className="text-sm text-blue-800">
            하루 약 <span className="font-bold">{chaptersPerDay}장</span> 읽기 ·{' '}
            {effectiveDays}일 동안 성경 66권 완독
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-4 rounded-xl font-medium text-lg hover:bg-blue-700 transition"
        >
          {submitting ? '생성 중...' : '플랜 시작하기'}
        </button>
      </form>
    </div>
  );
}
