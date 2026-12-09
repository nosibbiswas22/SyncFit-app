import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const validationError = (m) => new ApiError(400, "VALIDATION_ERROR", m);
export const unauthorized = (m = "Authentication required") => new ApiError(401, "UNAUTHORIZED", m);
export const forbidden = (m = "You do not have access to this resource") => new ApiError(403, "FORBIDDEN", m);
export const notFound = (m = "Resource not found") => new ApiError(404, "NOT_FOUND", m);
export const conflict = (m) => new ApiError(409, "CONFLICT", m);

export function errorResponse(err) {
  if (err instanceof ApiError) {
    return NextResponse.json({ code: err.code, message: err.message }, { status: err.status });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const message = Object.values(err.errors).map((e) => e.message).join("; ");
    return NextResponse.json({ code: "VALIDATION_ERROR", message }, { status: 400 });
  }
  if (err instanceof mongoose.Error.CastError) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: `Invalid value for ${err.path}` }, { status: 400 });
  }
  if (err?.code === 11000) {
    return NextResponse.json({ code: "CONFLICT", message: "Duplicate value" }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ code: "INTERNAL_ERROR", message: "Something went wrong" }, { status: 500 });
}

// Wrap a route handler: connects to Mongo and converts thrown errors to JSON responses.
export function withApi(handler) {
  return async (req, ctx) => {
    try {
      await connectDB();
      return await handler(req, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function readJson(req) {
  try {
    const body = await req.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw validationError("Request body must be a JSON object");
  }
}

export function requireString(body, field, { max = 200, required = true } = {}) {
  const v = body[field];
  if (v === undefined || v === null || v === "") {
    if (required) throw validationError(`${field} is required`);
    return undefined;
  }
  if (typeof v !== "string") throw validationError(`${field} must be a string`);
  const t = v.trim();
  if (required && !t) throw validationError(`${field} is required`);
  if (t.length > max) throw validationError(`${field} must be at most ${max} characters`);
  return t;
}

export function parseSkills(value) {
  if (value === undefined) return undefined;
  const arr = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : null;
  if (!arr) throw validationError("skills must be an array of strings or a comma-separated string");
  const out = [...new Set(arr.map((s) => String(s).trim()).filter(Boolean))];
  if (out.length > 50) throw validationError("skills may contain at most 50 items");
  return out;
}

export function assertObjectId(id, name = "id") {
  if (!mongoose.isValidObjectId(id)) throw validationError(`${name} is not a valid id`);
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
