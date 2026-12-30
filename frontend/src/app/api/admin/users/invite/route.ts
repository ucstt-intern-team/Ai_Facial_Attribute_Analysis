import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/auth-validation";
import { validateStudentFields } from "@/lib/student-record-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const userColumns = "id,auth_user_id,name,email,role,major,academic_year,roll_no,gender,face_enrolled_at,created_at";

function getAppOrigin(request: Request) {
  const configuredUrl = process.env.APP_BASE_URL
    || process.env.NEXT_PUBLIC_APP_URL;
  if (configuredUrl) return new URL(configuredUrl).origin;

  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host");
  if (!host) return requestUrl.origin;

  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProtocol === "http" || forwardedProtocol === "https"
    ? forwardedProtocol
    : requestUrl.protocol.slice(0, -1);
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return requestUrl.origin;
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const actorId = claimsData?.claims?.sub;
    if (claimsError || typeof actorId !== "string") {
      return NextResponse.json({ error: "Sign in with a student affairs account to invite students." }, { status: 401 });
    }

    const { data: actor, error: actorError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", actorId)
      .maybeSingle();
    if (actorError || actor?.role !== "student_affairs") {
      return NextResponse.json({ error: "Only student affairs staff can invite students." }, { status: 403 });
    }

    const body = await request.json().catch(() => null) as {
      name?: unknown;
      email?: unknown;
      major?: unknown;
      academic_year?: unknown;
      roll_no?: unknown;
      gender?: unknown;
    } | null;
    const name = typeof body?.name === "string" ? body.name : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const major = body?.major === "CS" || body?.major === "CT" ? body.major : "";
    const academicYear = typeof body?.academic_year === "string" ? body.academic_year.trim() : "";
    const rollNo = typeof body?.roll_no === "string" ? body.roll_no.trim().toUpperCase() : "";
    const gender = body?.gender === "male" || body?.gender === "female" ? body.gender : "";
    const academicYearMatch = /^(\d{4})-(\d{4})$/.exec(academicYear);
    const rollMatch = /^STU\((\d{2})-(\d{2})\)-\d{3}$/.exec(rollNo);
    const yearsAgree = Boolean(academicYearMatch && rollMatch
      && academicYearMatch[1].slice(-2) === rollMatch[1]
      && academicYearMatch[2].slice(-2) === rollMatch[2]
      && Number(academicYearMatch[2]) === Number(academicYearMatch[1]) + 1);
    if (!name || name.length > 100 || email.length > 150 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: "Enter a name and a valid email address." }, { status: 400 });
    }
    const fieldErrors = validateStudentFields({ name, academic_year: academicYear, roll_no: rollNo }, true);
    if (Object.keys(fieldErrors).length) return NextResponse.json({ error: Object.values(fieldErrors)[0], fieldErrors }, { status: 400 });
    if (!major || !academicYearMatch || !rollMatch || !yearsAgree || !gender) {
      return NextResponse.json({ error: "Choose CS or CT, enter a consecutive academic year like 2022-2023, use a matching roll number like STU(22-23)-065, and choose a gender." }, { status: 400 });
    }

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!projectUrl || !serviceRoleKey) {
      return NextResponse.json({ error: "Server-side Supabase credentials are not configured." }, { status: 503 });
    }

    const admin = createClient(projectUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: rollOwner, error: rollLookupError } = await admin
      .from("users")
      .select("email")
      .eq("roll_no", rollNo)
      .maybeSingle();
    if (rollLookupError) {
      return NextResponse.json({ error: "Could not check whether that roll number is already assigned." }, { status: 500 });
    }
    if (rollOwner && rollOwner.email.toLowerCase() !== email) {
      return NextResponse.json({ error: "That roll number is already assigned to another student." }, { status: 409 });
    }
    const appOrigin = getAppOrigin(request);
    const callbackUrl = new URL("/auth/confirm", appOrigin);
    callbackUrl.searchParams.set("next", "/reset-password?flow=invite");
    callbackUrl.searchParams.set("type", "invite");

    const { data: existingProfile, error: existingProfileError } = await admin
      .from("users")
      .select("auth_user_id")
      .eq("email", email)
      .maybeSingle();
    if (existingProfileError) {
      return NextResponse.json({ error: "Could not check whether this email is already linked to a student record." }, { status: 500 });
    }
    if (existingProfile?.auth_user_id) {
      const { data: existingAuth, error: existingAuthError } = await admin.auth.admin.getUserById(existingProfile.auth_user_id);
      if (existingAuthError || !existingAuth.user) {
        return NextResponse.json({ error: "Could not verify the existing account before resending its invitation." }, { status: 500 });
      }
      if (existingAuth.user.email_confirmed_at) {
        return NextResponse.json({ error: "This email already has a confirmed SSRS account. Ask the student to reset their password from the sign-in page." }, { status: 409 });
      }
      await admin.auth.admin.updateUserById(existingAuth.user.id, {
        user_metadata: { ...existingAuth.user.user_metadata, name, major, academic_year: academicYear, roll_no: rollNo, gender },
      });
    }

    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: callbackUrl.toString(),
      data: { name, major, academic_year: academicYear, roll_no: rollNo, gender },
    });
    if (inviteError || !inviteData.user?.id) {
      console.error("Supabase could not send the student invitation:", inviteError?.code, inviteError?.message);
      const duplicate = /already registered|already been registered|user already exists/i.test(inviteError?.message || "");
      return NextResponse.json({
        error: duplicate
          ? "This email already has a SSRS sign-in account. Ask the student to use the password reset option instead."
          : "Supabase could not send the invitation. Check Authentication → Emails → SMTP Settings and verify the Brevo SMTP configuration.",
      }, { status: duplicate ? 409 : 502 });
    }
    const authUserId = inviteData.user.id;

    // The auth.users trigger normally creates/links this row. Upsert also keeps
    // the directory consistent if the trigger was not installed in this project.
    const { data: user, error: profileError } = await admin
      .from("users")
      .upsert({ name, email, auth_user_id: authUserId, major, academic_year: academicYear, roll_no: rollNo, gender }, { onConflict: "email" })
      .select(userColumns)
      .single();
    if (profileError) {
      return NextResponse.json({
        error: "The invitation email was sent, but SSRS could not link the student record. Check the public.users table setup.",
      }, { status: 500 });
    }

    return NextResponse.json({ user: { ...user, invite_status: "pending" }, invitedEmail: email, invite_status: "pending" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send this invitation. Try again." }, { status: 500 });
  }
}
