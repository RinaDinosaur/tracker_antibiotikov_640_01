import type { Course, Dose, Food } from "@/types/courses";
import { addMinutes, dayOf, formatDay, hourOf } from "./time";

export interface Intake {
  course: Course;
  dose: Dose;
}

const LATE_AFTER = 30; // минут до статуса «не отмечено»

export const FOOD_LABELS: Record<Food, string> = {
  any: "Не важно",
  before: "До еды",
  with: "Во время еды",
  after: "После еды",
};

export const describe = (course: Course) =>
  course.food === "any" ? course.dose : `${course.dose}, ${FOOD_LABELS[course.food].toLowerCase()}`;

export const isActive = (course: Course) =>
  !course.stopped && course.doses.some((dose) => dose.status === "pending");

/** Когда напомнить: время по расписанию или отложенное. */
export const dueAt = (dose: Dose) => dose.snoozed_until ?? dose.scheduled_at;

export const isLate = (dose: Dose, now: string) =>
  dose.status === "pending" && addMinutes(dose.scheduled_at, LATE_AFTER) <= now;

export function stateLabel(dose: Dose, now: string) {
  if (dose.status === "taken" && dose.taken_at) {
    const day = dayOf(dose.taken_at);
    return `Принято ${day === dayOf(dose.scheduled_at) ? "" : `${formatDay(day)} `}в ${hourOf(dose.taken_at)}`;
  }
  if (dose.status === "skipped") return "Пропущено";
  if (isLate(dose, now)) return "Не отмечено";
  if (dose.snoozed_until) return `Отложено до ${hourOf(dose.snoozed_until)}`;
  return dose.scheduled_at <= now ? "Пора принять" : "По расписанию";
}

/** Превращает список курсов в ответ на вопрос «что принять сейчас». */
export function buildAgenda(courses: Course[], now: string) {
  const today = dayOf(now);
  const all: Intake[] = courses
    .filter((course) => !course.stopped)
    .flatMap((course) => course.doses.map((dose) => ({ course, dose })))
    .sort((a, b) => a.dose.scheduled_at.localeCompare(b.dose.scheduled_at));
  const pending = all.filter(({ dose }) => dose.status === "pending");
  const due = pending.filter(({ dose }) => dueAt(dose) <= now);
  const upcoming = pending
    .filter(({ dose }) => dueAt(dose) > now)
    .sort((a, b) => dueAt(a.dose).localeCompare(dueAt(b.dose)));
  return {
    due,
    // Главным показываем самый свежий приём: вчерашний пропуск не должен заслонять текущий.
    current: due.at(-1),
    next: upcoming.at(0),
    today: all.filter(({ dose }) => dayOf(dose.scheduled_at) === today),
    missed: pending.filter(({ dose }) => dayOf(dose.scheduled_at) < today),
  };
}
