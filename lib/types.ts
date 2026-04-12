export interface BibleBook {
  name: string;
  chapters: number;
  testament: 'old' | 'new';
}

export interface ScheduleEntry {
  id: string;
  dayNumber: number;
  book: string;
  startChapter: number;
  endChapter: number;
}

export interface ReadingPlan {
  id: string;
  name: string;
  totalDays: number;
  startDate: string; // ISO date string
  schedule: ScheduleEntry[];
  createdAt: string;
}

export interface ReadingProgress {
  scheduleId: string;
  completedAt: string | null;
}

export interface PlanWithProgress {
  plan: ReadingPlan;
  progress: ReadingProgress[];
}
