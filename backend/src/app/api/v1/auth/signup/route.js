import bcrypt from "bcryptjs";
import User from "@/models/User";
import { withApi, readJson, requireString, validationError, conflict } from "@/lib/api";
import { createSession, authResponse } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = withApi(async (req) => {
  const body = await readJson(req);
  const fullName = requireString(body, "fullName", { max: 120 });
  const email = requireString(body, "email", { max: 254 }).toLowerCase();
  const password = body.password;

  if (!EMAIL_RE.test(email)) throw validationError("email is not valid");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw validationError("password must be 8-128 characters");
  }
  if (await User.exists({ email })) throw conflict("An account with this email already exists");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ fullName, email, passwordHash });
  return authResponse(user, await createSession(user), 201);
});
