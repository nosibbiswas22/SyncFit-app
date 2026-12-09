import bcrypt from "bcryptjs";
import User from "@/models/User";
import { withApi, readJson, requireString, ApiError } from "@/lib/api";
import { createSession, authResponse } from "@/lib/auth";

export const POST = withApi(async (req) => {
  const body = await readJson(req);
  const email = requireString(body, "email").toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");

  return authResponse(user, await createSession(user));
});
