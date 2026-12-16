import { useEffect, useState } from "react";
import { buildAgenda } from "@/lib/doses";
import {
  disableReminders, enableReminders, fireReminders, newReminders, remindersEnabled, unlockSound,
} from "@/lib/reminders";
import { nowStamp } from "@/lib/time";
import type { Course } from "@/types/courses";

type Refetch = () => Promise<{ data?: Course[] }>;

export function useReminders(courses: Course[] | undefined, now: string, refetch: Refetch) {
  const [enabled, setEnabled] = useState(remindersEnabled);

  useEffect(() => {
    if (!enabled || !courses || !newReminders(buildAgenda(courses, now).due, now).length) return;
    // Сверяемся с сервером: приём могли отметить в другой вкладке.
    void refetch().then(({ data }) => {
      const moment = nowStamp();
      if (data) fireReminders(buildAgenda(data, moment).due, moment);
    });
  }, [enabled, courses, now, refetch]);

  useEffect(() => {
    if (!enabled) return;
    document.addEventListener("pointerdown", unlockSound, { once: true });
    return () => document.removeEventListener("pointerdown", unlockSound);
  }, [enabled]);

  async function toggle() {
    if (enabled) disableReminders();
    else await enableReminders();
    setEnabled(!enabled);
  }

  return { enabled, toggle };
}
