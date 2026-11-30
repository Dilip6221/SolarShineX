import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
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

    const body = await request.json().catch(() => ({}));
    const isUnlike = body.action === "unlike";

    const newLikes = isUnlike ? Math.max(0, (blog.likes || 0) - 1) : (blog.likes || 0) + 1;

    const updated = await prisma.blogPost.update({
      where: { id: blog.id },
      data: { likes: newLikes },
      select: { id: true, slug: true, likes: true },
    });

    return NextResponse.json({
      success: true,
      likes: updated.likes,
      action: isUnlike ? "unliked" : "liked",
    });
  } catch (error: any) {
    console.error("POST /api/blogs/[id]/like error:", error);
    return NextResponse.json(
      { error: "Failed to update like", details: error.message },
      { status: 500 }
    );
  }
}
