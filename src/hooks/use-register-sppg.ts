import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod/v3";

import { useRegisterAccount } from "./use-auth-mutations";

export const registerSppgSchema = z
  .object({
    username: z
      .string()
      .min(3, "Username minimal 3 karakter")
      .max(16, "Username maksimal 16 karakter"),
    email: z.string().email("Email tidak valid"),
    namaSppg: z.string().min(1, "Nama SPPG wajib diisi"),
    alamatSppg: z.string().min(1, "Alamat SPPG wajib diisi"),
    kodeBgn: z
      .string()
      .max(32, "Kode BGN maksimal 32 karakter")
      .optional()
      .or(z.literal("")),
    kataSandi: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
        "Kata sandi harus mengandung huruf besar, huruf kecil, dan angka",
      ),
    ulangiKataSandi: z.string(),
  })
  .refine((data) => data.kataSandi === data.ulangiKataSandi, {
    message: "Kata sandi tidak cocok",
    path: ["ulangiKataSandi"],
  });

export type RegisterSppgFormValues = z.infer<typeof registerSppgSchema>;

export function useRegisterSppg() {
  const registration = useRegisterAccount();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterSppgFormValues>({
    resolver: zodResolver(registerSppgSchema),
    defaultValues: {
      username: "",
      email: "",
      namaSppg: "",
      alamatSppg: "",
      kodeBgn: "",
      kataSandi: "",
      ulangiKataSandi: "",
    },
  });

  const onSubmit = handleSubmit((data) => {
    registration.mutate({
      bgnCode: data.kodeBgn || undefined,
      email: data.email,
      password: data.kataSandi,
      role: "SPPG",
      sppgAddress: data.alamatSppg,
      sppgName: data.namaSppg,
      username: data.username,
    });
  });

  return {
    register,
    onSubmit,
    errors,
    // Stay disabled while the redirect after success is underway.
    isPending: registration.isPending || registration.isSuccess,
  };
}
