'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { ReadingPlan, ReadingProgress, ScheduleEntry } from '@/lib/types';
import { generateSchedule, getDayFromDate, getScheduleForDay } from '@/lib/schedule';
import * as storage from '@/lib/storage';

interface PlanContextValue {
  plan: ReadingPlan | null;
  progress: ReadingProgress[];
  todayEntries: ScheduleEntry[];
  todayDay: number;
  progressPercentage: number;
  streak: number;
  createPlan: (name: string, totalDays: number, startDate: string) => void;
  toggleComplete: (scheduleId: string) => void;
  removePlan: () => void;
  isEntryCompleted: (scheduleId: string) => boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<ReadingPlan | null>(null);
  const [progress, setProgress] = useState<ReadingProgress[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPlan(storage.getPlan());
    setProgress(storage.getProgress());
    setMounted(true);
  }, []);

  const todayDay = plan ? getDayFromDate(plan.startDate, new Date().toISOString().split('T')[0]) : 0;
  const todayEntries = plan ? getScheduleForDay(plan.schedule, todayDay) : [];

  const completedCount = progress.filter((p) => p.completedAt != null).length;
  const totalEntries = plan?.schedule.length ?? 0;
  const progressPercentage = totalEntries > 0 ? Math.round((completedCount / totalEntries) * 100) : 0;

  const streak = calculateStreak(plan, progress);

  const createPlan = useCallback((name: string, totalDays: number, startDate: string) => {
    const schedule = generateSchedule(totalDays);
    const newPlan: ReadingPlan = {
      id: `plan-${Date.now()}`,
      name,
      totalDays,
      startDate,
      schedule,
      createdAt: new Date().toISOString(),
    };
    storage.savePlan(newPlan);
    setPlan(newPlan);
    setProgress([]);
  }, []);

  const toggleComplete = useCallback((scheduleId: string) => {
    const updated = storage.toggleProgress(scheduleId);
    setProgress([...updated]);
  }, []);

  const removePlan = useCallback(() => {
    storage.deletePlan();
    setPlan(null);
    setProgress([]);
  }, []);

  const isEntryCompleted = useCallback(
    (scheduleId: string) => storage.isCompleted(progress, scheduleId),
    [progress]
  );

  return (
    <PlanContext.Provider
      value={{
        plan,
        progress,
        todayEntries,
        todayDay,
        progressPercentage,
        streak,
        createPlan,
        toggleComplete,
        removePlan,
        isEntryCompleted,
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
