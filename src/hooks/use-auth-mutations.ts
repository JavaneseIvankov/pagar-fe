"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { loginUser, registerUser } from "@/rpc";

/**
 * Signs in, then follows the redirect the server picked. Failures are shown
 * by the global mutation error toast.
 */
export function useLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginUser,
    onSuccess: (result) => {
      // Nothing cached before sign-in belongs to this account.
      queryClient.clear();
      toast.success(result.message);
      router.push(result.redirectTo);
      router.refresh();
    },
  });
}

export function useRegisterAccount() {
  const router = useRouter();

  return useMutation({
    mutationFn: registerUser,
    onSuccess: (result) => {
      toast.success(result.message);
      router.push(result.redirectTo);
    },
  });
}
