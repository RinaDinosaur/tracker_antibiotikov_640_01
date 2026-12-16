import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coursesApi } from "./courses";

const coursesKey = ["courses"];

export function useCourses() {
  return useQuery({ queryKey: coursesKey, queryFn: coursesApi.list, refetchInterval: 60_000 });
}

/** Выполняет изменение и дожидается свежего списка курсов. */
export function useCourseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: coursesKey }),
  });
}
