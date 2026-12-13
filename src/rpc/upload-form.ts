import "server-only";

import { UserFacingError } from "@/lib/api";

const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;

/**
 * Copies the named text fields of a submitted form into a new multipart
 * body for the backend, which does the field validation.
 */
export function pickFormFields(source: FormData, fields: readonly string[]) {
  const form = new FormData();

  for (const field of fields) {
    const value = source.get(field);

    if (typeof value === "string") {
      form.set(field, value);
    }
  }

  return form;
}

/** Non-empty files of a form field, checked for type and size. */
export function getImageAttachments(source: FormData, field: string) {
  const files = source
    .getAll(field)
    .filter((value): value is File => value instanceof File && value.size > 0);

  for (const file of files) {
    if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
      throw new UserFacingError(
        "Lampiran hanya boleh berupa JPG, PNG, atau WEBP.",
      );
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new UserFacingError("Ukuran setiap lampiran maksimal 3MB.");
    }
  }

  return files;
}
