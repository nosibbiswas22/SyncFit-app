import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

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

const validationError = (message) =>
  Object.assign(new Error(message), { status: 400, code: "VALIDATION_ERROR" });

function requireString(body, field, { max = 200, required = true } = {}) {
  const value = body[field];
  if (value === undefined || value === null || value === "") {
    if (required) throw validationError(`${field} is required`);
    return undefined;
  }
  if (typeof value !== "string") throw validationError(`${field} must be a string`);
  const trimmed = value.trim();
  if (required && !trimmed) throw validationError(`${field} is required`);
  if (trimmed.length > max) throw validationError(`${field} must be at most ${max} characters`);
  return trimmed;
}

function parseSkills(value) {
  if (value === undefined) return undefined;
  const skills = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : null;
  if (!skills) {
    throw validationError("skills must be an array of strings or a comma-separated string");
  }
  const uniqueSkills = [...new Set(skills.map((skill) => String(skill).trim()).filter(Boolean))];
  if (uniqueSkills.length > 50) throw validationError("skills may contain at most 50 items");
  return uniqueSkills;
}

export async function GET(request) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    return NextResponse.json(user.toJSON());
  } catch (error) {
    return routeError(error, "Get profile error");
  }
}

export async function PATCH(request) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw validationError("Request body must be a JSON object");
    }

    const fullName = requireString(body, "fullName", { max: 120, required: false });
    if (fullName !== undefined) user.fullName = fullName;
    for (const [field, max] of [["professionalTitle", 120], ["university", 160], ["department", 160], ["bio", 2000]]) {
      if (body[field] !== undefined) user[field] = requireString(body, field, { max, required: false }) ?? "";
    }
    const skills = parseSkills(body.skills);
    if (skills !== undefined) user.skills = skills;

    await user.save();
    return NextResponse.json(user.toJSON());
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Request body must be a JSON object" },
        { status: 400 }
      );
    }
    return routeError(error, "Update profile error");
  }
}
