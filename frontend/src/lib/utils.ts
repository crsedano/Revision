import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Borrador",
    issued: "Emitido",
    revoked: "Revocado",
  };
  return map[status] ?? status;
}

export function statusClass(status: string): string {
  const map: Record<string, string> = {
    draft: "badge-yellow",
    issued: "badge-green",
    revoked: "badge-red",
  };
  return map[status] ?? "badge-gray";
}
