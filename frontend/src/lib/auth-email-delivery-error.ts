export function getAuthEmailDeliveryErrorMessage(cause: unknown, fallback: string): string {
  const message = cause instanceof Error ? cause.message : "";
  if (/error sending (?:magic link|confirmation|recovery) email|error sending email/i.test(message)) {
    return "Email delivery failed. In Supabase SMTP Settings, set Username to the Brevo SMTP Login (not the sender email) and Password to an active Brevo SMTP key. Verify the sender address in Brevo.";
  }
  if (/unauthorized ip address|unknown ip|unrecognized ip/i.test(message)) {
    return "Brevo blocked Supabase Auth's SMTP request by IP. Authorizing your laptop or ngrok IP will not fix it. Review Brevo → Settings → Security → Authorized IPs and SMTP blocking.";
  }
  return message || fallback;
}
