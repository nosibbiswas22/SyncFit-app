import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Session from "@/models/Session";
import { requireAuth, clearSessionCookie } from "@/lib/auth";

function routeError(error, context) {
  if (error?.status && error?.code) {
    return NextResponse.json({ code: error.code, message: error.message }, { status: error.status });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const message = Object.values(error.errors).map((item) => item.message).join("; ");
    return NextResponse.json({ code: "VALIDATION_ERROR", message }, { status: 400 });
  }
  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: `Invalid value for ${error.path}` },
      { status: 400 }
    );
  }
  if (error?.code === 11000) {
    return NextResponse.json({ code: "CONFLICT", message: "Duplicate value" }, { status: 409 });
  }
  console.error(context, error);
  return NextResponse.json(
    { code: "INTERNAL_ERROR", message: "Something went wrong" },
    { status: 500 }
  );
}

export async function POST(request) {
  try {
    await connectDB();
    const { session } = await requireAuth(request);
    await Session.deleteOne({ _id: session._id });
    return clearSessionCookie(new NextResponse(null, { status: 204 }));
  } catch (error) {
    return routeError(error, "Sign out error");
  }
}
