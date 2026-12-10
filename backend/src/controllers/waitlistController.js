// Public (no login) endpoint for the website's pre-launch waitlist.
const { WaitlistEntry } = require('../models');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /waitlist { email, source? }
async function joinWaitlist(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 120);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });

  const source = String(req.body.source || 'website').trim().slice(0, 40);
  // Upsert: signing up twice is a success, not an error, and never reveals who is already listed.
  await WaitlistEntry.updateOne({ email }, { $setOnInsert: { email, source } }, { upsert: true });
  return res.json({ ok: true });
}

module.exports = { joinWaitlist };
