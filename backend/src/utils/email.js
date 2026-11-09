// Email delivery. Dev mode (AUTH_DEV_MODE !== 'false') sends nothing — the code
// is logged / returned in the API response (mirrors utils/sms.js). To go live:
// set AUTH_DEV_MODE=false, RESEND_API_KEY=<key>, and EMAIL_FROM to an address on
// a domain you've verified in Resend. Uses Node's built-in fetch — no SDK dep.
const DEV_MODE = process.env.AUTH_DEV_MODE !== 'false';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
// Resend's shared onboarding sender works for testing; swap for your own domain.
const EMAIL_FROM = process.env.EMAIL_FROM || 'Wovnn <onboarding@resend.dev>';

async function sendEmail(to, subject, body) {
  if (DEV_MODE) {
    console.log(`[email:dev] to=${to} subject="${subject}"\n${body}`);
    return;
  }
  if (!RESEND_API_KEY) {
    throw new Error('Email provider not configured. Set RESEND_API_KEY (+ EMAIL_FROM) or AUTH_DEV_MODE=true.');
  }
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: EMAIL_FROM, to, subject, text: body })
  });
  if (!resp.ok) {
    // Fail loudly so a real user's verification/reset email is never silently dropped.
    const detail = await resp.text().catch(() => '');
    throw new Error(`Resend send failed (${resp.status}): ${detail.slice(0, 300)}`);
  }
}

module.exports = { sendEmail, DEV_MODE };
