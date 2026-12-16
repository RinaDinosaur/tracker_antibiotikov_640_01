import { useEffect, useState } from "react";
import { coursesApi } from "@/api/courses";
import { useCourseMutation, useCourses } from "@/api/useCourses";
import { Button } from "@/components/Button";
import { ConfirmModal } from "@/components/ConfirmModal";
import { CourseCard } from "@/components/CourseCard";
import { CourseForm } from "@/components/CourseForm";
import { DoseList } from "@/components/DoseList";
import { DoseModal } from "@/components/DoseModal";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NextDose } from "@/components/NextDose";
import { useNow } from "@/hooks/useNow";
import { useReminders } from "@/hooks/useReminders";
import { AppLayout } from "@/layouts/AppLayout";
import { buildAgenda, dueAt, isActive, type Intake } from "@/lib/doses";
import { addMinutes, nowStamp, plural } from "@/lib/time";
import type { Course } from "@/types/courses";
import styles from "./index.module.css";

type OpenModal =
  | { type: "create" }
  | { type: "edit" | "stop" | "delete"; course: Course }
  | { type: "dose"; intake: Intake };

const TITLE = "Курс: приём антибиотиков";

function todayTitle(today: Intake[]) {
  const left = today.filter(({ dose }) => dose.status === "pending").length;
  if (!left) return "На сегодня всё";
  return `Сегодня ${plural(left, "остался", "осталось", "осталось")} ${left} ${plural(left, "приём", "приёма", "приёмов")}`;
}

export function CoursesPage() {
  const now = useNow();
  const { data: courses, error: loadError, refetch } = useCourses();
  const { mutateAsync: save, isPending: busy } = useCourseMutation();
  const reminders = useReminders(courses, now, refetch);
  const [modal, setModal] = useState<OpenModal | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const agenda = buildAgenda(courses ?? [], now);
  const dueCount = agenda.due.length;
  useEffect(() => {
    document.title = dueCount ? `(${dueCount}) Пора принять` : TITLE;
  }, [dueCount]);

  const closeModal = () => setModal(null);

  /** Действие вне формы: ошибка показывается вверху страницы. */
  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError((e as Error).message);
      window.scrollTo({ top: 0 });
    }
  }

  function take(intake: Intake) {
    // Если приём был давно, уточняем время, чтобы не записать в историю «сейчас».
    if (addMinutes(dueAt(intake.dose), 120) < nowStamp()) setModal({ type: "dose", intake });
    else void run(() => save(() => coursesApi.updateDose(intake.dose.id, { status: "taken", taken_at: nowStamp() })));
  }

  function snooze({ dose }: Intake) {
    const until = addMinutes(nowStamp(), 10);
    void run(() => save(() => coursesApi.updateDose(dose.id, { status: "pending", snoozed_until: until })));
  }

  function skip({ dose }: Intake) {
    void run(() => save(() => coursesApi.updateDose(dose.id, { status: "skipped" })));
  }

  function setStopped(course: Course, stopped: boolean) {
    void run(() => save(() => coursesApi.update(course.id, { stopped })));
  }

  const renderCard = (course: Course) => (
    <CourseCard
      key={course.id}
      course={course}
      now={now}
      onOpenDose={(dose) => setModal({ type: "dose", intake: { course, dose } })}
      onEdit={() => setModal({ type: "edit", course })}
      onToggleStopped={() => (course.stopped ? setStopped(course, false) : setModal({ type: "stop", course }))}
      onDelete={() => setModal({ type: "delete", course })}
    />
  );

  function renderContent(list: Course[]) {
    if (!list.length) return <EmptyState onCreate={() => setModal({ type: "create" })} />;
    const active = list.filter(isActive);
    const archive = list.filter((course) => !isActive(course));
    const openDose = (intake: Intake) => setModal({ type: "dose", intake });
    return (
      <div className={styles.columns}>
        <div className={styles.stack}>
          <NextDose current={agenda.current} next={agenda.next} now={now} busy={busy}
            onTake={take} onSnooze={snooze} onSkip={skip} />
          {agenda.missed.length > 0 && (
            <DoseList title="Не отмечены с прошлых дней" items={agenda.missed} now={now} showDay onOpen={openDose} />
          )}
          {agenda.today.length > 0 && (
            <DoseList title={todayTitle(agenda.today)} items={agenda.today} now={now} onOpen={openDose} />
          )}
        </div>
        <div className={styles.stack}>
          {active.length > 0 && <h2>{active.length > 1 ? "Текущие курсы" : "Текущий курс"}</h2>}
          {active.map(renderCard)}
          {archive.length > 0 && (
            <details className={styles.archive}>
              <summary>Завершённые и остановленные ({archive.length})</summary>
              <div className={styles.stack}>{archive.map(renderCard)}</div>
            </details>
          )}
        </div>
      </div>
    );
  }

  const error = actionError ?? loadError?.message;

  return (
    <AppLayout
      actions={
        <>
          <Button variant="quiet" onClick={() => run(reminders.toggle)}>
            {reminders.enabled ? "Напоминания включены" : "Включить напоминания"}
          </Button>
          <Button onClick={() => setModal({ type: "create" })}>Новый курс</Button>
        </>
      }
    >
      {error && <ErrorBanner message={error} />}
      {courses ? renderContent(courses) : !error && <p>Загружаем расписание…</p>}

      {modal?.type === "create" && (
        <CourseForm onCreate={(data) => save(() => coursesApi.create(data))} onClose={closeModal} />
      )}
      {modal?.type === "edit" && (
        <CourseForm
          course={modal.course}
          onUpdate={(data) => save(() => coursesApi.update(modal.course.id, data))}
          onClose={closeModal}
        />
      )}
      {modal?.type === "dose" && (
        <DoseModal
          intake={modal.intake}
          onSave={(data) => save(() => coursesApi.updateDose(modal.intake.dose.id, data))}
          onClose={closeModal}
        />
      )}
      {modal?.type === "stop" && (
        <ConfirmModal
          title="Остановить курс?"
          text="Напоминания прекратятся, отметки сохранятся. Не прерывайте антибиотики без согласования с врачом, даже если стало лучше."
          confirmLabel="Остановить"
          onConfirm={() => {
            closeModal();
            setStopped(modal.course, true);
          }}
          onClose={closeModal}
        />
      )}
      {modal?.type === "delete" && (
        <ConfirmModal
          title="Удалить курс?"
          text={`«${modal.course.drug}» и все отметки о приёме будут удалены безвозвратно.`}
          confirmLabel="Удалить"
          onConfirm={() => {
            closeModal();
            void run(() => save(() => coursesApi.remove(modal.course.id)));
          }}
          onClose={closeModal}
        />
      )}
    </AppLayout>
  );
}
