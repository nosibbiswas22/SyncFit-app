import { NextResponse } from "next/server";
import Job from "@/models/Job";
import User from "@/models/User";
import { withApi, assertObjectId, notFound } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

// PUT is idempotent: saving twice has the same result as saving once.
export const PUT = withApi(async (req, { params }) => {
  const { user } = await requireAuth(req);
  const { jobId } = await params;
  assertObjectId(jobId, "jobId");
  if (!(await Job.exists({ _id: jobId }))) throw notFound("Job not found");
  await User.updateOne({ _id: user._id }, { $addToSet: { savedJobs: jobId } });
  return new NextResponse(null, { status: 204 });
});

export const DELETE = withApi(async (req, { params }) => {
  const { user } = await requireAuth(req);
  const { jobId } = await params;
  assertObjectId(jobId, "jobId");
  await User.updateOne({ _id: user._id }, { $pull: { savedJobs: jobId } });
  return new NextResponse(null, { status: 204 });
});
