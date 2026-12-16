import type { Course, CourseCreate, CourseUpdate, Dose, DoseUpdate } from "@/types/courses";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Нет связи с сервером. Проверьте, что контейнеры запущены.");
  }
  if (response.status === 204) return undefined as T;
  if (response.ok) return response.json();
  const { detail } = await response.json().catch(() => ({ detail: null }));
  // FastAPI отдаёт строку для 4xx и список ошибок полей для 422.
  const message = Array.isArray(detail) ? detail[0]?.msg.replace("Value error, ", "") : detail;
  throw new Error(message || `Ошибка сервера (${response.status})`);
}

export const coursesApi = {
  list: () => request<Course[]>("GET", "/courses"),
  create: (data: CourseCreate) => request<Course>("POST", "/courses", data),
  update: (id: number, data: CourseUpdate) => request<Course>("PATCH", `/courses/${id}`, data),
  remove: (id: number) => request<void>("DELETE", `/courses/${id}`),
  updateDose: (id: number, data: DoseUpdate) => request<Dose>("PUT", `/doses/${id}`, data),
  calendarUrl: (id: number) => `/api/courses/${id}/calendar.ics`,
};
