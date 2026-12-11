export const QURAN_REMINDER_INTERVAL = 5;
export const DEFAULT_QURAN_REMINDER_TIMES: [number, number] = [9 * 60, 20 * 60];

export function formatQuranReminderTime(minute: number) {
  const hour = String(Math.floor(minute / 60)).padStart(2, "0");
  const minutes = String(minute % 60).padStart(2, "0");
  return `${hour}.${minutes}`;
}
