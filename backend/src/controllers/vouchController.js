// Friend vouches: a user shares a public link; friends (no account needed)
// answer one prompt about them; the user approves what appears on the profile.
const crypto = require('crypto');
const { User, Vouch } = require('../models');
const { scanText } = require('../utils/contentFilter');

const MAX_SHOWN = 3; // approved vouches on a profile
const MAX_PENDING = 20; // stop a link being flooded

const PROMPTS = [
  'What {name} is quietly brilliant at',
  'You know {name} likes you when…',
  'My favourite story about {name}',
  '{name} at work, in one sentence',
  'Why {name} would be a wonderful partner'
];
const RELATIONS = ['Friend', 'Colleague', 'Sibling', 'Cousin', 'Flatmate', 'Classmate'];

const firstName = (u) => String(u.name || 'them').trim().split(/\s+/)[0];
const fill = (prompt, u) => prompt.replace('{name}', firstName(u));
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const baseUrl = (req) => process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;

async function ensureCode(user) {
  if (user.vouchCode) return user.vouchCode;
  for (let i = 0; i < 5; i += 1) {
    const code = crypto.randomBytes(6).toString('base64url');
    // eslint-disable-next-line no-await-in-loop
    const taken = await User.exists({ vouchCode: code });
    if (!taken) {
      user.vouchCode = code;
      // eslint-disable-next-line no-await-in-loop
      await user.save();
      return code;
    }
  }
  throw new Error('Could not create a vouch link');
}

// GET /vouches/me — my link + every vouch I've received (newest first).
async function getMine(req, res) {
  const me = await User.findById(req.auth.id);
  if (!me) return res.status(404).json({ message: 'User not found' });
  const code = await ensureCode(me);
  const vouches = await Vouch.find({ userId: me.id }).sort({ createdAt: -1 }).limit(50).lean();
  return res.json({
    link: `${baseUrl(req)}/v/${code}`,
    maxShown: MAX_SHOWN,
    vouches: vouches.map((v) => ({
      id: String(v._id),
      friendName: v.friendName,
      relation: v.relation,
      prompt: v.prompt,
      answer: v.answer,
      status: v.status,
      createdAt: v.createdAt
    }))
  });
}

// PATCH /vouches/:id { status: 'approved' | 'hidden' } — moderates one vouch and
// keeps the profile's embedded `vouches` (what others see) in step.
async function review(req, res) {
  const status = req.body.status;
  if (!['approved', 'hidden'].includes(status)) {
    return res.status(400).json({ message: 'status must be approved or hidden' });
  }
  const vouch = await Vouch.findOne({ _id: req.params.id, userId: req.auth.id });
  if (!vouch) return res.status(404).json({ message: 'Vouch not found' });
  const me = await User.findById(req.auth.id);

  const shown = me.vouches.filter((v) => String(v.vouchId) !== String(vouch._id));
  if (status === 'approved') {
    if (shown.length >= MAX_SHOWN) {
      return res.status(409).json({
        message: `You can show up to ${MAX_SHOWN} vouches. Hide one first.`,
        code: 'VOUCH_LIMIT'
      });
    }
    shown.push({
      vouchId: vouch._id,
      friendName: vouch.friendName,
      relation: vouch.relation,
      prompt: vouch.prompt,
      answer: vouch.answer
    });
  }
  me.vouches = shown;
  vouch.status = status;
  await Promise.all([vouch.save(), me.save()]);
  return res.json({ ok: true, status, shown: me.vouches.length });
}

