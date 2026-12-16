import { Button } from "@/components/Button";
import { isLate, stateLabel, type Intake } from "@/lib/doses";
import { dayOf, hourOf, relativeDay } from "@/lib/time";
import styles from "./index.module.css";

interface DoseListProps {
  title: string;
  items: Intake[];
  now: string;
  showDay?: boolean;
  onOpen: (intake: Intake) => void;
}

export function DoseList({ title, items, now, showDay, onOpen }: DoseListProps) {
  return (
    <section>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {items.map((intake) => {
          const { course, dose } = intake;
          const action = dose.status === "pending" ? "Отметить" : "Изменить";
          return (
            <li key={dose.id} className={isLate(dose, now) ? styles.late : styles[dose.status]}>
              <time dateTime={dose.scheduled_at}>{hourOf(dose.scheduled_at)}</time>
              <div className={styles.name}>
                {course.drug}, {course.dose}
                <small>
                  {showDay && `${relativeDay(dayOf(dose.scheduled_at), dayOf(now))}. `}
                  {stateLabel(dose, now)}
                </small>
              </div>
              <Button
                variant="link"
                aria-label={`${action}: ${course.drug}, ${hourOf(dose.scheduled_at)}`}
                onClick={() => onOpen(intake)}
              >
                {action}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
