// Время хранится строками «ГГГГ-ММ-ДДTчч:мм» без часового пояса.
// Такие строки корректно сравниваются лексикографически.
const pad = (n: number) => String(n).padStart(2, "0");

const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toStamp = (d: Date) => `${toDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const nowStamp = () => toStamp(new Date());

export function addMinutes(stamp: string, minutes: number) {
  const d = new Date(stamp);
  d.setMinutes(d.getMinutes() + minutes);
  return toStamp(d);
}

export function addDays(day: string, count: number) {
  // Полдень защищает от сдвига даты при переходе на летнее время.
  const d = new Date(`${day}T12:00`);
  d.setDate(d.getDate() + count);
  return toDay(d);
}

export const dayOf = (stamp: string) => stamp.slice(0, 10);
export const hourOf = (stamp: string) => stamp.slice(11, 16);
export const minutesBetween = (from: string, to: string) =>
  Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60_000);

function dayFormatter(options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat("ru-RU", options);
  return (day: string) => format.format(new Date(`${day}T12:00`));
}
export const formatDay = dayFormatter({ day: "numeric", month: "long" });
export const formatWeekday = dayFormatter({ weekday: "short" });

export function relativeDay(day: string, today: string) {
  if (day === today) return "Сегодня";
  if (day === addDays(today, 1)) return "Завтра";
  if (day === addDays(today, -1)) return "Вчера";
  return formatDay(day);
}

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days) return `${days} ${plural(days, "день", "дня", "дней")}${hours % 24 ? ` ${hours % 24} ч` : ""}`;
  if (!hours) return `${minutes} мин`;
  return `${hours} ч${minutes % 60 ? ` ${minutes % 60} мин` : ""}`;
}

export function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}
