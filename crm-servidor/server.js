require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

// ---- Validación de entorno: nada hardcodeado ----
const OBLIGATORIAS = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const v of OBLIGATORIAS) {
  if (!process.env[v]) {
    console.error('❌ Falta la variable de entorno ' + v + '. Copia .env.example a .env y rellénalo.');
    process.exit(1);
  }
}

// Si no hay JWT_SECRET, se genera uno fuerte y se persiste en .env
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(64).toString('hex');
  try {
    fs.appendFileSync(path.join(__dirname, '.env'),
      '\n# Generado automáticamente (no tocar)\nJWT_SECRET=' + process.env.JWT_SECRET + '\n');
    console.log('🔑 JWT_SECRET generado y guardado en .env');
  } catch { /* si no se puede escribir, las sesiones caducarán al reiniciar */ }
}

const { initDB } = require('./src/db/init');
const { requireAuth } = require('./src/middleware/auth');
const { DIR: UPLOADS_DIR } = require('./src/utils/fotos');

const app = express();
app.disable('x-powered-by');

// ---- Seguridad ----
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const origenes = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: origenes.length ? origenes : false }));
app.use(express.json({ limit: '25mb' }));

// Rate limit global suave para la API
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false
}));

// ---- Estáticos ----
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '1d', index: false }));
app.use(express.static(path.join(__dirname, 'public')));

// ---- Rutas ----
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/clientes', requireAuth, require('./src/routes/clientes'));
app.use('/api/presupuestos', requireAuth, require('./src/routes/presupuestos'));
app.use('/api/materiales', requireAuth, require('./src/routes/materiales'));
app.use('/api/areas', requireAuth, require('./src/routes/areas'));
app.use('/api/config', requireAuth, require('./src/routes/config'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Manejador de errores: nunca filtra detalles internos
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ---- Arranque ----
initDB()
  .then(() => {
    const port = Number(process.env.PORT) || 3000;
    app.listen(port, () => {
      console.log('🚀 CRM CR&M listo en http://localhost:' + port);
    });
  })
  .catch(err => {
    console.error('❌ No se pudo iniciar:', err.message);
    process.exit(1);
  });
