// Storage provider abstraction. Uses Cloudinary when CLOUDINARY_URL is set
// (persistent — survives redeploys), otherwise falls back to local disk (dev).
// Callers (uploadController) are untouched: saveBuffer() returns a "ref" and
// publicUrl() turns it into a client URL.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const PUBLIC_PATH = '/uploads';

// The SDK auto-configures from CLOUDINARY_URL
// (cloudinary://<api_key>:<api_secret>@<cloud_name>). We require the protocol so
// a malformed value falls back to disk instead of crashing the whole API — the
// cloudinary package validates (and throws) eagerly on require.
const USE_CLOUDINARY = /^cloudinary:\/\//i.test(process.env.CLOUDINARY_URL || '');
if (process.env.CLOUDINARY_URL && !USE_CLOUDINARY) {
  console.warn("[storage] CLOUDINARY_URL is set but doesn't start with 'cloudinary://' — ignoring it, using local disk.");
}

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

// Builds a client-usable URL. Cloudinary refs are already absolute https URLs
// (returned as-is); local refs are a filename joined onto PUBLIC_BASE_URL (or the
// request host — Android emulator can't reach "localhost").
function publicUrl(req, ref) {
  if (/^https?:\/\//i.test(ref)) return ref;
  const base = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${base}${PUBLIC_PATH}/${ref}`;
}

function extFromMime(mime) {
  const map = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
  return map[mime] || '.jpg';
}

function uploadToCloudinary(buffer) {
  // Lazy require: the cloudinary package validates CLOUDINARY_URL on import, so
  // we only touch it once we've confirmed the protocol is valid (above). A bad
  // value now fails the single upload, not the whole server's boot.
  const cloudinary = require('cloudinary').v2;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      // phash:true asks Cloudinary for a perceptual hash so we can catch
      // re-encoded / cropped stolen photos, not just byte-identical ones.
      // The incoming transformation stores at most 1440px at auto quality, so
      // every card/avatar downloads ~200 KB instead of a multi-MB camera original.
      {
        folder: 'wovnn',
        resource_type: 'image',
        phash: true,
        transformation: [{ width: 1440, height: 1440, crop: 'limit', quality: 'auto:good' }]
      },
      (err, result) => (err ? reject(err) : resolve({ ref: result.secure_url, phash: result.phash || null }))
    );
    stream.end(buffer);
  });
}

// Stores an image buffer and returns { ref, phash }: ref is a full Cloudinary
// URL or a local filename; phash is the perceptual hash (Cloudinary only — null
// on local disk, which has no image lib). Cloudinary uploads are resized on
// ingest (above); local-disk dev uploads are stored as-is.
async function saveBuffer(buffer, mime) {
  if (USE_CLOUDINARY) {
    return uploadToCloudinary(buffer);
  }
  ensureUploadDir();
  const filename = `${crypto.randomBytes(16).toString('hex')}${extFromMime(mime)}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return { ref: filename, phash: null };
}

module.exports = { UPLOAD_DIR, PUBLIC_PATH, ensureUploadDir, publicUrl, saveBuffer };
