import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const userColumns = "id,auth_user_id,name,email,role,major,academic_year,roll_no,gender,face_enrolled_at,created_at";

async function requireStudentAffairs() {
  const supabase = await createServerSupabaseClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const actorId = claimsData?.claims?.sub;
  if (claimsError || typeof actorId !== "string") return { error: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }) };
  const { data: actorProfile, error } = await supabase.from("users").select("role").eq("auth_user_id", actorId).maybeSingle();
  if (error || actorProfile?.role !== "student_affairs") return { error: NextResponse.json({ error: "Student affairs access is required." }, { status: 403 }) };
  return { actorId };
}

export async function PATCH(request: Request, context: { params: Promise<{ authUserId: string }> }) {
  try {
    const { authUserId } = await context.params;
    const actor = await requireStudentAffairs();
    if ("error" in actor) return actor.error;
    const body = await request.json().catch(() => null) as {
      name?: unknown; major?: unknown; academic_year?: unknown; roll_no?: unknown; gender?: unknown;
    } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const major = body?.major === null || body?.major === "" ? null : body?.major === "CS" || body?.major === "CT" ? body.major : undefined;
    const academicYear = typeof body?.academic_year === "string" ? body.academic_year.trim() || null : body?.academic_year === null ? null : undefined;
    const rollNo = typeof body?.roll_no === "string" ? body.roll_no.trim().toUpperCase() || null : body?.roll_no === null ? null : undefined;
    const gender = body?.gender === null || body?.gender === "" ? null : body?.gender === "male" || body?.gender === "female" ? body.gender : undefined;
    if (!name || name.length > 100 || major === undefined || academicYear === undefined || rollNo === undefined || gender === undefined) {
      return NextResponse.json({ error: "Enter a valid name and student record values." }, { status: 400 });
    }
    const academicMatch = academicYear ? /^(\d{4})-(\d{4})$/.exec(academicYear) : null;
    const rollMatch = rollNo ? /^STU\((\d{2})-(\d{2})\)-\d{3}$/.exec(rollNo) : null;
    if ((academicYear && !academicMatch) || (rollNo && !rollMatch)
      || (academicMatch && Number(academicMatch[2]) !== Number(academicMatch[1]) + 1)
      || (academicMatch && rollMatch && (academicMatch[1].slice(-2) !== rollMatch[1] || academicMatch[2].slice(-2) !== rollMatch[2]))) {
      return NextResponse.json({ error: "Use a consecutive academic year like 2022-2023 and a matching roll number like STU(22-23)-065." }, { status: 400 });
    }

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!projectUrl || !serviceKey) return NextResponse.json({ error: "Server-side Supabase credentials are not configured." }, { status: 503 });
    const adminClient = createClient(projectUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const query = adminClient.from("users").update({ name, major, academic_year: academicYear, roll_no: rollNo, gender });
    const { data, error } = await (/^[0-9a-f-]{36}$/i.test(authUserId)
      ? query.eq("auth_user_id", authUserId)
      : /^\d+$/.test(authUserId) ? query.eq("id", Number(authUserId)) : query.eq("id", -1))
      .select(userColumns).single();
    if (error?.code === "23505") return NextResponse.json({ error: "That roll number is already assigned to another student." }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ user: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the student record.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ authUserId: string }> }) {
  try {
    const { authUserId } = await context.params;
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const actorId = claimsData?.claims?.sub;
    if (claimsError || !actorId) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });

    const { data: actorProfile, error: actorError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", actorId)
      .single();
    if (actorError || actorProfile.role !== "student_affairs") return NextResponse.json({ error: "Student Affairs access is required." }, { status: 403 });
    if (actorId === authUserId) return NextResponse.json({ error: "You cannot delete the account you are currently using." }, { status: 409 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "Add the server-only service key to .env." }, { status: 503 });

    const { data: targetProfile, error: targetError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", authUserId)
      .single();
    if (targetError) return NextResponse.json({ error: "The account profile was not found." }, { status: 404 });

    if (targetProfile.role === "student_affairs") {
      const { count, error: countError } = await supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "student_affairs");
      if (countError) return NextResponse.json({ error: "Could not verify Student Affairs access before deletion." }, { status: 500 });
      if ((count ?? 0) <= 1) return NextResponse.json({ error: "The last Student Affairs account cannot be deleted." }, { status: 409 });
    }

    const adminClient = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(authUserId);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
