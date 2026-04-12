import { ScheduleEntry } from './types';
import { BIBLE_BOOKS, TOTAL_CHAPTERS } from './bible-data';

export function generateSchedule(totalDays: number): ScheduleEntry[] {
  if (totalDays <= 0) throw new Error('totalDays must be positive');

  const dailyQuota = Math.ceil(TOTAL_CHAPTERS / totalDays);
  const schedule: ScheduleEntry[] = [];

  let currentDay = 1;
  let chaptersToday = 0;
  let entryId = 0;

  for (const book of BIBLE_BOOKS) {
    let chapterInBook = 1;

    while (chapterInBook <= book.chapters) {
      const startChapter = chapterInBook;
      const remainingInBook = book.chapters - chapterInBook + 1;
      const remainingQuota = dailyQuota - chaptersToday;

      // 이 책에서 오늘 읽을 장 수 결정
      let chaptersToRead: number;

      if (remainingInBook <= remainingQuota) {
        // 남은 장이 오늘 할당량 이내면 전부 읽기
        chaptersToRead = remainingInBook;
      } else if (remainingInBook - remainingQuota <= 2 && remainingInBook <= dailyQuota + 2) {
        // 남은 장이 할당량보다 살짝 많은데 (2장 이하 초과), 오늘 다 읽을 수 있으면 포함
        chaptersToRead = remainingInBook;
      } else {
        // 할당량만큼만 읽기
        chaptersToRead = remainingQuota;
      }

      // 최소 1장은 읽어야 함
      if (chaptersToRead <= 0) chaptersToRead = 1;

      const endChapter = startChapter + chaptersToRead - 1;

      schedule.push({
        id: `entry-${++entryId}`,
        dayNumber: currentDay,
        book: book.name,
        startChapter,
        endChapter,
      });

      chaptersToday += chaptersToRead;
      chapterInBook = endChapter + 1;

      // 할당량 채웠으면 다음 날로
      if (chaptersToday >= dailyQuota && chapterInBook <= book.chapters) {
        currentDay++;
        chaptersToday = 0;
      }
    }

    // 책이 끝나고 할당량 채웠으면 다음 날로
    if (chaptersToday >= dailyQuota) {
      currentDay++;
      chaptersToday = 0;
    }
  }

  return schedule;
}

export function getScheduleForDay(schedule: ScheduleEntry[], dayNumber: number): ScheduleEntry[] {
  return schedule.filter((entry) => entry.dayNumber === dayNumber);
}

export function getTotalDaysInSchedule(schedule: ScheduleEntry[]): number {
  if (schedule.length === 0) return 0;
  return Math.max(...schedule.map((e) => e.dayNumber));
}

export function getDayFromDate(startDate: string, targetDate: string): number {
  const start = new Date(startDate);
  const target = new Date(targetDate);
  const diffTime = target.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays + 1; // Day 1 = start date
}
