import { NextResponse } from "next/server";
import Application from "@/models/Application";
import Job from "@/models/Job";
import { withApi } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const GET = withApi(async (req) => {
  const { user } = await requireAuth(req);
  const apps = await Application.find({ userId: user._id }).sort({ appliedAt: -1 });
  const jobs = await Job.find({ _id: { $in: apps.map((a) => a.jobId) } });
  const byId = new Map(jobs.map((j) => [j.id, j.toJSON()]));
  return NextResponse.json(apps.map((a) => ({ ...a.toJSON(), job: byId.get(String(a.jobId)) ?? null })));
});
