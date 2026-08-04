const router = require('express').Router();
const pool = require('../config/db');
const { str } = require('../utils/validar');

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM areas ORDER BY id');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const nombre = str(req.body?.nombre, 60).toUpperCase();
    const icono = str(req.body?.icono, 8) || '🏠';
    if (!nombre) return res.status(400).json({ error: 'Nombre obligatorio' });

    await pool.query('INSERT INTO areas (nombre, icono) VALUES (?, ?)', [nombre, icono]);
    res.status(201).json({ ok: true });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Esa área ya existe' });
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM areas WHERE id = ?', [Number(req.params.id) || 0]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
