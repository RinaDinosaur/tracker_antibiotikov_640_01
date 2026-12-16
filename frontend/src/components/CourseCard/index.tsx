import { coursesApi } from "@/api/courses";
import { Blister } from "@/components/Blister";
import { Button } from "@/components/Button";
import buttonStyles from "@/components/Button/index.module.css";
import { describe } from "@/lib/doses";
import { dayOf, formatDay, hourOf } from "@/lib/time";
import type { Course, Dose, DoseStatus } from "@/types/courses";
import styles from "./index.module.css";

interface CourseCardProps {
  course: Course;
  now: string;
  onOpenDose: (dose: Dose) => void;
  onEdit: () => void;
  onToggleStopped: () => void;
  onDelete: () => void;
}

export function CourseCard({ course, now, onOpenDose, onEdit, onToggleStopped, onDelete }: CourseCardProps) {
  const count = (status: DoseStatus) => course.doses.filter((dose) => dose.status === status).length;
  const pending = count("pending");
  const skipped = count("skipped");
  const last = course.doses[course.doses.length - 1].scheduled_at;

  let summary = `Последний приём ${formatDay(dayOf(last))} в ${hourOf(last)}`;
  if (!pending) summary = "Курс завершён";
  else if (course.stopped) summary = "Курс остановлен";

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div>
          <h3>{course.drug}</h3>
          <p className={styles.muted}>{describe(course)}</p>
        </div>
        <p className={styles.count}>
          {count("taken")} из {course.doses.length}
          <small>принято</small>
        </p>
      </header>
      <Blister course={course} now={now} onOpen={onOpenDose} />
      <p className={styles.legend}>
        <span>{summary}</span>
        {pending > 0 && <span>Осталось {pending}</span>}
        {skipped > 0 && <span>Пропущено {skipped}</span>}
      </p>
      {course.notes && <p className={styles.notes}>{course.notes}</p>}
      <div className={styles.links}>
        <Button variant="link" onClick={onEdit}>Изменить</Button>
        {pending > 0 && !course.stopped && (
          <a className={buttonStyles.link} href={coursesApi.calendarUrl(course.id)} download>В календарь</a>
        )}
        {pending > 0 && (
          <Button variant="link" onClick={onToggleStopped}>{course.stopped ? "Возобновить" : "Остановить"}</Button>
        )}
        <Button variant="dangerLink" onClick={onDelete}>Удалить</Button>
      </div>
    </article>
  );
}
