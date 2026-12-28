import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/auth-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const userColumns = "id,auth_user_id,name,email,role,face_enrolled_at,created_at";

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
      return NextResponse.json({ error: "Sign in as an administrator to invite users." }, { status: 401 });
    }

    const { data: actor, error: actorError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", actorId)
      .maybeSingle();
    if (actorError || actor?.role !== "admin") {
      return NextResponse.json({ error: "Only administrators can invite users." }, { status: 403 });
    }

    const body = await request.json().catch(() => null) as { name?: unknown; email?: unknown } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!name || name.length > 100 || email.length > 150 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: "Enter a name and a valid email address." }, { status: 400 });
    }

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!projectUrl || !serviceRoleKey) {
      return NextResponse.json({ error: "Server-side Supabase credentials are not configured." }, { status: 503 });
    }

    const admin = createClient(projectUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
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
      return NextResponse.json({ error: "Could not check whether this email is already linked to a user." }, { status: 500 });
    }
    if (existingProfile?.auth_user_id) {
      const { data: existingAuth, error: existingAuthError } = await admin.auth.admin.getUserById(existingProfile.auth_user_id);
      if (existingAuthError || !existingAuth.user) {
        return NextResponse.json({ error: "Could not verify the existing account before resending its invitation." }, { status: 500 });
      }
      if (existingAuth.user.email_confirmed_at) {
        return NextResponse.json({ error: "This email already has a confirmed FaceBridge account. Ask the user to reset their password from the sign-in page." }, { status: 409 });
      }
      await admin.auth.admin.updateUserById(existingAuth.user.id, { user_metadata: { ...existingAuth.user.user_metadata, name } });
    }

    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: callbackUrl.toString(),
      data: { name },
    });
    if (inviteError || !inviteData.user?.id) {
      console.error("Supabase could not send the FaceBridge invitation:", inviteError?.code, inviteError?.message);
      const duplicate = /already registered|already been registered|user already exists/i.test(inviteError?.message || "");
      return NextResponse.json({
        error: duplicate
          ? "This email already has a FaceBridge sign-in account. Ask the user to use the password reset option instead."
          : "Supabase could not send the invitation. Check Authentication → Emails → SMTP Settings and verify the Brevo SMTP configuration.",
      }, { status: duplicate ? 409 : 502 });
    }
    const authUserId = inviteData.user.id;

    // The auth.users trigger normally creates/links this row. Upsert also keeps
    // the directory consistent if the trigger was not installed in this project.
    const { data: user, error: profileError } = await admin
      .from("users")
      .upsert({ name, email, auth_user_id: authUserId }, { onConflict: "email" })
      .select(userColumns)
      .single();
    if (profileError) {
      return NextResponse.json({
        error: "The invitation email was sent, but FaceBridge could not link the user profile. Check the public.users table setup.",
      }, { status: 500 });
    }

    return NextResponse.json({ user: { ...user, invite_status: "pending" }, invitedEmail: email, invite_status: "pending" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send this invitation. Try again." }, { status: 500 });
  }
}
