import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Aggressive client cache so navigating between pages feels instant.
        staleTime: 5 * 60 * 1000, // 5 minutes — data considered fresh
        gcTime: 30 * 60 * 1000, // 30 minutes — keep in memory
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        retry: 1,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Preload route code + data on link hover/focus for sub-second navigation.
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0, // Let TanStack Query own data freshness.
    defaultPendingMs: 200,
    defaultPendingMinMs: 0,
  });

  return router;
};
