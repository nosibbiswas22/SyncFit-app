import { NextResponse } from "next/server";
import { withApi, readJson, requireString, parseSkills } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const GET = withApi(async (req) => {
  const { user } = await requireAuth(req);
  return NextResponse.json(user.toJSON());
});

export const PATCH = withApi(async (req) => {
  const { user } = await requireAuth(req);
  const body = await readJson(req);

  const fullName = requireString(body, "fullName", { max: 120, required: false });
  if (fullName !== undefined) user.fullName = fullName;
  for (const [field, max] of [["professionalTitle", 120], ["university", 160], ["department", 160], ["bio", 2000]]) {
    if (body[field] !== undefined) user[field] = requireString(body, field, { max, required: false }) ?? "";
  }
  const skills = parseSkills(body.skills);
  if (skills !== undefined) user.skills = skills;

  await user.save();
  return NextResponse.json(user.toJSON());
});
