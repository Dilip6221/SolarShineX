import { NextResponse } from "next/server";
import cloudinary, { deleteCloudinaryAsset, getPublicIdFromUrl } from "@/lib/cloudinary";
import { getSessionUser } from "@/lib/auth";

// POST /api/upload — Upload Image/Video to Cloudinary Project Folder "solarshinex"
export async function POST(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user || (user.role !== "ADMIN" && user.role !== "TECHNICIAN")) {
      return NextResponse.json(
        { error: "Only staff or administrators can upload media assets", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    let targetFolder = (formData.get("folder") as string) || "solarshinex/blogs";

    // Guarantee everything is stored under the "solarshinex" project folder
    if (!targetFolder.startsWith("solarshinex")) {
      targetFolder = `solarshinex/${targetFolder.replace(/^\/+/, "")}`;
    }

    // Technicians may only upload cleaning log site proof photos
    if (user.role === "TECHNICIAN" && targetFolder !== "solarshinex/cleaning-logs") {
      return NextResponse.json(
        { error: "Technicians can only upload site proof photos for cleaning logs", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: "No file provided for upload" },
        { status: 400 }
      );
    }

    const ALLOWED_MIME_TYPES = new Set([
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
      "video/mp4",
      "video/webm",
      "video/quicktime",
    ]);

    const mimeType = (file.type || "").toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported file format. Only JPG, PNG, WebP, GIF, AVIF, MP4, WebM, or MOV files are allowed." },
        { status: 400 }
      );
    }

    const isVideo = mimeType.startsWith("video/");
    const maxBytes = isVideo ? 80 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File too large. Maximum allowed size is ${isVideo ? "80 MB" : "15 MB"}.` },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Determine resource_type (image or video)
    const resourceType = isVideo ? "video" : "image";

    // Upload buffer to Cloudinary
    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: resourceType,
          use_filename: true,
          unique_filename: true,
          overwrite: false,
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(buffer);
    });

    return NextResponse.json({
      success: true,
      url: uploadResult.secure_url || uploadResult.url,
      publicId: uploadResult.public_id,
      format: uploadResult.format,
      bytes: uploadResult.bytes,
      resourceType: uploadResult.resource_type,
      folder: targetFolder,
    });
  } catch (error: any) {
    console.error("Cloudinary Upload Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to upload file to Cloudinary" },
      { status: 500 }
    );
  }
}

// DELETE /api/upload — Delete Asset from Cloudinary
export async function DELETE(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user || (user.role !== "ADMIN" && user.role !== "TECHNICIAN")) {
      return NextResponse.json(
        { error: "Only staff or administrators can delete media assets", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { publicId, url, resourceType } = body;

    const identifier = publicId || url;
    if (!identifier) {
      return NextResponse.json(
        { error: "publicId or url is required to delete asset" },
        { status: 400 }
      );
    }

    // Technicians may only delete cleaning-log photos
    if (user.role === "TECHNICIAN") {
      const resolvedId =
        typeof identifier === "string" && identifier.includes("http")
          ? getPublicIdFromUrl(identifier) || ""
          : String(identifier);
      if (!resolvedId.startsWith("solarshinex/cleaning-logs/")) {
        return NextResponse.json(
          { error: "Technicians can only delete cleaning log site proof photos", code: "FORBIDDEN" },
          { status: 403 }
        );
      }
    }

    const deleteRes = await deleteCloudinaryAsset(identifier, resourceType || "image");

    if (!deleteRes.success) {
      return NextResponse.json(
        { error: deleteRes.error || "Failed to delete asset from Cloudinary" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Asset successfully deleted from Cloudinary",
      result: deleteRes.result,
    });
  } catch (error: any) {
    console.error("Cloudinary Delete Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete asset from Cloudinary" },
      { status: 500 }
    );
  }
}
