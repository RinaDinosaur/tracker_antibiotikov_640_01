import { Button } from "@/components/Button";
import { describe, dueAt, isLate, type Intake } from "@/lib/doses";
import { dayOf, duration, hourOf, minutesBetween, relativeDay } from "@/lib/time";
import styles from "./index.module.css";

interface NextDoseProps {
  current?: Intake;
  next?: Intake;
  now: string;
  busy: boolean;
  onTake: (intake: Intake) => void;
  onSnooze: (intake: Intake) => void;
  onSkip: (intake: Intake) => void;
}

/** Главная карточка: приём, который пора отметить, либо ближайший следующий. */
export function NextDose({ current, next, now, busy, onTake, onSnooze, onSkip }: NextDoseProps) {
  const today = dayOf(now);

  if (current) {
    const { course, dose } = current;
    const late = isLate(dose, now);
    const day = dayOf(dose.scheduled_at);
    const passed = `прошло ${duration(minutesBetween(dose.scheduled_at, now))}`;
    return (
      <section className={styles.due}>
        <h2>{late ? "Приём не отмечен" : "Пора принять"}</h2>
        <p className={styles.time}>{hourOf(dose.scheduled_at)}</p>
        <p className={styles.drug}>{course.drug}</p>
        <p className={styles.sub}>{describe(course)}</p>
        {late && (
          <p className={styles.sub}>
            {relativeDay(day, today)}, {passed}. Не удваивайте дозу. Как поступить с пропуском,
            сказано в инструкции к препарату, либо уточните у врача.
          </p>
        )}
        <div className={styles.actions}>
          <Button className={styles.take} disabled={busy} onClick={() => onTake(current)}>Принято</Button>
          <Button variant="quiet" className={styles.other} disabled={busy} onClick={() => onSnooze(current)}>Через 10 минут</Button>
          <Button variant="quiet" className={styles.other} disabled={busy} onClick={() => onSkip(current)}>Пропустить</Button>
        </div>
      </section>
    );
  }

  if (next) {
    const { course, dose } = next;
    const at = dueAt(dose);
    return (
      <section className={styles.card}>
        <h2>{dose.snoozed_until ? "Отложенный приём" : "Следующий приём"}</h2>
        <p className={styles.time}>{hourOf(at)}</p>
        <p className={styles.drug}>{course.drug}</p>
        <p className={styles.sub}>{describe(course)}</p>
        <p className={styles.sub}>{relativeDay(dayOf(at), today)}, через {duration(minutesBetween(now, at))}</p>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <h2>Активных курсов нет</h2>
      <p className={styles.sub}>Когда врач назначит новый, добавьте его, и здесь появится ближайший приём.</p>
    </section>
  );
}
