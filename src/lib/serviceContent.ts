export interface ServiceSpecPair {
  label: string;
  value: string;
}

export interface ServiceInteractiveSection {
  title: string;
  subtitle: string;
  description: string;
  imageUrl?: string;
  imagePublicId?: string;
  videoUrl?: string;
  videoPublicId?: string;
  points: string[];
  specs: ServiceSpecPair[];
}

export interface ServicePackageTier {
  title: string;
  price: string;
  duration: string;
  recommended: boolean;
  features: string[];
}

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceBeforeAfterItem {
  title?: string;
  subtitle?: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeImageUrl: string;
  beforeImagePublicId?: string;
  afterImageUrl: string;
  afterImagePublicId?: string;
}

export interface RichServicePayload {
  id: number;
  slug: string;
  title: string;
  badge?: string | null;
  tagline?: string | null;
  shortDesc?: string | null;
  description: string;
  duration?: string | null;
  isFeatured: boolean;
  coverImageUrl?: string | null;
  coverImagePublicId?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroVideoUrl?: string | null;
  heroVideoPublicId?: string | null;
  warrantyText?: string | null;
  icon: string;
  iconColor?: string | null;
  bgColor?: string | null;
  borderColor?: string | null;
  features: string[];
  procedures: string[];
  benefits: string[];
  interactiveSections: ServiceInteractiveSection[];
  beforeAfterItems: ServiceBeforeAfterItem[];
  packages: ServicePackageTier[];
  faqs: ServiceFaqItem[];
  price?: number | null;
  isActive: boolean;
  order: number;
}

export function safeParseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function extractCloudinaryUrlsFromService(row: {
  icon?: string | null;
  description?: string | null;
  coverImageUrl?: string | null;
  heroVideoUrl?: string | null;
  sectionsJson?: string | null;
  beforeAfterJson?: string | null;
}): { url: string; resourceType: "image" | "video" }[] {
  const results: { url: string; resourceType: "image" | "video" }[] = [];
  const seen = new Set<string>();

  const pushIfCloudinary = (url: string | null | undefined, type: "image" | "video") => {
    if (!url || !url.includes("cloudinary.com") || seen.has(url)) return;
    seen.add(url);
    results.push({ url, resourceType: type });
  };

  pushIfCloudinary(row.coverImageUrl, "image");
  pushIfCloudinary(row.heroVideoUrl, "video");
  pushIfCloudinary(row.icon, "image");

  const sections = safeParseJsonArray<ServiceInteractiveSection>(row.sectionsJson);
  for (const sec of sections) {
    pushIfCloudinary(sec?.imageUrl, "image");
    pushIfCloudinary(sec?.videoUrl, "video");
  }

  const beforeAfters = safeParseJsonArray<ServiceBeforeAfterItem>(row.beforeAfterJson);
  for (const ba of beforeAfters) {
    pushIfCloudinary(ba?.beforeImageUrl, "image");
    pushIfCloudinary(ba?.afterImageUrl, "image");
  }

  return results;
}

export function serializeServiceRecord(row: {
  id: number;
  slug: string;
  title: string;
  badge: string | null;
  tagline: string | null;
  shortDesc: string | null;
  description: string;
  duration: string | null;
  isFeatured: boolean;
  coverImageUrl: string | null;
  coverImagePublicId: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  heroVideoUrl: string | null;
  heroVideoPublicId: string | null;
  warrantyText: string | null;
  icon: string;
  iconColor: string | null;
  bgColor: string | null;
  borderColor: string | null;
  features: string | null;
  proceduresJson: string | null;
  benefitsJson: string | null;
  sectionsJson: string | null;
  beforeAfterJson: string | null;
  packagesJson: string | null;
  faqsJson: string | null;
  price: number | null;
  isActive: boolean;
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
}): RichServicePayload {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    badge: row.badge,
    tagline: row.tagline,
    shortDesc: row.shortDesc,
    description: row.description,
    duration: row.duration,
    isFeatured: row.isFeatured,
    coverImageUrl: row.coverImageUrl,
    coverImagePublicId: row.coverImagePublicId,
    heroTitle: row.heroTitle,
    heroSubtitle: row.heroSubtitle,
    heroVideoUrl: row.heroVideoUrl,
    heroVideoPublicId: row.heroVideoPublicId,
    warrantyText: row.warrantyText,
    icon: row.icon,
    iconColor: row.iconColor,
    bgColor: row.bgColor,
    borderColor: row.borderColor,
    features: safeParseJsonArray<string>(row.features),
    procedures: safeParseJsonArray<string>(row.proceduresJson),
    benefits: safeParseJsonArray<string>(row.benefitsJson),
    interactiveSections: safeParseJsonArray<ServiceInteractiveSection>(row.sectionsJson),
    beforeAfterItems: safeParseJsonArray<ServiceBeforeAfterItem>(row.beforeAfterJson).filter(
      (item) => Boolean(item?.beforeImageUrl && item?.afterImageUrl)
    ),
    packages: safeParseJsonArray<ServicePackageTier>(row.packagesJson),
    faqs: safeParseJsonArray<ServiceFaqItem>(row.faqsJson),
    price: row.price,
    isActive: row.isActive,
    order: row.order,
  };
}
