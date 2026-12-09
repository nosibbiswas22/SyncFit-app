import { NextResponse } from "next/server";
import Job from "@/models/Job";
import { withApi } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const GET = withApi(async (req) => {
  const { user } = await requireAuth(req);
  const jobs = await Job.find({ ownerId: user._id }).sort({ createdAt: -1 });
  return NextResponse.json(jobs.map((j) => j.toJSON()));
});
