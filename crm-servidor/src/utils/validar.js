// Helpers de validación y saneado de entradas
function str(v, max = 255) {
  if (v === null || v === undefined) return '';
  return String(v).trim().slice(0, max);
}

function num(v, min = 0, max = 999999999) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}

function esEmail(v) {
  return v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function esBase64Imagen(v) {
  return typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(v);
}

module.exports = { str, num, esEmail, esBase64Imagen };
