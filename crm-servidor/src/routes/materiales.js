const router = require('express').Router();
const pool = require('../config/db');
const { str, num } = require('../utils/validar');

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM materiales ORDER BY categoria, nombre');
    const grouped = {};
    for (const m of rows) {
      if (!grouped[m.categoria]) grouped[m.categoria] = [];
      grouped[m.categoria].push({
        id: m.id,
        nombre: m.nombre,
        precio: Number(m.precio),
        unidad: m.unidad
      });
    }
    res.json(grouped);
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const categoria = str(b.categoria, 60);
    const nombre = str(b.nombre, 120);
    if (!categoria || !nombre) return res.status(400).json({ error: 'Categoría y nombre obligatorios' });

    await pool.query(
      `INSERT INTO materiales (categoria, nombre, precio, unidad) 
       VALUES (?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE precio = VALUES(precio), unidad = VALUES(unidad)`,
      [categoria, nombre, num(b.precio), str(b.unidad, 20) || 'ud']
    );
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Importación masiva (hasta 2000 filas)
router.post('/bulk', async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 2000) : [];
    let ok = 0;
    for (const it of items) {
      const categoria = str(it.categoria, 60);
      const nombre = str(it.nombre, 120);
      if (!categoria || !nombre) continue;
      await pool.query(
        `INSERT INTO materiales (categoria, nombre, precio, unidad) 
         VALUES (?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE precio = VALUES(precio), unidad = VALUES(unidad)`,
        [categoria, nombre, num(it.precio), str(it.unidad, 20) || 'ud']
      );
      ok++;
    }
    res.json({ ok });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const b = req.body || {};
    const categoria = str(b.categoria, 60);
    const nombre = str(b.nombre, 120);
    if (!categoria || !nombre) return res.status(400).json({ error: 'Categoría y nombre obligatorios' });

    await pool.query(
      'UPDATE materiales SET categoria=?, nombre=?, precio=?, unidad=? WHERE id=?',
      [categoria, nombre, num(b.precio), str(b.unidad, 20) || 'ud', num(req.params.id, 1)]
    );
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM materiales WHERE id = ?', [num(req.params.id, 1)]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
