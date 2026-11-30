import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    // RBAC: Requires at least TECHNICIAN or ADMIN
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            bookings: true,
            plants: true,
            assignedJobs: true,
          },
        },
      },
    });

    const sanitizedUsers = users.map((u) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      role: u.role,
      bookingsCount: u._count.bookings,
      plantsCount: u._count.plants,
      assignedJobsCount: u._count.assignedJobs,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));

    return NextResponse.json({ success: true, users: sanitizedUsers });
  } catch (error: any) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    // RBAC: Only Administrators can create or provision users
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const body = await request.json();
    const { name, phone, email, role } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone number are required" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const formattedPhone = `+91 ${cleanPhone}`;

    // Validate role
    const validRoles = ["CUSTOMER", "TECHNICIAN", "ADMIN"];
    const assignedRole = validRoles.includes(role) ? role : "TECHNICIAN";

    const user = await prisma.user.upsert({
      where: { phone: formattedPhone },
      update: {
        name: name.trim(),
        email: email ? email.trim() : undefined,
        role: assignedRole,
      },
      create: {
        name: name.trim(),
        phone: formattedPhone,
        email: email ? email.trim() : null,
        role: assignedRole,
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("POST /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to create or update user", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    // RBAC: Only Administrators can update user roles or profiles
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const body = await request.json();
    const { id, role, name, email } = body;

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (role) {
      const validRoles = ["CUSTOMER", "TECHNICIAN", "ADMIN"];
      if (!validRoles.includes(role)) {
        return NextResponse.json({ error: "Invalid role specified" }, { status: 400 });
      }
      dataToUpdate.role = role;
    }
    if (name) dataToUpdate.name = name.trim();
    if (email !== undefined) dataToUpdate.email = email ? email.trim() : null;

    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error: any) {
    console.error("PUT /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to update user", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    // RBAC: Only Administrators can delete users
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    await prisma.user.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true, message: "User deleted successfully" });
  } catch (error: any) {
    console.error("DELETE /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to delete user", details: error.message },
      { status: 500 }
    );
  }
}
