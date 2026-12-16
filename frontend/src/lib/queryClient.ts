import { QueryClient } from "@tanstack/react-query";

// API локальный, поэтому запросы нужны и тогда, когда браузер считает себя офлайн.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, networkMode: "always" },
    mutations: { networkMode: "always" },
  },
});
