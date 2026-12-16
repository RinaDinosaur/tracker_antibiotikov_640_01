import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Field, FieldGroup, FormError } from "@/components/Field";
import { Modal, ModalActions } from "@/components/Modal";
import { FOOD_LABELS } from "@/lib/doses";
import { DEFAULT_TIMES, lastDose, suggestStart } from "@/lib/schedule";
import { formatDay, nowStamp, plural } from "@/lib/time";
import type { Course, CourseCreate, CourseInfo, Food } from "@/types/courses";
import styles from "./index.module.css";

/** Если курс передан, меняются только сведения о препарате, а не расписание. */
type CourseFormProps = { onClose: () => void } & (
  | { course?: undefined; onCreate: (data: CourseCreate) => Promise<unknown> }
  | { course: Course; onUpdate: (data: CourseInfo) => Promise<unknown> }
);

interface Problem {
  field: string;
  message: string;
}

function initialSchedule() {
  const times = DEFAULT_TIMES[2];
  return { days: "7", times, ...suggestStart(times, nowStamp()) };
}

export function CourseForm(props: CourseFormProps) {
  const { course, onClose } = props;
  const formRef = useRef<HTMLFormElement>(null);
  const [info, setInfo] = useState<CourseInfo>({
    drug: course?.drug ?? "",
    dose: course?.dose ?? "",
    food: course?.food ?? "any",
    notes: course?.notes ?? "",
  });
  const [schedule, setSchedule] = useState(initialSchedule);
  const [markPast, setMarkPast] = useState(true);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [saving, setSaving] = useState(false);

  const { times, date, first } = schedule;
  const days = Number(schedule.days);
  const duplicate = times.findIndex((time, i) => times.indexOf(time) !== i);
  const scheduleReady =
    Number.isInteger(days) && days >= 1 && days <= 60 && times.every(Boolean) && duplicate < 0 && date !== "";
  const startsInPast = scheduleReady && `${date}T${first}` < nowStamp();

  function changeInfo(patch: Partial<CourseInfo>) {
    setProblem(null);
    setInfo({ ...info, ...patch });
  }

  function changeSchedule(patch: Partial<typeof schedule>) {
    setProblem(null);
    setSchedule({ ...schedule, ...patch });
  }

  function changeCount(count: number) {
    changeSchedule({ times: DEFAULT_TIMES[count], ...suggestStart(DEFAULT_TIMES[count], nowStamp()) });
  }

  function changeTime(index: number, value: string) {
    const changed = times.with(index, value);
    // Первый приём следует за временем, которое сейчас правят.
    changeSchedule({ times: changed, first: changed.includes(first) ? first : value });
  }

  function validate(): Problem | null {
    if (!info.drug.trim()) return { field: "drug", message: "Укажите название препарата." };
    if (!info.dose.trim()) return { field: "dose", message: "Укажите дозу за один приём." };
    if (course || scheduleReady) return null;
    if (!Number.isInteger(days) || days < 1 || days > 60) {
      return { field: "days", message: "Длительность курса: от 1 до 60 дней." };
    }
    const empty = times.indexOf("");
    if (empty >= 0) return { field: `time-${empty}`, message: "Укажите время каждого приёма." };
    if (duplicate >= 0) return { field: `time-${duplicate}`, message: "Времена приёма не должны повторяться." };
    return { field: "date", message: "Укажите дату первого приёма." };
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate();
    setProblem(found);
    if (found) {
      formRef.current?.querySelector<HTMLElement>(`[name="${found.field}"]`)?.focus();
      return;
    }
    setSaving(true);
    try {
      if (props.course) {
        await props.onUpdate(info);
      } else {
        await props.onCreate({
          ...info,
          days,
          times,
          first_dose: `${date}T${first}`,
          taken_before: startsInPast && markPast ? nowStamp() : null,
        });
      }
      onClose();
    } catch (e) {
      setProblem({ field: "", message: (e as Error).message });
      setSaving(false);
    }
  }

  function summary() {
    if (!scheduleReady) return "Заполните расписание, чтобы увидеть дату окончания.";
    const total = days * times.length;
    const last = lastDose(date, first, times, days);
    return `${total} ${plural(total, "приём", "приёма", "приёмов")}, последний ${formatDay(last.day)} в ${last.time}.`;
  }

  const invalid = (field: string) => problem?.field === field || undefined;

  return (
    <Modal wide title={course ? "Изменить курс" : "Новый курс"} onClose={onClose}>
      <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.names}>
          <Field label="Препарат">
            <input name="drug" value={info.drug} maxLength={80} placeholder="Название с упаковки" autoComplete="off"
              aria-invalid={invalid("drug")} onChange={(e) => changeInfo({ drug: e.target.value })} />
          </Field>
          <Field label="Доза за один приём">
            <input name="dose" value={info.dose} maxLength={80} placeholder="1 таблетка, 500 мг" autoComplete="off"
              aria-invalid={invalid("dose")} onChange={(e) => changeInfo({ dose: e.target.value })} />
          </Field>
        </div>

        {!course && (
          <>
            <div className={styles.pair}>
              <Field label="Приёмов в день">
                <select name="count" value={times.length} onChange={(e) => changeCount(Number(e.target.value))}>
                  {Object.keys(DEFAULT_TIMES).map((count) => <option key={count}>{count}</option>)}
                </select>
              </Field>
              <Field label="Сколько дней">
                <input name="days" type="number" min={1} max={60} value={schedule.days} inputMode="numeric"
                  aria-invalid={invalid("days")} onChange={(e) => changeSchedule({ days: e.target.value })} />
              </Field>
            </div>
            <FieldGroup label="Время приёма">
              <div className={styles.times}>
                {times.map((time, i) => (
                  <input key={i} name={`time-${i}`} type="time" value={time} aria-label={`Приём ${i + 1}`}
                    aria-invalid={invalid(`time-${i}`)} onChange={(e) => changeTime(i, e.target.value)} />
                ))}
              </div>
            </FieldGroup>
            <div className={styles.pair}>
              <Field label="Дата первого приёма">
                <input name="date" type="date" value={date}
                  aria-invalid={invalid("date")} onChange={(e) => changeSchedule({ date: e.target.value })} />
              </Field>
              <Field label="Время первого приёма">
                <select name="first" value={first} onChange={(e) => changeSchedule({ first: e.target.value })}>
                  {[...new Set(times)].toSorted().map((time) => <option key={time}>{time}</option>)}
                </select>
              </Field>
            </div>
            {startsInPast && (
              <label className={styles.check}>
                <input type="checkbox" checked={markPast} onChange={(e) => setMarkPast(e.target.checked)} />
                Курс уже идёт: отметить прошедшие приёмы как принятые
              </label>
            )}
            <p className={styles.summary} aria-live="polite">{summary()}</p>
          </>
        )}

        <Field label="Связь с едой">
          <select name="food" value={info.food} onChange={(e) => changeInfo({ food: e.target.value as Food })}>
            {Object.entries(FOOD_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Заметка">
          <textarea name="notes" rows={2} maxLength={500} value={info.notes} placeholder="Например, указания врача"
            onChange={(e) => changeInfo({ notes: e.target.value })} />
        </Field>

        <FormError message={problem?.message ?? null} />
        <ModalActions>
          <Button variant="quiet" onClick={onClose}>Отмена</Button>
          <Button type="submit" disabled={saving}>{course ? "Сохранить" : "Создать расписание"}</Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
