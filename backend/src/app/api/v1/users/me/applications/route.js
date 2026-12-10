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

export async function GET(request) {
  try {
    await connectDB();
    const { user } = await requireAuth(request);
    const applications = await Application.find({ userId: user._id }).sort({ appliedAt: -1 });
    const jobs = await Job.find({ _id: { $in: applications.map((application) => application.jobId) } });
    const jobsById = new Map(jobs.map((job) => [job.id, job.toJSON()]));
    return NextResponse.json(
      applications.map((application) => ({
        ...application.toJSON(),
        job: jobsById.get(String(application.jobId)) ?? null,
      }))
    );
  } catch (error) {
    return routeError(error, "Get my applications error");
  }
}
