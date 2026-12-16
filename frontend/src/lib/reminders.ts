import { describe, dueAt, type Intake } from "./doses";
import { addMinutes, hourOf } from "./time";

const ENABLED = "reminders-enabled";
const FIRED = "reminders-fired";
const FRESH = 120; // минут: о более старых приёмах не сигналим, они видны на странице

let audio: AudioContext | undefined;

const supported = () => "Notification" in window && window.isSecureContext;

export const remindersEnabled = () =>
  supported() && Notification.permission === "granted" && localStorage.getItem(ENABLED) === "1";

export function disableReminders() {
  localStorage.setItem(ENABLED, "0");
}

/** Бросает ошибку с объяснением, если браузер не даёт включить уведомления. */
export async function enableReminders() {
  if (!supported()) {
    throw new Error(
      "Браузер разрешает уведомления только на localhost, 127.0.0.1 или по HTTPS. " +
        "Добавьте приёмы в календарь кнопкой в карточке курса.",
    );
  }
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error(
      "Уведомления запрещены. Разрешите их для этого сайта в настройках браузера и попробуйте ещё раз.",
    );
  }
  localStorage.setItem(ENABLED, "1");
  beep();
}

/** После перезагрузки браузер не даёт играть звук до первого действия на странице. */
export function unlockSound() {
  audio ??= new AudioContext();
  void audio.resume();
}

function beep() {
  try {
    unlockSound();
    const context = audio!;
    [660, 880].forEach((frequency, i) => {
      const start = context.currentTime + i * 0.2;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      const tone = context.createOscillator();
      tone.frequency.value = frequency;
      tone.connect(gain).connect(context.destination);
      tone.start(start);
      tone.stop(start + 0.35);
    });
  } catch {
    // Звук необязателен: уведомление и карточка на странице остаются.
  }
}

const keyOf = ({ dose }: Intake) => `${dose.id}@${dueAt(dose)}`;

/** Приёмы, о которых пора напомнить и ещё не напоминали. */
export function newReminders(due: Intake[], now: string) {
  const fired: string[] = JSON.parse(localStorage.getItem(FIRED) ?? "[]");
  return due.filter(
    (item) => !fired.includes(keyOf(item)) && dueAt(item.dose) >= addMinutes(now, -FRESH),
  );
}

export function fireReminders(due: Intake[], now: string) {
  const fresh = newReminders(due, now);
  localStorage.setItem(FIRED, JSON.stringify(due.map(keyOf)));
  if (!fresh.length) return;
  beep();
  for (const { course, dose } of fresh) {
    try {
      const notification = new Notification(`Пора принять: ${course.drug}`, {
        body: `${hourOf(dose.scheduled_at)}, ${describe(course)}`,
        tag: `dose-${dose.id}`,
        icon: "/icon.svg",
        requireInteraction: true,
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      // Chrome на Android не поддерживает конструктор Notification; остаётся звук.
    }
  }
}
