export function nextWeeklyFireDates(days: number[], hour: number, minute: number, nowMs: number): Date[] {
  const now = new Date(nowMs);
  return days
    .map((d) => {
      const targetDay = d % 7;
      const candidate = new Date(now);
      candidate.setHours(hour, minute, 0, 0);
      const curDay = candidate.getDay();
      let diff = (targetDay - curDay + 7) % 7;
      if (diff === 0 && candidate.getTime() <= nowMs) diff = 7;
      candidate.setDate(candidate.getDate() + diff);
      return candidate;
    })
    .sort((a, b) => a.getTime() - b.getTime());
}
