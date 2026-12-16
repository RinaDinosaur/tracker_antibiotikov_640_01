import { useEffect, useState } from "react";
import { nowStamp } from "@/lib/time";

/** Текущая минута. Компонент перерисовывается, только когда минута сменилась. */
export function useNow() {
  const [now, setNow] = useState(nowStamp);
  useEffect(() => {
    const update = () => setNow(nowStamp());
    const timer = setInterval(update, 10_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return now;
}
