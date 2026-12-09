export function parsePhotoUrls(raw?: string | null): string[] {
  if (!raw || typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return Array.from(
          new Set(parsed.filter((u): u is string => typeof u === "string" && u.trim().length > 0))
        );
      }
    } catch {
      // Fallback to single-string check below
    }
  }

  return [trimmed];
}

export function serializePhotoUrls(urls?: string[] | null): string | null {
  if (!Array.isArray(urls)) return null;
  const clean = Array.from(
    new Set(urls.map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean))
  );
  if (clean.length === 0) return null;
  return JSON.stringify(clean);
}
