import { Button } from "@/components/Button";
import { Pill } from "@/components/Pill";
import styles from "./index.module.css";

export function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <section className={styles.empty}>
      <div>
        <h2>Пройдите курс до последней таблетки</h2>
        <p>
          Перенесите назначение врача: препарат, дозу, время и число дней. Получите расписание
          в виде блистера и напоминания о каждом приёме.
        </p>
        <Button onClick={onCreate}>Добавить курс</Button>
      </div>
      <div className={styles.blister} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <Pill key={i} large status={i < 5 ? "taken" : "pending"} />)}
      </div>
    </section>
  );
}
