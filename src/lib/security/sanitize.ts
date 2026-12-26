const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "/": "&#x2F;",
};

export function escapeHtml(input: unknown): string {
  return String(input ?? "").replace(/[&<>"'/]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  // Mitigate spreadsheet formula injection (CWE-1236)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeImageDataUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith("data:image/png;base64,") ||
    url.startsWith("data:image/jpeg;base64,") ||
    url.startsWith("data:image/webp;base64,") ||
    url.startsWith("data:image/svg+xml;utf8,")
  );
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateUploadFile(
  file: File,
  options: {
    allowedMimeTypes: string[];
    allowedExtensions: string[];
    maxBytes: number;
  }
): FileValidationResult {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!options.allowedExtensions.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file extension ".${ext}". Allowed: ${options.allowedExtensions.join(", ")}.`,
    };
  }
  if (file.type && !options.allowedMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported MIME type "${file.type}".`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: "File is empty." };
  }
  if (file.size > options.maxBytes) {
    const mb = (options.maxBytes / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File exceeds maximum allowed size of ${mb} MB.`,
    };
  }
  return { valid: true };
}
