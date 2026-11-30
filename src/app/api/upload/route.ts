import { NextResponse } from "next/server";
import cloudinary, { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { getSessionUser } from "@/lib/auth";

// POST /api/upload — Upload Image/Video to Cloudinary Project Folder "solarshinex"
export async function POST(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only administrators can upload media assets", code: "FORBIDDEN" },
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

    if (!file) {
      return NextResponse.json(
        { error: "No file provided for upload" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Determine resource_type (image or video)
    const isVideo = file.type.startsWith("video/");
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
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only administrators can delete media assets", code: "FORBIDDEN" },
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
