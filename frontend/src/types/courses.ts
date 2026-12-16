export type Food = "any" | "before" | "with" | "after";
export type DoseStatus = "pending" | "taken" | "skipped";

/** Моменты времени — строки «ГГГГ-ММ-ДДTчч:мм» без часового пояса. */
export interface Dose {
  id: number;
  course_id: number;
  scheduled_at: string;
  status: DoseStatus;
  taken_at: string | null;
  snoozed_until: string | null;
}

export interface CourseInfo {
  drug: string;
  dose: string;
  food: Food;
  notes: string;
}

export interface Course extends CourseInfo {
  id: number;
  days: number;
  stopped: boolean;
  doses: Dose[];
}

export interface CourseCreate extends CourseInfo {
  days: number;
  times: string[];
  first_dose: string;
  taken_before: string | null;
}

export type CourseUpdate = Partial<CourseInfo & { stopped: boolean }>;

export interface DoseUpdate {
  status: DoseStatus;
  taken_at?: string;
  snoozed_until?: string;
}
