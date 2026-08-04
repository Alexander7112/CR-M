// Guarda imágenes base64 en disco con nombre aleatorio imprevisible
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });

const MAX_BYTES = (Number(process.env.MAX_PHOTO_MB) || 8) * 1024 * 1024;

function guardarBase64(dataUrl) {
  const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length === 0 || buf.length > MAX_BYTES) return null;
  const ext = m[1] === 'png' ? 'png' : 'jpg';
  const nombre = crypto.randomBytes(16).toString('hex') + '.' + ext;
  fs.writeFileSync(path.join(DIR, nombre), buf);
  return '/uploads/' + nombre;
}

module.exports = { guardarBase64, DIR };
