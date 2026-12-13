import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod/v3";

import { resetPassword } from "@/rpc";

export const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "Kata sandi minimal 8 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi kata sandi harus sama",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function useResetPassword(token: string) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const passwordUpdate = useMutation({
    mutationFn: resetPassword,
    onSuccess: (result) => {
      toast.success(result.message);
      reset();
      router.push(result.redirectTo);
      router.refresh();
    },
  });

  const onSubmit = handleSubmit((data) => {
    passwordUpdate.mutate({ token, newPassword: data.newPassword });
  });

  return {
    register,
    onSubmit,
    errors,
    // Stay disabled while the redirect after success is underway.
    isPending: passwordUpdate.isPending || passwordUpdate.isSuccess,
  };
}
