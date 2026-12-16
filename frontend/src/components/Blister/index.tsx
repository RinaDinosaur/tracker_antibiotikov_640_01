import { Pill } from "@/components/Pill";
import { isLate, stateLabel } from "@/lib/doses";
import { addDays, dayOf, formatDay, formatWeekday, hourOf } from "@/lib/time";
import type { Course, Dose } from "@/types/courses";
import styles from "./index.module.css";

interface BlisterProps {
  course: Course;
  now: string;
  onOpen: (dose: Dose) => void;
}

/** Дни курса, разбитые на полосы по неделе. */
function splitIntoWeeks(doses: Dose[]) {
  const last = dayOf(doses[doses.length - 1].scheduled_at);
  const weeks: string[][] = [];
  for (let start = dayOf(doses[0].scheduled_at); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((day) => day <= last));
  }
  return weeks;
}

export function Blister({ course, now, onOpen }: BlisterProps) {
  const byTime = new Map(course.doses.map((dose) => [dose.scheduled_at, dose]));
  const hours = [...new Set(course.doses.map((dose) => hourOf(dose.scheduled_at)))].toSorted();

  return (
    <div className={styles.blister}>
      {splitIntoWeeks(course.doses).map((days) => (
        <div key={days[0]} className={styles.strip}>
          {days.map((day, column) => (
            <div key={day} className={day === dayOf(now) ? styles.today : styles.day} style={{ gridColumn: column + 2 }}>
              {formatWeekday(day)}
              <b>{Number(day.slice(8))}</b>
            </div>
          ))}
          {hours
            .filter((hour) => days.some((day) => byTime.has(`${day}T${hour}`)))
            .flatMap((hour, row) => [
              <div key={hour} className={styles.hour} style={{ gridColumn: 1, gridRow: row + 2 }}>{hour}</div>,
              ...days.map((day, column) => {
                const dose = byTime.get(`${day}T${hour}`);
                if (!dose) return null;
                const label = `${formatDay(day)}, ${hour}. ${stateLabel(dose, now)}`;
                return (
                  <button
                    key={dose.id}
                    type="button"
                    className={styles.cell}
                    style={{ gridColumn: column + 2, gridRow: row + 2 }}
                    title={label}
                    aria-label={label}
                    onClick={() => onOpen(dose)}
                  >
                    <Pill
                      status={dose.status}
                      late={!course.stopped && isLate(dose, now)}
                      muted={course.stopped && dose.status === "pending"}
                    />
                  </button>
                );
              }),
            ])}
        </div>
      ))}
    </div>
  );
}
