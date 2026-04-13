'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePlan } from '@/providers/plan-provider';
import { createClient } from '@/lib/supabase/client';
import { getGroupProgress, GroupMemberProgress } from '@/lib/db';

export default function GroupPage() {
  const { plan, inviteCode, groupId, userId, loading } = usePlan();
  const [members, setMembers] = useState<GroupMemberProgress[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [copied, setCopied] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    if (!plan || !groupId) return;
    setLoadingMembers(true);
    getGroupProgress(supabase, plan.id, groupId).then((data) => {
      setMembers(data);
      setLoadingMembers(false);
    });
  }, [plan, groupId, supabase]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><p className="text-gray-400">로딩 중...</p></div>;
  }

  if (!plan) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <div className="text-4xl">👥</div>
        <h1 className="text-xl font-bold text-gray-900">소그룹</h1>
        <p className="text-gray-500 text-sm">플랜을 만들거나 참여하면 소그룹이 생성됩니다</p>
        <div className="space-y-2 w-full max-w-xs">
          <Link
            href="/plan/new"
            className="block bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition text-center"
          >
            플랜 만들기
          </Link>
          <Link
            href="/group/join"
            className="block border border-gray-300 text-gray-700 px-6 py-3 rounded-xl font-medium hover:bg-gray-50 transition text-center"
          >
            초대 코드로 참여
          </Link>
        </div>
      </div>
    );
  }

  const handleCopy = () => {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!inviteCode) return;
    if (navigator.share) {
      await navigator.share({
        title: `${plan.name} - 성경 통독`,
        text: `함께 성경을 읽어요! 초대 코드: ${inviteCode}`,
        url: `${window.location.origin}/group/join`,
      });
    } else {
      handleCopy();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">소그룹</h1>

      {/* Invite Code Card */}
      {inviteCode && (
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center space-y-3">
          <p className="text-sm text-gray-500">초대 코드</p>
          <p className="text-3xl font-mono font-bold text-blue-600 tracking-widest">{inviteCode}</p>
          <div className="flex gap-2 justify-center">
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-200 transition"
            >
              {copied ? '복사됨!' : '코드 복사'}
            </button>
            <button
              onClick={handleShare}
              className="px-4 py-2 bg-blue-600 rounded-lg text-sm font-medium text-white hover:bg-blue-700 transition"
            >
              공유하기
            </button>
          </div>
        </div>
      )}

      {/* Members Progress */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">
          멤버 진행 현황 ({members.length}명)
        </h2>

        {loadingMembers ? (
          <p className="text-gray-400 text-sm">로딩 중...</p>
        ) : members.length === 0 ? (
          <p className="text-gray-500 text-sm">아직 멤버가 없습니다</p>
        ) : (
          members.map((member) => (
            <div key={member.userId} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    member.userId === userId ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {member.email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {member.userId === userId ? '나' : member.email}
                  </span>
                </div>
                <span className="text-sm font-bold text-blue-600">{member.percentage}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    member.userId === userId ? 'bg-blue-600' : 'bg-green-500'
                  }`}
                  style={{ width: `${member.percentage}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {member.completedCount} / {member.totalEntries} 완료
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
