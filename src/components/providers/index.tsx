"use client";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { MotionConfig } from "motion/react";
import { debounce } from "nuqs";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useState } from "react";
import { Toaster, toast } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GlobalAlertDialog } from "@/hooks/use-alert-dialog";
import GlobalDialog from "@/hooks/use-dialog";
import { useMotionPreferences } from "@/hooks/use-motion-preferences";
import {
  getErrorMessage,
  handleClientApiError,
  isPermanentRpcError,
} from "@/lib/api/client-error-handling";
import { MOTION_TRANSITIONS } from "@/lib/motion/tokens";

const createQueryClient = () => {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        handleAuthExpiry(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (handleAuthExpiry(error) || mutation.meta?.errorToast === false) {
          return;
        }

        toast.error(getErrorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        // Every refetch is a Server Action call, i.e. a billed serverless
        // invocation plus a backend round trip. Don't refetch on tab focus.
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          !isPermanentRpcError(error) && failureCount < 2,
      },
    },
  });

  function handleAuthExpiry(error: unknown) {
    return handleClientApiError(error, {
      notify: (message) => {
        toast.error(message);
      },
      onAuthExpired: () => {
        queryClient.clear();
      },
    });
  }

  return queryClient;
};

export default function Providers({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [qc] = useState(() => createQueryClient());
  const { reducedMotionMode } = useMotionPreferences();

  return (
    <QueryClientProvider client={qc}>
      <NuqsAdapter defaultOptions={{ limitUrlUpdates: debounce(500) }}>
        <ReactQueryDevtools initialIsOpen={false} />
        <MotionConfig
          reducedMotion={reducedMotionMode}
          transition={MOTION_TRANSITIONS.baseOut}
        >
          <TooltipProvider>
            <Toaster />
            {children}
            <GlobalDialog />
            <GlobalAlertDialog />
          </TooltipProvider>
        </MotionConfig>
      </NuqsAdapter>
    </QueryClientProvider>
  );
}
