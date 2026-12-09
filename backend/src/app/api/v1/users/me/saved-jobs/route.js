import { NextResponse } from "next/server";
import Job from "@/models/Job";
import { withApi } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const GET = withApi(async (req) => {
  const { user } = await requireAuth(req);
  const jobs = await Job.find({ _id: { $in: user.savedJobs } });
  return NextResponse.json(jobs.map((j) => j.toJSON()));
});
