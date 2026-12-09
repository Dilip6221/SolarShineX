import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";

// Helper to generate a URL-safe slug
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// GET /api/blogs — Fetch blogs with filtering, search & pagination
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status"); // "PUBLISHED", "DRAFT", "ALL"
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const skip = (page - 1) * limit;

    const where: any = {};

    // Restrict draft or all-status listings strictly to ADMIN sessions
    if (status && status !== "PUBLISHED") {
      const auth = await requireAuthRole(request, ["ADMIN"]);
      if (!auth.authorized) {
        return auth.response;
      }
      if (status !== "ALL") {
        where.status = status;
      }
    } else {
      where.status = "PUBLISHED";
    }

    if (category && category !== "All") {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { summary: { contains: search } },
        { tags: { contains: search } },
        { category: { contains: search } },
      ];
    }

    const [blogs, total] = await Promise.all([
      prisma.blogPost.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.blogPost.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      blogs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("GET /api/blogs error:", error);
    return NextResponse.json(
      { error: "Failed to fetch blogs", details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/blogs — Admin Create Blog Post
export async function POST(request: Request) {
  try {
    const auth = await requireAuthRole(request, ["ADMIN"]);
    if (!auth.authorized) {
      return auth.response;
    }

    const body = await request.json();
    const {
      title,
      slug: customSlug,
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

    if (!title || !thumbnailUrl || !content) {
      return NextResponse.json(
        { error: "Title, thumbnail image, and article content are required." },
        { status: 400 }
      );
    }

    // Generate unique slug
    let baseSlug = customSlug ? slugify(customSlug) : slugify(title);
    if (!baseSlug) baseSlug = "solar-blog-" + Date.now();

    let finalSlug = baseSlug;
    let counter = 1;
    while (await prisma.blogPost.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Auto-calculate read time if not provided
    const calculatedReadTime =
      readTime ||
      `${Math.max(1, Math.round(content.replace(/<[^>]*>?/gm, "").split(/\s+/).length / 180))} min read`;

    // Auto-generate summary from content if not provided
    const autoSummary =
      summary ||
      content
        .replace(/<[^>]*>?/gm, "")
        .replace(/^[#\*\-]+\s*/gm, "")
        .slice(0, 180) + "...";

    const blog = await prisma.blogPost.create({
      data: {
        slug: finalSlug,
        title,
        category: category || "Maintenance Guide",
        seoTitle: seoTitle || title,
        seoDescription: seoDescription || autoSummary,
        tags: tags || "",
        thumbnailUrl,
        content,
        summary: autoSummary,
        readTime: calculatedReadTime,
        authorName: authorName || "SolarShineX Studio",
        authorRole: authorRole || "Solar Diagnostic Engineer",
        status: status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        publishedAt: status === "DRAFT" ? null : new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Blog post published successfully",
      blog,
    });
  } catch (error: any) {
    console.error("POST /api/blogs error:", error);
    return NextResponse.json(
      { error: "Failed to create blog post", details: error.message },
      { status: 500 }
    );
  }
}
