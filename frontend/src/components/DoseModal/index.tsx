import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Field, FormError } from "@/components/Field";
import { Modal, ModalActions } from "@/components/Modal";
import type { Intake } from "@/lib/doses";
import { addMinutes, dayOf, formatDay, hourOf, nowStamp } from "@/lib/time";
import type { DoseUpdate } from "@/types/courses";

interface DoseModalProps {
  intake: Intake;
  onSave: (data: DoseUpdate) => Promise<unknown>;
  onClose: () => void;
}

/** Отметить, исправить или снять отметку с любого приёма. */
export function DoseModal({ intake: { course, dose }, onSave, onClose }: DoseModalProps) {
  const at = dose.scheduled_at;
  const [takenAt, setTakenAt] = useState(() => {
    const now = nowStamp();
    // Давний приём вероятнее был принят вовремя, чем прямо сейчас.
    return dose.taken_at ?? (addMinutes(at, 120) < now ? at : now);
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pending = dose.status === "pending";
  let blocked = "";
  if (pending && course.stopped) blocked = "Курс остановлен. Возобновите его, чтобы отмечать приёмы.";
  else if (pending && dayOf(at) > dayOf(nowStamp())) blocked = "Отметить приём можно будет в этот день.";

  async function save(data: DoseUpdate) {
    setSaving(true);
    try {
      await onSave(data);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!takenAt) setError("Укажите время приёма.");
    else if (takenAt > nowStamp()) setError("Время приёма не может быть в будущем.");
    else void save({ status: "taken", taken_at: takenAt });
  }

  return (
    <Modal title={`${formatDay(dayOf(at))}, ${hourOf(at)}`} onClose={onClose}>
      <p style={{ marginBottom: 18 }}>{course.drug}, {course.dose}. {blocked}</p>
      {blocked ? (
        <ModalActions><Button onClick={onClose}>Понятно</Button></ModalActions>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="Когда приняли">
            <input type="datetime-local" value={takenAt} onChange={(e) => setTakenAt(e.target.value)} />
          </Field>
          <FormError message={error} />
          <ModalActions>
            {!pending && (
              <Button variant="quiet" disabled={saving} onClick={() => save({ status: "pending" })}>Снять отметку</Button>
            )}
            {dose.status !== "skipped" && (
              <Button variant="quiet" disabled={saving} onClick={() => save({ status: "skipped" })}>Пропущено</Button>
            )}
            <Button type="submit" disabled={saving}>Принято</Button>
          </ModalActions>
        </form>
      )}
    </Modal>
  );
}
