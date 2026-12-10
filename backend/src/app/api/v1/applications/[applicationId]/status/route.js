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
const notFound = (message) => createRouteError(404, "NOT_FOUND", message);
const forbidden = (message) => createRouteError(403, "FORBIDDEN", message);

export async function PATCH(request, { params }) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const { applicationId } = await params;
    if (!mongoose.isValidObjectId(applicationId)) {
      throw validationError("applicationId is not a valid id");
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw validationError("Request body must be a JSON object");
    }
    const { status } = body;
    if (!["ACCEPTED", "REJECTED"].includes(status)) {
      throw validationError("status must be ACCEPTED or REJECTED");
    }

    const application = await Application.findById(applicationId);
    if (!application) throw notFound("Application not found");

    const job = await Job.findById(application.jobId);
    if (!job || String(job.ownerId) !== user.id) {
      throw forbidden("Only the job owner can update this application");
    }

    application.status = status;
    await application.save();
    return NextResponse.json(application.toJSON());
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Request body must be a JSON object" },
        { status: 400 }
      );
    }
    return routeError(error, "Update application status error");
  }
}
