import { describe, it, expect } from 'vitest';
import { generateSchedule, getScheduleForDay, getTotalDaysInSchedule } from './schedule';
import { TOTAL_CHAPTERS } from './bible-data';

describe('generateSchedule', () => {
  it('should cover all 1189 chapters for a 100-day plan', () => {
    const schedule = generateSchedule(100);
    const totalChapters = schedule.reduce(
      (sum, entry) => sum + (entry.endChapter - entry.startChapter + 1),
      0
    );
    expect(totalChapters).toBe(TOTAL_CHAPTERS);
  });

  it('should cover all 1189 chapters for a 365-day plan', () => {
    const schedule = generateSchedule(365);
    const totalChapters = schedule.reduce(
      (sum, entry) => sum + (entry.endChapter - entry.startChapter + 1),
      0
    );
    expect(totalChapters).toBe(TOTAL_CHAPTERS);
  });

  it('should cover all 1189 chapters for a 1189-day plan (1 chapter/day)', () => {
    const schedule = generateSchedule(1189);
    const totalChapters = schedule.reduce(
      (sum, entry) => sum + (entry.endChapter - entry.startChapter + 1),
      0
    );
    expect(totalChapters).toBe(TOTAL_CHAPTERS);
  });

  it('should have sequential day numbers starting from 1', () => {
    const schedule = generateSchedule(100);
    const days = [...new Set(schedule.map((e) => e.dayNumber))].sort((a, b) => a - b);
    expect(days[0]).toBe(1);
    // Days should be sequential (no gaps)
    for (let i = 1; i < days.length; i++) {
      expect(days[i]).toBe(days[i - 1] + 1);
    }
  });

  it('should not exceed totalDays significantly', () => {
    const schedule = generateSchedule(100);
    const maxDay = getTotalDaysInSchedule(schedule);
    // Allow slight overflow due to greedy fill, but should be close to 100
    expect(maxDay).toBeLessThanOrEqual(105);
    expect(maxDay).toBeGreaterThanOrEqual(95);
  });

  it('should have no gaps within a book', () => {
    const schedule = generateSchedule(200);
    const bookEntries: Record<string, { start: number; end: number }[]> = {};

    for (const entry of schedule) {
      if (!bookEntries[entry.book]) bookEntries[entry.book] = [];
      bookEntries[entry.book].push({ start: entry.startChapter, end: entry.endChapter });
    }

    for (const [, entries] of Object.entries(bookEntries)) {
      entries.sort((a, b) => a.start - b.start);
      for (let i = 1; i < entries.length; i++) {
        expect(entries[i].start).toBe(entries[i - 1].end + 1);
      }
      // First entry starts at chapter 1
      expect(entries[0].start).toBe(1);
    }
  });

  it('should start each book at chapter 1', () => {
    const schedule = generateSchedule(300);
    const firstEntryPerBook: Record<string, number> = {};

    for (const entry of schedule) {
      if (!(entry.book in firstEntryPerBook)) {
        firstEntryPerBook[entry.book] = entry.startChapter;
      }
    }

    for (const [, startChapter] of Object.entries(firstEntryPerBook)) {
      expect(startChapter).toBe(1);
    }
  });

  it('should throw for invalid totalDays', () => {
    expect(() => generateSchedule(0)).toThrow();
    expect(() => generateSchedule(-1)).toThrow();
  });
});

describe('getScheduleForDay', () => {
  it('should return entries for a specific day', () => {
    const schedule = generateSchedule(100);
    const day1 = getScheduleForDay(schedule, 1);
    expect(day1.length).toBeGreaterThan(0);
    expect(day1.every((e) => e.dayNumber === 1)).toBe(true);
  });
});
