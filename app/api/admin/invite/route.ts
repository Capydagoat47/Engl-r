import { createClient } from "@supabase/supabase-js";

type Role = "student" | "teacher";

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return Response.json({ error: "Account invitations are not configured on the server." }, { status: 503 });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Sign in as an admin to invite accounts." }, { status: 401 });

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user: caller }, error: authError } = await userClient.auth.getUser(token);
  if (authError || !caller) return Response.json({ error: "Your session is invalid. Sign in again." }, { status: 401 });

  const { data: callerProfile } = await userClient
    .from("profiles")
    .select("role")
    .eq("id", caller.id)
    .single();
  if (callerProfile?.role !== "admin" && callerProfile?.role !== "owner") {
    return Response.json({ error: "Only an admin can create accounts." }, { status: 403 });
  }

  let body: { name?: string; email?: string; role?: Role };
  try { body = await request.json() as typeof body; }
  catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const role = body.role;
  if (!name || !email || (role !== "student" && role !== "teacher")) {
    return Response.json({ error: "Provide a name, valid email, and student or teacher role." }, { status: 400 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: name },
  });
  if (inviteError || !invited.user) {
    return Response.json({ error: inviteError?.message ?? "Could not invite this account." }, { status: 400 });
  }

  const { error: profileError } = await adminClient
    .from("profiles")
    .update({ full_name: name, role })
    .eq("id", invited.user.id);
  if (profileError) return Response.json({ error: "The invitation was sent, but the account role could not be saved." }, { status: 500 });

  return Response.json({ id: invited.user.id, name, email, role });
}
