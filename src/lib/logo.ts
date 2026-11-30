// Organisation logo files (shown on the printable program).

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

export function logoExtension(fileName: string): string | null {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return ext in TYPES ? ext : null;
}

export function logoContentType(ext: string): string {
  return TYPES[ext] ?? "application/octet-stream";
}

/** A plain-English problem with the chosen file, or null if it's fine. */
export function logoFileProblem(fileName: string, sizeBytes: number): string | null {
  if (!logoExtension(fileName)) return "Please choose a PNG, JPG or WebP image.";
  if (sizeBytes <= 0) return "That file is empty.";
  if (sizeBytes > LOGO_MAX_BYTES) return "That image is over 2 MB. Please use a smaller copy of the logo.";
  return null;
}
