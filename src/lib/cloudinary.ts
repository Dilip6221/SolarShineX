import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name:
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUNDINARY_NAME ||
    "",
  api_key:
    process.env.CLOUDINARY_API_KEY ||
    process.env.CLOUNDINARY_API_KEY ||
    "",
  api_secret:
    process.env.CLOUDINARY_API_SECRET ||
    process.env.CLOUNDINARY_API_SECRET ||
    "",
  secure: true,
});

/**
 * Extracts the Cloudinary public_id from a full Cloudinary URL.
 * Example: https://res.cloudinary.com/<cloud_name>/image/upload/v1234/solarshinex/blogs/img1.jpg
 * Returns: "solarshinex/blogs/img1"
 */
export function getPublicIdFromUrl(url: string): string | null {
  if (!url || typeof url !== "string") return null;
  if (!url.includes("cloudinary.com")) return null;

  try {
    const parts = url.split("/upload/");
    if (parts.length < 2) return null;

    const path = parts[1];
    const segments = path.split("/");
    const cleanSegments: string[] = [];
    let passedVersion = false;

    for (const seg of segments) {
      if (!passedVersion && /^v\d+$/.test(seg)) {
        passedVersion = true;
        continue;
      }
      if (!passedVersion && (seg.includes(",") || /^[a-z]_[a-z0-9_]+$/.test(seg))) {
        continue; // Skip transformations like c_fill,w_800
      }
      passedVersion = true;
      cleanSegments.push(seg);
    }

    const fullPath = cleanSegments.join("/");
    const lastDot = fullPath.lastIndexOf(".");
    return lastDot !== -1 ? fullPath.substring(0, lastDot) : fullPath;
  } catch (e) {
    return null;
  }
}

/**
 * Extracts all Cloudinary URLs from an HTML string or text.
 */
export function extractCloudinaryUrls(content: string): string[] {
  if (!content || typeof content !== "string") return [];
  const matches = content.match(/https?:\/\/res\.cloudinary\.com\/[^\s"'<>()]+/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Deletes a single asset from Cloudinary using publicId or full URL.
 */
export async function deleteCloudinaryAsset(
  publicIdOrUrl: string,
  resourceType: "image" | "video" | "raw" = "image"
): Promise<{ success: boolean; result?: string; error?: string }> {
  try {
    let publicId = publicIdOrUrl;
    if (publicIdOrUrl.includes("http")) {
      const extracted = getPublicIdFromUrl(publicIdOrUrl);
      if (!extracted) {
        return { success: false, error: "Could not extract public_id from URL" };
      }
      publicId = extracted;
    }

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });

    return {
      success: result.result === "ok" || result.result === "not found",
      result: result.result,
    };
  } catch (error: any) {
    console.error(`Failed to delete Cloudinary asset (${publicIdOrUrl}):`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Scans an HTML content string, extracts all Cloudinary URLs, and deletes them from Cloudinary.
 */
export async function deleteCloudinaryAssetsFromHtml(content: string): Promise<string[]> {
  const urls = extractCloudinaryUrls(content);
  const deletedIds: string[] = [];

  for (const url of urls) {
    const publicId = getPublicIdFromUrl(url);
    if (publicId) {
      const res = await deleteCloudinaryAsset(publicId);
      if (res.success) {
        deletedIds.push(publicId);
      }
    }
  }

  return deletedIds;
}

export default cloudinary;
