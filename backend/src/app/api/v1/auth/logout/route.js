import { NextResponse } from "next/server";
import Session from "@/models/Session";
import { withApi } from "@/lib/api";
import { requireAuth, clearSessionCookie } from "@/lib/auth";

export const POST = withApi(async (req) => {
  const { session } = await requireAuth(req);
  await Session.deleteOne({ _id: session._id });
  return clearSessionCookie(new NextResponse(null, { status: 204 }));
});
