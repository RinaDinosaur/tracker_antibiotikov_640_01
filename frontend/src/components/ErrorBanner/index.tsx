import styles from "./index.module.css";

export function ErrorBanner({ message }: { message: string }) {
  return <p className={styles.banner} role="alert">{message}</p>;
}
