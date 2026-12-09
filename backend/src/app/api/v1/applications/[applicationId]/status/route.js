import { NextResponse } from "next/server";
import Application from "@/models/Application";
import Job from "@/models/Job";
import { withApi, readJson, assertObjectId, notFound, forbidden, validationError } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const PATCH = withApi(async (req, { params }) => {
  const { user } = await requireAuth(req);
  const { applicationId } = await params;
  assertObjectId(applicationId, "applicationId");

  const { status } = await readJson(req);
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
});
