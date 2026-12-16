import type { ReactNode } from "react";
import styles from "./index.module.css";

export function AppLayout({ actions, children }: { actions: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.brand}><img src="/icon.svg" alt="" width={28} height={28} />Курс</h1>
        <div className={styles.actions}>{actions}</div>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        Приложение помогает не забыть о приёме и не заменяет назначение врача.
        Дозу, интервалы и длительность курса определяет врач.
      </footer>
    </div>
  );
}
