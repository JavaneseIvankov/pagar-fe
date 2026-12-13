"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { logoutUser } from "@/rpc";

/**
 * Signs out and drops every cached query, so the next account to sign in on
 * this tab never sees the previous account's data.
 */
export function useLogout(options?: { redirectTo?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const redirectTo = options?.redirectTo;

  const logout = () => {
    startTransition(async () => {
      await logoutUser();
      queryClient.clear();

      if (redirectTo) {
        router.replace(redirectTo);
      }

      router.refresh();
    });
  };

  return { isPending, logout };
}
