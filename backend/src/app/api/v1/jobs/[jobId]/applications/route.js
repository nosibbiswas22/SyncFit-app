import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Application from "@/models/Application";
import Job from "@/models/Job";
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

function createRouteError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

const validationError = (message) => createRouteError(400, "VALIDATION_ERROR", message);
const forbidden = (message) => createRouteError(403, "FORBIDDEN", message);
const notFound = (message) => createRouteError(404, "NOT_FOUND", message);
const conflict = (message) => createRouteError(409, "CONFLICT", message);

const today = () => new Date().toISOString().slice(0, 10);

function assertJobId(jobId) {
  if (!mongoose.isValidObjectId(jobId)) throw validationError("jobId is not a valid id");
}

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

// Apply: the candidate is built from the signed-in user.
export async function POST(request, { params }) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const { jobId } = await params;
    assertJobId(jobId);

    const job = await Job.findById(jobId);
    if (!job) throw notFound("Job not found");
    if (String(job.ownerId) === user.id) throw forbidden("You cannot apply to your own job");
    if (job.deadline < today()) throw validationError("This job is no longer accepting applications");

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw validationError("Request body must be a JSON object");
    }
    const coverLetter = requireString(body, "coverLetter", { max: 5000 });
    const resumeUrl = requireString(body, "resumeUrl", { max: 500, required: false }) ?? "";
    if (resumeUrl && !/^https?:\/\//i.test(resumeUrl)) {
      throw validationError("resumeUrl must be an http(s) URL");
    }

    if (await Application.exists({ jobId, userId: user._id })) {
      throw conflict("You have already applied to this job");
    }

    const application = await Application.create({
      jobId,
      userId: user._id,
      candidate: {
        name: user.fullName,
        headline: user.professionalTitle || "",
        email: user.email,
        skills: user.skills,
      },
      coverLetter,
      resumeUrl,
    });
    return NextResponse.json(application.toJSON(), { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Request body must be a JSON object" },
        { status: 400 }
      );
    }
    return routeError(error, "Apply for job error");
  }
}

// Employer view: only the job owner may list applicants.
export async function GET(request, { params }) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const { jobId } = await params;
    assertJobId(jobId);

    const job = await Job.findById(jobId);
    if (!job) throw notFound("Job not found");
    if (String(job.ownerId) !== user.id) throw forbidden("Only the job owner can view applicants");

    const applications = await Application.find({ jobId }).sort({ appliedAt: -1 });
    return NextResponse.json(applications.map((application) => application.toJSON()));
  } catch (error) {
    return routeError(error, "Get job applicants error");
  }
}
