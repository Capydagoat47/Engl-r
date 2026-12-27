import { createClient } from "@supabase/supabase-js";

type Action = "warn" | "ban" | "kick" | "promote";
type Role = "student" | "teacher" | "admin";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !publicKey || !secretKey) return Response.json({ error: "Moderation is not configured on the server." }, { status: 503 });

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Sign in as an admin to manage accounts." }, { status: 401 });
  const userClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user: caller }, error: authError } = await userClient.auth.getUser(token);
  if (authError || !caller) return Response.json({ error: "Your session is invalid. Sign in again." }, { status: 401 });

  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: callerProfile } = await admin.from("profiles").select("role").eq("id", caller.id).single();
  if (callerProfile?.role !== "admin" && callerProfile?.role !== "owner") return Response.json({ error: "Only an admin can manage accounts." }, { status: 403 });

  let body: { userId?: string; action?: Action; message?: string; role?: Role };
  try { body = await request.json() as typeof body; }
  catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!body.userId || !["warn", "ban", "kick", "promote"].includes(body.action ?? "")) return Response.json({ error: "Choose an account and a valid action." }, { status: 400 });
  const { data: target, error: targetError } = await admin.from("profiles").select("id, role").eq("id", body.userId).single();
  if (targetError || !target) return Response.json({ error: "Account not found." }, { status: 404 });
  if (target.role === "owner") return Response.json({ error: "The owner account cannot be moderated here." }, { status: 403 });

  if (body.action === "promote") {
    if (!body.role || !["student", "teacher", "admin"].includes(body.role)) return Response.json({ error: "Choose student, teacher, or admin." }, { status: 400 });
    const { error } = await admin.from("profiles").update({ role: body.role }).eq("id", body.userId);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true, role: body.role });
  }

  if (body.action === "ban") {
    const { error } = await admin.from("profiles").update({ account_status: "banned" }).eq("id", body.userId);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  const message = body.action === "kick" ? (body.message?.trim() || "An administrator asked you to sign out.") : body.message?.trim();
  if (!message) return Response.json({ error: "Write a warning message first." }, { status: 400 });
  const { error } = await admin.from("moderation_notices").insert({ user_id: body.userId, created_by: caller.id, kind: body.action === "kick" ? "kick" : "warning", message });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