function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${esc(title)} · Wovnn</title>
<style>
  *{box-sizing:border-box} body{margin:0;background:#F7F3ED;color:#1A1420;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.55}
  main{max-width:520px;margin:0 auto;padding:40px 22px 64px}
  .mark{font-family:Georgia,"Times New Roman",serif;font-size:22px;letter-spacing:.5px}
  .rule{width:44px;height:1px;background:#C49B57;margin:18px 0 26px}
  h1{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:30px;line-height:1.2;margin:0 0 10px}
  p.lead{color:rgba(26,20,32,.66);margin:0 0 26px}
  label{display:block;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#8A6424;margin:20px 0 8px}
  input,select,textarea{width:100%;font:inherit;font-size:16px;color:#1A1420;background:#FFFDF9;border:1px solid rgba(26,20,32,.14);
  border-radius:14px;padding:13px 14px;outline:none} textarea{min-height:130px;resize:vertical}
  input:focus,select:focus,textarea:focus{border-color:#1A1420}
  button{margin-top:28px;width:100%;border:0;border-radius:999px;background:#1A1420;color:#F7F3ED;font:inherit;font-weight:700;font-size:16px;padding:16px}
  .fine{font-size:13px;color:rgba(26,20,32,.55);margin-top:16px;text-align:center}
  .err{background:rgba(180,35,53,.08);color:#B42335;border-radius:12px;padding:12px 14px;margin-bottom:8px}
</style></head><body><main><div class="mark">Wovnn</div><div class="rule"></div>${body}</main></body></html>`;
}

function formHtml(user, error = '', values = {}) {
  const name = esc(firstName(user));
  const opts = (list, sel, map = (x) => x) =>
    list.map((x) => `<option value="${esc(x)}"${x === sel ? ' selected' : ''}>${esc(map(x))}</option>`).join('');
  return page(
    `Write about ${firstName(user)}`,
    `<h1>Tell people about ${name}</h1>
<p class="lead">${name} is on Wovnn and asked you to answer one question about them. They'll see it first and choose whether it goes on their profile.</p>
${error ? `<div class="err">${esc(error)}</div>` : ''}
<form method="post">
  <label for="friendName">Your first name</label>
  <input id="friendName" name="friendName" maxlength="40" required value="${esc(values.friendName || '')}" />
  <label for="relation">You are their</label>
  <select id="relation" name="relation">${opts(RELATIONS, values.relation)}</select>
  <label for="prompt">Question</label>
  <select id="prompt" name="prompt">${opts(PROMPTS, values.prompt, (p) => fill(p, user))}</select>
  <label for="answer">Your answer</label>
  <textarea id="answer" name="answer" maxlength="300" required>${esc(values.answer || '')}</textarea>
  <button type="submit">Send to ${name}</button>
</form>
<p class="fine">Only ${name} sees this until they approve it.</p>`
  );
}

// GET /v/:code — the public form.
async function publicForm(req, res) {
  const user = await User.findOne({ vouchCode: req.params.code }).select('name');
  if (!user) return res.status(404).send(page('Link not found', '<h1>This link has expired</h1><p class="lead">Ask your friend to share a new one from the Wovnn app.</p>'));
  return res.send(formHtml(user));
}

// POST /v/:code — a friend submits (urlencoded form).
async function publicSubmit(req, res) {
  const user = await User.findOne({ vouchCode: req.params.code }).select('name');
  if (!user) return res.status(404).send(page('Link not found', '<h1>This link has expired</h1>'));

  const values = {
    friendName: String(req.body.friendName || '').trim().slice(0, 40),
    relation: RELATIONS.includes(req.body.relation) ? req.body.relation : 'Friend',
    prompt: PROMPTS.includes(req.body.prompt) ? req.body.prompt : PROMPTS[0],
    answer: String(req.body.answer || '').trim().slice(0, 300)
  };
  if (!values.friendName || values.answer.length < 10) {
    return res.status(400).send(formHtml(user, 'Please add your name and an answer of at least a sentence.', values));
  }
  if (!scanText(values.answer).clean || !scanText(values.friendName).clean) {
    return res.status(400).send(formHtml(user, 'Please keep it kind, and leave out contact details or links.', values));
  }
  const pending = await Vouch.countDocuments({ userId: user.id, status: 'pending' });
  if (pending >= MAX_PENDING) {
    return res.status(429).send(page('Thanks', `<h1>${esc(firstName(user))} has plenty to read</h1><p class="lead">Try again in a little while.</p>`));
  }

  await Vouch.create({ userId: user.id, ...values, prompt: fill(values.prompt, user) });
  return res.send(
    page(
      'Sent',
      `<h1>Sent to ${esc(firstName(user))}</h1><p class="lead">Thank you. They'll see your words in the app and decide whether to add them to their profile.</p>`
    )
  );
}

module.exports = { getMine, review, publicForm, publicSubmit, PROMPTS, RELATIONS };
