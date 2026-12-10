import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { createSession, authResponse } from "@/lib/auth";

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

function routeErrorWithStatus(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

const validationError = (message) => routeErrorWithStatus(400, "VALIDATION_ERROR", message);
const conflict = (message) => routeErrorWithStatus(409, "CONFLICT", message);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireString(body, field, max) {
  const value = body[field];
  if (typeof value !== "string" || !value.trim()) {
    throw validationError(`${field} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw validationError(`${field} must be at most ${max} characters`);
  }
  return trimmed;
}

export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw validationError("Request body must be a JSON object");
    }

    const fullName = requireString(body, "fullName", 120);
    const email = requireString(body, "email", 254).toLowerCase();
    const password = body.password;

    if (!EMAIL_RE.test(email)) throw validationError("email is not valid");
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      throw validationError("password must be 8-128 characters");
    }
    if (await User.exists({ email })) throw conflict("An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ fullName, email, passwordHash });
    return authResponse(user, await createSession(user), 201);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Request body must be a JSON object" },
        { status: 400 }
      );
    }
    return routeError(error, "Sign up error");
  }
}
