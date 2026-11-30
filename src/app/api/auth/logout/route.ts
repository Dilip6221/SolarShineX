import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully",
  });

  // Clear 1-year session cookie
  response.cookies.set({
    name: "ssx_session",
    value: "",
    maxAge: 0,
    path: "/",
  });

  return response;
}
