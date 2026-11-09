const crypto = require('crypto');
const { saveBuffer, publicUrl } = require('../utils/storage');
const { PhotoHash, User } = require('../models');

// Perceptual-hash near-duplicate threshold (bits of a 64-bit Cloudinary phash).
// Lower = stricter. ~10 catches re-encoded / cropped reposts without flagging
// every beach selfie as a match.
const PERCEPTUAL_MAX_DISTANCE = 10;

// Hamming distance between two equal-length hex strings (count of differing bits).
function hammingHex(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

// True if this phash is perceptually close to ANY other user's photo (stolen /
// reposted image signal). ponytail: O(n) scan over all other phashes — fine at
// cold-start scale; add prefix bucketing / an LSH index if the table gets large.
async function hasPerceptualDupe(phash, userId) {
  if (!phash) return false;
  const rows = await PhotoHash.find({ user: { $ne: userId }, phash: { $ne: null } }).select('phash');
  return rows.some((r) => hammingHex(phash, r.phash) <= PERCEPTUAL_MAX_DISTANCE);
}

async function uploadPhoto(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided (field name must be "photo")' });
  }

  const userId = req.auth.id;
  const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');

  // Save first so we have the Cloudinary perceptual hash to compare against.
  // (Uploads were never blocked on a dup signal — it only flags for review —
  // so saving before the check doesn't change behavior.)
  const { ref, phash } = await saveBuffer(req.file.buffer, req.file.mimetype);

  // Catfish / fake-ring signal: this image already belongs to a DIFFERENT user,
  // either byte-for-byte (exact) or perceptually (re-encoded/cropped). We flag
  // the uploader for review rather than block (the signal can false-positive).
  const exactDupe = await PhotoHash.findOne({ hash, user: { $ne: userId } }).select('_id');
  const nearDupe = exactDupe ? false : await hasPerceptualDupe(phash, userId);
  if (exactDupe || nearDupe) {
    await User.updateOne(
      { _id: userId },
      {
        flaggedForReview: true,
        flagReason: exactDupe
          ? 'duplicate photo (matches another account)'
          : 'near-duplicate photo (perceptual match to another account)'
      }
    );
  }

  try {
    await PhotoHash.updateOne(
      { hash, user: userId },
      { $setOnInsert: { hash, user: userId }, $set: { phash } },
      { upsert: true }
    );
  } catch (err) {
    if (err.code !== 11000) throw err; // ignore concurrent duplicate inserts
  }

  return res.status(201).json({ url: publicUrl(req, ref), duplicate: Boolean(exactDupe || nearDupe) });
}

module.exports = { uploadPhoto };
