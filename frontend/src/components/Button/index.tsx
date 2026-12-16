import type { ButtonHTMLAttributes } from "react";
import styles from "./index.module.css";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "quiet" | "danger" | "link" | "dangerLink";
}

export function Button({ variant = "primary", className = "", type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={`${styles[variant]} ${className}`} {...rest} />;
}
