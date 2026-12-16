import { addDays, dayOf, hourOf } from "./time";

export const DEFAULT_TIMES: Record<number, string[]> = {
  1: ["09:00"],
  2: ["09:00", "21:00"],
  3: ["07:00", "15:00", "23:00"],
  4: ["07:00", "12:00", "17:00", "22:00"],
  5: ["07:00", "11:00", "15:00", "19:00", "23:00"],
  6: ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00"],
};

/** Ближайший ещё не прошедший приём. */
export function suggestStart(times: string[], now: string) {
  const sorted = times.toSorted();
  const upcoming = sorted.find((time) => time >= hourOf(now));
  return upcoming
    ? { date: dayOf(now), first: upcoming }
    : { date: addDays(dayOf(now), 1), first: sorted[0] };
}

/** Последний приём курса; правило то же, что в backend/app/schedule.py. */
export function lastDose(date: string, first: string, times: string[], days: number) {
  const sorted = times.toSorted();
  const index = sorted.indexOf(first) + days * sorted.length - 1;
  return { day: addDays(date, Math.floor(index / sorted.length)), time: sorted[index % sorted.length] };
}
