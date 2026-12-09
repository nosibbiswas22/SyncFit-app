import { NextResponse } from "next/server";
import Job from "@/models/Job";
import { withApi, readJson, requireString, parseSkills, validationError, escapeRegex } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

const today = () => new Date().toISOString().slice(0, 10);

// GET /api/v1/jobs?query=&type=&mode=&openOnly=true
export const GET = withApi(async (req) => {
  const sp = req.nextUrl.searchParams;
  const query = sp.get("query")?.trim();
  const type = sp.get("type")?.trim();
  const mode = sp.get("mode")?.trim();
  const openOnly = sp.get("openOnly") !== "false"; // default true

  const filter = {};
  if (query) {
    const rx = new RegExp(escapeRegex(query), "i");
    filter.$or = [{ title: rx }, { company: rx }, { skills: rx }];
  }
  if (type) filter.type = new RegExp(`^${escapeRegex(type)}$`, "i");
  if (mode) filter.mode = new RegExp(`^${escapeRegex(mode)}$`, "i");
  if (openOnly) filter.deadline = { $gte: today() };

  const jobs = await Job.find(filter).sort({ deadline: 1, createdAt: -1 }).limit(100);
  return NextResponse.json(jobs.map((j) => j.toJSON()));
});

export const POST = withApi(async (req) => {
  const { user } = await requireAuth(req);
  const body = await readJson(req);

  const deadline = requireString(body, "deadline", { max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(Date.parse(deadline))) {
    throw validationError("deadline must be an ISO date (YYYY-MM-DD)");
  }
  if (deadline < today()) throw validationError("deadline cannot be in the past");

  const job = await Job.create({
    ownerId: user._id, // from the session, never from the body
    title: requireString(body, "title", { max: 160 }),
    company: requireString(body, "company", { max: 160 }),
    mode: requireString(body, "mode", { max: 40 }),
    type: requireString(body, "type", { max: 40 }),
    hours: requireString(body, "hours", { max: 80, required: false }) ?? "",
    pay: requireString(body, "pay", { max: 80, required: false }) ?? "",
    shift: requireString(body, "shift", { max: 80, required: false }) ?? "",
    deadline,
    skills: parseSkills(body.skills) ?? [],
  });
  return NextResponse.json(job.toJSON(), { status: 201 });
});
