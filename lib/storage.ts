import { ReadingPlan, ReadingProgress } from './types';

const PLAN_KEY = 'bible-read-plan';
const PROGRESS_KEY = 'bible-read-progress';

export function savePlan(plan: ReadingPlan): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}

export function getPlan(): ReadingPlan | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(PLAN_KEY);
  if (!data) return null;
  return JSON.parse(data);
}

export function deletePlan(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PLAN_KEY);
  localStorage.removeItem(PROGRESS_KEY);
}

export function getProgress(): ReadingProgress[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(PROGRESS_KEY);
  if (!data) return [];
  return JSON.parse(data);
}

export function toggleProgress(scheduleId: string): ReadingProgress[] {
  const progress = getProgress();
  const existing = progress.find((p) => p.scheduleId === scheduleId);

  if (existing) {
    if (existing.completedAt) {
      existing.completedAt = null;
    } else {
      existing.completedAt = new Date().toISOString();
    }
  } else {
    progress.push({
      scheduleId,
      completedAt: new Date().toISOString(),
    });
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  }
  return progress;
}

export function isCompleted(progress: ReadingProgress[], scheduleId: string): boolean {
  const entry = progress.find((p) => p.scheduleId === scheduleId);
  return entry?.completedAt != null;
}
