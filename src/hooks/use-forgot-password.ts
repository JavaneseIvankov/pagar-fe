import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod/v3";

import { requestPasswordReset } from "@/rpc";

export const forgotPasswordSchema = z.object({
  email: z.string().email("Masukkan email yang valid"),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function useForgotPassword() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const passwordReset = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: (result) => {
      toast.success(result.message);
      reset();
    },
  });

  const onSubmit = handleSubmit((data) => {
    passwordReset.mutate(data);
  });

  return {
    register,
    onSubmit,
    errors,
    isPending: passwordReset.isPending,
  };
}
