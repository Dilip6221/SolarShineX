import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireAuthRole } from "@/lib/auth";
import {
  deleteCloudinaryAsset,
  deleteCloudinaryAssetsFromHtml,
  extractCloudinaryUrls,
  getPublicIdFromUrl,
} from "@/lib/cloudinary";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const isNumeric = /^\d+$/.test(id);

    let blog = null;
    if (isNumeric) {
      blog = await prisma.blogPost.findUnique({
        where: { id: parseInt(id, 10) },
      });
    } else {
      blog = await prisma.blogPost.findUnique({
        where: { slug: id },
      });
    }

    if (!blog) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    if (blog.status !== "PUBLISHED") {
      const sessionUser = await getSessionUser(request);
      if (!sessionUser || sessionUser.role !== "ADMIN") {
        return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
      }
    } else {
      // Increment view count asynchronously only for published public reads
      await prisma.blogPost.update({
        where: { id: blog.id },
        data: { views: { increment: 1 } },
      });
    }

    // Fetch up to 3 related posts (prefer same category, fallback to any published)
    let relatedPosts = await prisma.blogPost.findMany({
      where: {
        category: blog.category,
        id: { not: blog.id },
        status: "PUBLISHED",
      },
      take: 3,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        thumbnailUrl: true,
        category: true,
        summary: true,
        readTime: true,
        authorName: true,
        likes: true,
        publishedAt: true,
        createdAt: true,
      },
    });

    if (relatedPosts.length < 3) {
      const existingIds = [blog.id, ...relatedPosts.map((r) => r.id)];
      const additional = await prisma.blogPost.findMany({
        where: {
          id: { notIn: existingIds },
          status: "PUBLISHED",
        },
        take: 3 - relatedPosts.length,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          thumbnailUrl: true,
          category: true,
          summary: true,
          readTime: true,
          authorName: true,
          likes: true,
          publishedAt: true,
          createdAt: true,
        },
      });
      relatedPosts = [...relatedPosts, ...additional];
    }

    return NextResponse.json({
      success: true,
      blog: {
        ...blog,
        views: blog.views + 1,
      },
      relatedPosts,
    });
  } catch (error: any) {
    console.error("GET /api/blogs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch blog post", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthRole(request, ["ADMIN"]);
    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await params;
    const blogId = parseInt(id, 10);
    if (isNaN(blogId)) {
      return NextResponse.json({ error: "Invalid blog ID" }, { status: 400 });
    }

    const body = await request.json();
    const {
      title,
      slug,
      category,
      seoTitle,
      seoDescription,
      tags,
      thumbnailUrl,
      content,
      summary,
      readTime,
      authorName,
      authorRole,
      status,
    } = body;

    const existing = await prisma.blogPost.findUnique({ where: { id: blogId } });
    if (!existing) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    // If thumbnail was replaced and old one was in Cloudinary, delete old asset
    if (
      thumbnailUrl !== undefined &&
      existing.thumbnailUrl &&
      thumbnailUrl !== existing.thumbnailUrl &&
      existing.thumbnailUrl.includes("cloudinary.com")
    ) {
      await deleteCloudinaryAsset(existing.thumbnailUrl);
    }

    // If content was updated, remove any Cloudinary images that were removed from the HTML
    if (content !== undefined && existing.content && content !== existing.content) {
      const oldUrls = extractCloudinaryUrls(existing.content);
      const newUrls = new Set(extractCloudinaryUrls(content));
      for (const oldUrl of oldUrls) {
        if (!newUrls.has(oldUrl)) {
          await deleteCloudinaryAsset(oldUrl);
        }
      }
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (slug !== undefined) updateData.slug = slug;
    if (category !== undefined) updateData.category = category;
    if (seoTitle !== undefined) updateData.seoTitle = seoTitle;
    if (seoDescription !== undefined) updateData.seoDescription = seoDescription;
    if (tags !== undefined) updateData.tags = tags;
    if (thumbnailUrl !== undefined) updateData.thumbnailUrl = thumbnailUrl;
    if (content !== undefined) updateData.content = content;
    if (summary !== undefined) updateData.summary = summary;
    if (readTime !== undefined) updateData.readTime = readTime;
    if (authorName !== undefined) updateData.authorName = authorName;
    if (authorRole !== undefined) updateData.authorRole = authorRole;
    if (status !== undefined) {
      updateData.status = status;
      if (status === "PUBLISHED" && !existing.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    const updated = await prisma.blogPost.update({
      where: { id: blogId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "Blog post updated successfully",
      blog: updated,
    });
  } catch (error: any) {
    console.error("PUT /api/blogs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update blog post", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthRole(request, ["ADMIN"]);
    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await params;
    const blogId = parseInt(id, 10);
    if (isNaN(blogId)) {
      return NextResponse.json({ error: "Invalid blog ID" }, { status: 400 });
    }

    const existing = await prisma.blogPost.findUnique({
      where: { id: blogId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    // 1. Delete thumbnail from Cloudinary if hosted there
    if (existing.thumbnailUrl && existing.thumbnailUrl.includes("cloudinary.com")) {
      await deleteCloudinaryAsset(existing.thumbnailUrl);
    }

    // 2. Delete all inline images embedded in HTML content from Cloudinary
    if (existing.content && existing.content.includes("cloudinary.com")) {
      await deleteCloudinaryAssetsFromHtml(existing.content);
    }

    // 3. Delete from database
    await prisma.blogPost.delete({
      where: { id: blogId },
    });

    return NextResponse.json({
      success: true,
      message: "Blog post and associated Cloudinary assets deleted successfully",
    });
  } catch (error: any) {
    console.error("DELETE /api/blogs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete blog post", details: error.message },
      { status: 500 }
    );
  }
}
