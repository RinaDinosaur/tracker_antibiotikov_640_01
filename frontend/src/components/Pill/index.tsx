import type { DoseStatus } from "@/types/courses";
import styles from "./index.module.css";

interface PillProps {
  status: DoseStatus;
  late?: boolean;
  muted?: boolean;
  large?: boolean;
}

/** Капсула в ячейке блистера. Только картинка: подпись даёт родитель. */
export function Pill({ status, late, muted, large }: PillProps) {
  const classes = [styles.pill, styles[status], late && styles.late, muted && styles.muted, large && styles.large];
  return (
    <span className={classes.filter(Boolean).join(" ")} aria-hidden="true">
      {status !== "pending" && (
        <svg viewBox="0 0 14 14">
          <path d={status === "taken" ? "M2 7.5 5.5 11 12 3.5" : "M3 3l8 8M11 3l-8 8"} />
        </svg>
      )}
    </span>
  );
}
