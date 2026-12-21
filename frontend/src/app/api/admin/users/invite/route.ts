import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/auth-validation";
// import { getAppOrigin } from "@/lib/app-origin";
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
      const { data: authUser, error: authUserError } = await admin.auth.admin.getUserById(existingProfile.auth_user_id);
      if (authUserError) {
        return NextResponse.json({ error: "Could not verify the existing account before resending its invitation." }, { status: 500 });
      }
      if (authUser.user?.email_confirmed_at) {
        return NextResponse.json({ error: "This email already has a confirmed FaceBridge account. Ask the user to reset their password from the sign-in page." }, { status: 409 });
      }
      // A pending invite can be sent again after its link expires or is scanned.
    }

    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { name },
      redirectTo: callbackUrl.toString(),
    });
    if (inviteError) {
      const isExistingAccount = /already registered|already been registered|user already exists/i.test(inviteError.message);
      const invalidRedirect = /redirect.*url|redirect_to|not allowed.*url/i.test(inviteError.message);
      const emailDeliveryFailure = /error sending invite email|email_address_not_authorized|smtp|email provider/i.test(
        `${inviteError.message} ${inviteError.code ?? ""}`,
      );
      return NextResponse.json({
        error: isExistingAccount
          ? "This email already has a FaceBridge sign-in account. Ask the user to use the password reset option instead."
          : invalidRedirect
            ? `Supabase rejected the invitation redirect. Add ${callbackUrl.origin} to Authentication → URL Configuration → Redirect URLs, then try again.`
            : emailDeliveryFailure
              ? "Supabase could not deliver the invitation email. Check Authentication → Emails → SMTP Settings and make sure the saved host, sender address, username, and password match your provider. Then check Supabase Auth Logs for the provider error. If custom SMTP is disabled, the built-in sender only emails members of your Supabase organization."
            : `Could not send the invitation. ${inviteError.message}`,
      }, { status: isExistingAccount ? 409 : emailDeliveryFailure ? 502 : 400 });
    }

    if (!inviteData.user?.id) {
      return NextResponse.json({ error: "Supabase did not return the invited account." }, { status: 502 });
    }

    // The auth.users trigger normally creates/links this row. Upsert also keeps
    // the directory consistent if the trigger was not installed in this project.
    const { data: user, error: profileError } = await admin
      .from("users")
      .upsert({ name, email, auth_user_id: inviteData.user.id }, { onConflict: "email" })
      .select(userColumns)
      .single();
    if (profileError) {
      return NextResponse.json({
        error: "The invitation email was sent, but FaceBridge could not link the user profile. Check the public.users table setup.",
      }, { status: 500 });
    }

    return NextResponse.json({ user, invitedEmail: email }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send this invitation. Try again." }, { status: 500 });
  }
}
