import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Job from "@/models/Job";
import User from "@/models/User";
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

// PUT is idempotent: saving twice has the same result as saving once.
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const { jobId } = await params;
    if (!mongoose.isValidObjectId(jobId)) throw validationError("jobId is not a valid id");
    if (!(await Job.exists({ _id: jobId }))) throw notFound("Job not found");
    await User.updateOne({ _id: user._id }, { $addToSet: { savedJobs: jobId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return routeError(error, "Save job error");
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const { jobId } = await params;
    if (!mongoose.isValidObjectId(jobId)) throw validationError("jobId is not a valid id");
    await User.updateOne({ _id: user._id }, { $pull: { savedJobs: jobId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return routeError(error, "Remove saved job error");
  }
}
