'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { ReadingPlan, ReadingProgress, ScheduleEntry } from '@/lib/types';
import { getDayFromDate, getScheduleForDay } from '@/lib/schedule';
import { createClient } from '@/lib/supabase/client';
import * as db from '@/lib/db';

interface PlanContextValue {
  plan: ReadingPlan | null;
  inviteCode: string | null;
  groupId: string | null;
  progress: ReadingProgress[];
  todayEntries: ScheduleEntry[];
  todayDay: number;
  progressPercentage: number;
  streak: number;
  loading: boolean;
  userId: string | null;
  createPlan: (name: string, totalDays: number, startDate: string) => Promise<void>;
  toggleComplete: (scheduleId: string) => void;
  removePlan: () => void;
  isEntryCompleted: (scheduleId: string) => boolean;
  refreshPlan: () => Promise<void>;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<ReadingPlan | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ReadingProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const supabase = createClient();

  const loadPlan = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    setUserId(user.id);

    const result = await db.getMyPlan(supabase, user.id);
    if (result) {
      setPlan(result.plan);
      setInviteCode(result.inviteCode);

      // groupId 가져오기
      const { data: planData } = await supabase
        .from('reading_plans')
        .select('group_id')
        .eq('id', result.plan.id)
        .single();
      setGroupId(planData?.group_id || null);

      const prog = await db.getMyProgress(supabase, user.id, result.plan.id);
      setProgress(prog);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const todayDay = plan ? getDayFromDate(plan.startDate, new Date().toISOString().split('T')[0]) : 0;
  const todayEntries = plan ? getScheduleForDay(plan.schedule, todayDay) : [];

  const completedCount = progress.filter((p) => p.completedAt != null).length;
  const totalEntries = plan?.schedule.length ?? 0;
  const progressPercentage = totalEntries > 0 ? Math.round((completedCount / totalEntries) * 100) : 0;

  const streak = calculateStreak(plan, progress);

  const createPlan = useCallback(async (name: string, totalDays: number, startDate: string) => {
    if (!userId) return;
    setLoading(true);
    const result = await db.createPlanWithGroup(supabase, userId, name, totalDays, startDate);
    if (result) {
      setPlan(result.plan);
      setInviteCode(result.inviteCode);
      setProgress([]);
    }
    setLoading(false);
  }, [supabase, userId]);

  const toggleComplete = useCallback(async (scheduleId: string) => {
    if (!userId || !plan) return;
    await db.toggleProgressDB(supabase, userId, plan.id, scheduleId);
    const updated = await db.getMyProgress(supabase, userId, plan.id);
    setProgress(updated);
  }, [supabase, userId, plan]);

  const removePlan = useCallback(() => {
    setPlan(null);
    setProgress([]);
    setInviteCode(null);
  }, []);

  const isEntryCompleted = useCallback(
    (scheduleId: string) => progress.some((p) => p.scheduleId === scheduleId && p.completedAt != null),
    [progress]
  );

  const refreshPlan = useCallback(async () => {
    await loadPlan();
  }, [loadPlan]);

  return (
    <PlanContext.Provider
      value={{
        plan,
        inviteCode,
        groupId,
        progress,
        todayEntries,
        todayDay,
        progressPercentage,
        streak,
        loading,
        userId,
        createPlan,
        toggleComplete,
        removePlan,
        isEntryCompleted,
        refreshPlan,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  const context = useContext(PlanContext);
  if (!context) throw new Error('usePlan must be used within PlanProvider');
  return context;
}

function calculateStreak(plan: ReadingPlan | null, progress: ReadingProgress[]): number {
  if (!plan || progress.length === 0) return 0;

  const today = new Date().toISOString().split('T')[0];
  const todayDay = getDayFromDate(plan.startDate, today);
  let streak = 0;

  for (let day = todayDay; day >= 1; day--) {
    const dayEntries = getScheduleForDay(plan.schedule, day);
    if (dayEntries.length === 0) break;

    const allCompleted = dayEntries.every((entry) =>
      progress.some((p) => p.scheduleId === entry.id && p.completedAt != null)
    );

    if (allCompleted) {
      streak++;
    } else if (day < todayDay) {
      break;
    }
  }

  return streak;
}
