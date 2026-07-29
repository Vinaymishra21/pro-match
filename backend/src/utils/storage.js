// Storage provider abstraction. Uses Cloudinary when CLOUDINARY_URL is set
// (persistent — survives redeploys), otherwise falls back to local disk (dev).
// Callers (uploadController) are untouched: saveBuffer() returns a "ref" and
// publicUrl() turns it into a client URL.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const PUBLIC_PATH = '/uploads';

// The SDK auto-configures from the CLOUDINARY_URL env var
// (cloudinary://<api_key>:<api_secret>@<cloud_name>). Present = use Cloudinary.
const USE_CLOUDINARY = Boolean(process.env.CLOUDINARY_URL);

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
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'wovnn', resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });
}

// Stores an image buffer and returns a ref: a full Cloudinary URL, or a local
// filename. ponytail: no server-side resize yet — add Cloudinary transform
// options here if bandwidth/cost matters.
async function saveBuffer(buffer, mime) {
  if (USE_CLOUDINARY) {
    return uploadToCloudinary(buffer);
  }
  ensureUploadDir();
  const filename = `${crypto.randomBytes(16).toString('hex')}${extFromMime(mime)}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return filename;
}

module.exports = { UPLOAD_DIR, PUBLIC_PATH, ensureUploadDir, publicUrl, saveBuffer };
