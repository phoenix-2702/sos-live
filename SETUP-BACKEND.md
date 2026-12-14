# SAFEHER: connect cloud accounts and emergency notifications

## 1) Create the Supabase project
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor → New query**, paste `supabase/schema.sql`, and run it.
3. Open **Project Settings → API**. Copy the Project URL and anon/publishable key.
4. Copy `.env.example` to `.env.local` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Run `npm install` and `npm run dev` (or redeploy after setting the same variables in your host's environment settings).
6. Open `/signin`, create an account, and confirm your email if Supabase email confirmation is enabled. Then sign in.

The sign-in page uses Supabase Auth. Profile and trusted contacts sync to Supabase after sign-in; SOS alerts are inserted into `emergency_alerts`. Local browser storage remains as an offline/local fallback. Use a unique strong password and enable email confirmation.

## 2) Deploy automatic email/SMS alert function
Install the Supabase CLI, sign in, and link your project:
```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

### Email provider (Resend)
1. Verify a sender domain at https://resend.com/ and create an API key.
2. Configure secrets (use your own verified sender):
```bash
npx supabase secrets set RESEND_API_KEY=YOUR_RESEND_KEY ALERT_FROM_EMAIL="SAFEHER <alerts@your-verified-domain.com>"
```

### SMS provider (Twilio)
1. Create/configure a Twilio account and an approved sender/number suitable for the destination country. For India, check current DLT, sender ID, template and regulatory requirements with Twilio before enabling SMS; an arbitrary international number may not be permitted.
2. Set the credentials as server-side Supabase secrets:
```bash
npx supabase secrets set TWILIO_ACCOUNT_SID=YOUR_ACCOUNT_SID TWILIO_AUTH_TOKEN=YOUR_AUTH_TOKEN TWILIO_FROM_NUMBER=YOUR_APPROVED_SENDER
```

### Deploy
```bash
npx supabase functions deploy send-emergency-alert
```
The SOS screen calls this function only for a signed-in user after saving the alert. The function reads that user's saved contacts and sends through whichever provider secrets are configured. A provider accepting a request is not proof the recipient received/read it; test with consenting contacts and inspect provider delivery logs.

## 3) Deploy the web app
Set the two `VITE_` variables in your hosting provider's project environment (Preview and Production as needed), then deploy the updated source. Never add Twilio, Resend, or Supabase service-role secrets to browser environment variables or commit them to Git.

## Emergency and privacy limitations
- A web page cannot silently place a phone call. The person must use the dialer and confirm the call. In India, call **112** for immediate emergency assistance.
- Location requires browser permission, HTTPS and device support. A web page cannot promise offline location upload or continuous background tracking.
- Email/SMS sending requires active provider accounts, approved sender configuration, network access, and end-to-end testing. Do not depend on this app as the only emergency channel.
- Keep contact details accurate and obtain consent before adding people to emergency notifications.
