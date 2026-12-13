import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod/v3";

import { useRegisterAccount } from "./use-auth-mutations";

export const registerSchoolSchema = z
  .object({
    username: z
      .string()
      .min(3, "Username minimal 3 karakter")
      .max(16, "Username maksimal 16 karakter"),
    email: z.string().email("Email tidak valid"),
    namaSekolah: z.string().min(1, "Nama sekolah wajib diisi"),
    alamatSekolah: z.string().min(1, "Alamat sekolah wajib diisi"),
    kodeRegistrasi: z
      .string()
      .max(32, "Kode registrasi maksimal 32 karakter")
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

export type RegisterSchoolFormValues = z.infer<typeof registerSchoolSchema>;

export function useRegisterSchool() {
  const registration = useRegisterAccount();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterSchoolFormValues>({
    resolver: zodResolver(registerSchoolSchema),
    defaultValues: {
      username: "",
      email: "",
      namaSekolah: "",
      alamatSekolah: "",
      kodeRegistrasi: "",
      kataSandi: "",
      ulangiKataSandi: "",
    },
  });

  const onSubmit = handleSubmit((data) => {
    registration.mutate({
      email: data.email,
      password: data.kataSandi,
      registrationCode: data.kodeRegistrasi || undefined,
      role: "SCHOOL",
      schoolAddress: data.alamatSekolah,
      schoolName: data.namaSekolah,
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
