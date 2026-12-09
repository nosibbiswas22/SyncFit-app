import { NextResponse } from "next/server";
import Application from "@/models/Application";
import Job from "@/models/Job";
import { withApi, readJson, requireString, assertObjectId, notFound, forbidden, conflict, validationError } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

const today = () => new Date().toISOString().slice(0, 10);

// Apply: the candidate is built from the signed-in user.
export const POST = withApi(async (req, { params }) => {
  const { user } = await requireAuth(req);
  const { jobId } = await params;
  assertObjectId(jobId, "jobId");

  const job = await Job.findById(jobId);
  if (!job) throw notFound("Job not found");
  if (String(job.ownerId) === user.id) throw forbidden("You cannot apply to your own job");
  if (job.deadline < today()) throw validationError("This job is no longer accepting applications");

  const body = await readJson(req);
  const coverLetter = requireString(body, "coverLetter", { max: 5000 });
  const resumeUrl = requireString(body, "resumeUrl", { max: 500, required: false }) ?? "";
  if (resumeUrl && !/^https?:\/\//i.test(resumeUrl)) throw validationError("resumeUrl must be an http(s) URL");

  if (await Application.exists({ jobId, userId: user._id })) throw conflict("You have already applied to this job");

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
});

// Employer view: only the job owner may list applicants.
export const GET = withApi(async (req, { params }) => {
  const { user } = await requireAuth(req);
  const { jobId } = await params;
  assertObjectId(jobId, "jobId");

  const job = await Job.findById(jobId);
  if (!job) throw notFound("Job not found");
  if (String(job.ownerId) !== user.id) throw forbidden("Only the job owner can view applicants");

  const apps = await Application.find({ jobId }).sort({ appliedAt: -1 });
  return NextResponse.json(apps.map((a) => a.toJSON()));
});
