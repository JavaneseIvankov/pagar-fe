"use client";

import { ImageNotFound01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import { type ReactNode, useState } from "react";

interface SppgReportImageProps {
  src: string;
  alt: string;
  className: string;
  compact?: boolean;
  children?: ReactNode;
}

export function SppgReportImage({
  src,
  alt,
  className,
  compact,
  children,
}: SppgReportImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();

  if (!src.trim() || failedSrc === src) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted p-2 text-center text-muted-foreground text-sm">
        <HugeiconsIcon
          icon={ImageNotFound01Icon}
          size={28}
          aria-hidden="true"
        />
        <span className={compact ? "sr-only" : undefined}>
          <span className="sr-only">{alt}. </span>
          Gambar tidak tersedia
        </span>
      </div>
    );
  }

  return (
    <>
      <Image
        key={src}
        fill
        src={src}
        alt={alt}
        className={className}
        onError={() => setFailedSrc(src)}
      />
      {children}
    </>
  );
}
