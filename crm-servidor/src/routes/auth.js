const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

// Máximo 10 intentos de login por IP cada 15 minutos
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos.' }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const pin = String(req.body?.pin || '').trim();
    if (!pin || pin.length > 20) return res.status(400).json({ error: 'PIN inválido' });

    const [rows] = await pool.query('SELECT * FROM usuarios LIMIT 1');
    if (rows.length === 0 || !bcrypt.compareSync(pin, rows[0].pin_hash)) {
      return res.status(401).json({ error: 'PIN incorrecto' });
    }

    const token = jwt.sign(
      { uid: rows[0].id, nombre: rows[0].nombre },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '8h' }
    );

    res.json({ token, nombre: rows[0].nombre });
  } catch (e) {
    next(e);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ nombre: req.user.nombre });
});

router.post('/cambiar-pin', requireAuth, async (req, res, next) => {
  try {
    const actual = String(req.body?.pinActual || '');
    const nuevo = String(req.body?.pinNuevo || '');

    if (!/^\d{4,8}$/.test(nuevo)) {
      return res.status(400).json({ error: 'El PIN nuevo debe tener de 4 a 8 dígitos' });
    }

    const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.user.uid]);
    if (rows.length === 0 || !bcrypt.compareSync(actual, rows[0].pin_hash)) {
      return res.status(400).json({ error: 'El PIN actual no es correcto' });
    }

    await pool.query('UPDATE usuarios SET pin_hash = ? WHERE id = ?', [bcrypt.hashSync(nuevo, 10), req.user.uid]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
