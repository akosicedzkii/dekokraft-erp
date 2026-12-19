"use client";

import { useState } from "react";
import { Package } from "lucide-react";

export function ProductThumbnail({
  filename,
  alt,
  size = "md",
}: {
  filename: string | null | undefined;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  const [errored, setErrored] = useState(false);

  const sizeClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-14 w-14"
      : "h-10 w-10";

  if (!filename || errored) {
    return (
      <div
        className={`${sizeClass} rounded-lg bg-zinc-100 border border-zinc-200/80 text-zinc-400 flex items-center justify-center shrink-0`}
      >
        <Package className="h-4 w-4" />
      </div>
    );
  }

  return (
    <img
      src={`/api/media/${encodeURIComponent(filename)}`}
      alt={alt}
      onError={() => setErrored(true)}
      className={`${sizeClass} rounded-lg object-cover border border-zinc-200/80 bg-white shrink-0`}
    />
  );
}
