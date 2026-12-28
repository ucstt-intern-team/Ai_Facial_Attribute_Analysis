# FaceBridge authentication email flow

FaceBridge uses Supabase Auth for signup, email verification, password login, password recovery, and invitations. Supabase sends the messages through the custom Brevo SMTP server configured in the Supabase dashboard. The application does not call Brevo's email API directly.

## Message paths

| FaceBridge action | Supabase Auth operation | Supabase email template |
| --- | --- | --- |
| Create account | `signUp` | Confirm signup, with `{{ .Token }}` |
| Password login | Validate password, then `signInWithOtp` | Magic link or OTP, with `{{ .Token }}` |
| Face login second step | `signInWithOtp` | Magic link or OTP, with `{{ .Token }}` |
| Admin invites a directory user | `admin.inviteUserByEmail` | Invite user, with `{{ .ConfirmationURL }}` |
| Forgot password | `resetPasswordForEmail` | Reset password, with `{{ .ConfirmationURL }}` |

The signup and login codes are verified with Supabase Auth's `verifyOtp` method. Supabase owns code generation, expiry, and validation. The app keeps a short-lived signed cookie to require completion of the email step before opening workspace pages.

## Brevo SMTP values in Supabase

In Supabase Dashboard, open **Authentication → Emails → SMTP Settings**. Use the values shown in Brevo's SMTP settings.

| Supabase setting | Brevo value |
| --- | --- |
| Enable custom SMTP | On |
| Sender email | A verified sender in Brevo |
| Sender name | `FaceBridge` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | The Brevo SMTP login, usually ending in `@smtp-brevo.com` |
| Password | The Brevo SMTP key |

Save the settings. The SMTP key is used as the SMTP password. It is different from a Brevo API key. SMTP credentials are stored in Supabase and are not needed in `frontend/.env`.

## Supabase email templates

Open **Authentication → Emails → Templates**.

For **Confirm signup**, set the message body to include the code variable:

```html
<h2>Confirm your FaceBridge account</h2>
<p>Enter this code in the FaceBridge signup page:</p>
<p style="font-size:32px;font-weight:700;letter-spacing:8px">{{ .Token }}</p>
```

For **Magic link**, use the same code style:

```html
<h2>Your FaceBridge sign-in code</h2>
<p>Enter this code in FaceBridge to continue:</p>
<p style="font-size:32px;font-weight:700;letter-spacing:8px">{{ .Token }}</p>
```

For **Invite user**, keep the confirmation link variable:

```html
<h2>You are invited to FaceBridge</h2>
<p>Use this link to accept your invitation and create your password:</p>
<p><a href="{{ .ConfirmationURL }}">Accept invitation</a></p>
```

For **Reset password**, keep `{{ .ConfirmationURL }}` in the reset link. The code flow needs the `{{ .Token }}` variable in both Confirm signup and Magic link templates. The invitation and password reset flows need their confirmation URL.

## Auth settings to check

1. In **Authentication → Sign In / Providers → Email**, enable email confirmations so new accounts receive a signup message.
2. In **Authentication → URL Configuration**, allow both app hosts, for example `http://localhost:3000/**` and `https://utmost-purchase-aviation.ngrok-free.dev/**`.
3. Set `APP_BASE_URL` in `frontend/.env` to the host that invitation emails should open. Use the ngrok URL when inviting people who need to open the link from another device.
4. Restart the Next.js server after editing `frontend/.env`.

## Local environment

`frontend/.env` no longer needs `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, or `BREVO_SENDER_NAME` for auth messages. Supabase's SMTP configuration supplies the email transport and sender. `AUTH_OTP_SECRET` remains for signing the short-lived FaceBridge verification cookie.

The app no longer reads `auth_email_otp_challenges` for signup or login. If that table already exists in Supabase, this code leaves it untouched.
