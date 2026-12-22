// =====================================================================
// Supabase Edge Function: teacher-reset-password (v3.0.0 Phase 6)
// Allows authenticated teachers (verified via public.profiles.role)
// to reset a student's password without deleting progress or scores.
// NEVER hardcodes service_role key — reads SUPABASE_SERVICE_ROLE_KEY
// from Supabase Edge Function runtime secrets.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2.99.3";

const ALLOWED_ORIGINS = new Set([
  "https://chanakansa2544-byte.github.io",
  "http://127.0.0.1:8080",
  "http://localhost:8080",
]);

const STUDENT_CODE_RE = /^[A-Za-z0-9]{3,20}$/;

function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://chanakansa2544-byte.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function jsonResp(req: Request, status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: corsHeadersFor(req),
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeadersFor(req) });
  }

  if (req.method !== "POST") {
    return jsonResp(req, 405, { error: "method_not_allowed" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResp(req, 500, { error: "server_misconfigured" });
  }

  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResp(req, 401, { error: "missing_authorization" });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return jsonResp(req, 401, { error: "invalid_token" });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1) Verify caller JWT
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  const caller = userData?.user;
  if (userErr || !caller?.id) {
    return jsonResp(req, 401, { error: "unauthorized" });
  }

  // 2) Verify caller role === 'teacher' in DB
  const { data: callerProfile, error: profErr } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", caller.id)
    .single();

  if (profErr || callerProfile?.role !== "teacher") {
    return jsonResp(req, 403, { error: "forbidden_teacher_only" });
  }

  // 3) Parse and validate input
  let body: { student_code?: unknown; new_password?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResp(req, 400, { error: "invalid_json" });
  }

  const studentCode = String(body?.student_code ?? "").trim();
  const newPassword = String(body?.new_password ?? "");

  if (!STUDENT_CODE_RE.test(studentCode)) {
    return jsonResp(req, 400, { error: "invalid_student_code" });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return jsonResp(req, 400, { error: "invalid_password_length" });
  }

  // 4) Lookup target student in roster
  const { data: targetRow, error: rosterErr } = await supabaseAdmin
    .from("roster")
    .select("student_code, role, claimed_by")
    .ilike("student_code", studentCode)
    .maybeSingle();

  if (rosterErr || !targetRow) {
    return jsonResp(req, 404, { error: "student_not_found" });
  }
  if (targetRow.role !== "student") {
    return jsonResp(req, 403, { error: "cannot_reset_non_student" });
  }
  if (!targetRow.claimed_by) {
    return jsonResp(req, 400, { error: "student_not_claimed" });
  }
  if (targetRow.claimed_by === caller.id) {
    return jsonResp(req, 403, { error: "cannot_reset_self" });
  }

  // Double check target profile role is student
  const { data: targetProfile } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", targetRow.claimed_by)
    .maybeSingle();

  if (targetProfile && targetProfile.role !== "student") {
    return jsonResp(req, 403, { error: "cannot_reset_non_student" });
  }

  // 5) Update Auth credentials ONLY (progress & scores remain untouched)
  const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(
    targetRow.claimed_by,
    { password: newPassword },
  );
  if (updateErr) {
    return jsonResp(req, 500, { error: "password_update_failed" });
  }

  // 6) Record audit log (NEVER store passwords)
  await supabaseAdmin.from("password_reset_logs").insert({
    teacher_id: caller.id,
    student_code: targetRow.student_code,
    target_user_id: targetRow.claimed_by,
  });

  return jsonResp(req, 200, {
    ok: true,
    student_code: targetRow.student_code,
  });
});
