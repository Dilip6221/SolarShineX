export interface TimelineMediaItem {
  url: string;
  publicId?: string;
  resourceType: "image" | "video";
}

export function inferMediaResourceType(url: string): "image" | "video" {
  const lower = (url || "").toLowerCase();
  if (
    lower.includes("/video/upload/") ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|$)/.test(lower)
  ) {
    return "video";
  }
  return "image";
}

export function parseTimelineMedia(raw?: string | null): TimelineMediaItem[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item): TimelineMediaItem | null => {
          if (typeof item === "string" && item.trim()) {
            const url = item.trim();
            return {
              url,
              resourceType: inferMediaResourceType(url),
            };
          }
          if (item && typeof item === "object" && typeof item.url === "string" && item.url.trim()) {
            const url = item.url.trim();
            return {
              url,
              publicId: typeof item.publicId === "string" ? item.publicId : undefined,
              resourceType:
                item.resourceType === "video" || item.resourceType === "image"
                  ? item.resourceType
                  : inferMediaResourceType(url),
            };
          }
          return null;
        })
        .filter((x): x is TimelineMediaItem => Boolean(x));
    }
  } catch {
    if (trimmed.startsWith("http") || trimmed.startsWith("/")) {
      return [{ url: trimmed, resourceType: inferMediaResourceType(trimmed) }];
    }
  }

  return [];
}

export function serializeTimelineMedia(items: TimelineMediaItem[]): string | null {
  const clean = items
    .filter((i) => i && typeof i.url === "string" && i.url.trim())
    .map((i) => ({
      url: i.url.trim(),
      ...(i.publicId ? { publicId: i.publicId } : {}),
      resourceType: i.resourceType === "video" ? "video" : "image",
    }));

  return clean.length > 0 ? JSON.stringify(clean) : null;
}
