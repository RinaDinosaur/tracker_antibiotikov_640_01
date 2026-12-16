import type { ReactNode } from "react";
import styles from "./index.module.css";

/** Подпись над полем ввода. Стили самих полей заданы здесь же. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={styles.field}>{label}{children}</label>;
}

/** Подпись для группы полей. */
export function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className={styles.group}>
      <legend>{label}</legend>
      {children}
    </fieldset>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message && <p className={styles.error} role="alert">{message}</p>;
}
