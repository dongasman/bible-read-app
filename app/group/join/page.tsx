'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { joinPlanByInviteCode } from '@/lib/db';
import { usePlan } from '@/providers/plan-provider';

export default function JoinGroupPage() {
  const router = useRouter();
  const { refreshPlan, userId } = usePlan();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const supabase = createClient();

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !code.trim()) return;

    setError('');
    setSuccess('');
    setLoading(true);

    const result = await joinPlanByInviteCode(supabase, userId, code.trim());

    if (result.success) {
      setSuccess(`"${result.planName}" 플랜에 참여했습니다!`);
      await refreshPlan();
      setTimeout(() => router.push('/'), 1500);
    } else {
      setError(result.error || '참여에 실패했습니다');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">초대 코드로 참여</h1>
      <p className="text-sm text-gray-500">
        소그룹 리더에게 받은 초대 코드를 입력하세요
      </p>

      <form onSubmit={handleJoin} className="space-y-4">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="w-full px-4 py-4 rounded-xl border border-gray-200 text-center text-2xl font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ABC123"
          maxLength={6}
        />

        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-green-600">{success}</p>}

        <button
          type="submit"
          disabled={loading || code.length < 6}
          className="w-full bg-blue-600 text-white py-4 rounded-xl font-medium text-lg hover:bg-blue-700 transition disabled:opacity-50"
        >
          {loading ? '참여 중...' : '참여하기'}
        </button>
      </form>
    </div>
  );
}
