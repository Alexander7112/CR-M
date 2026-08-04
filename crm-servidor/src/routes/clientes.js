const router = require('express').Router();
const pool = require('../config/db');
const { str, num, esEmail, esBase64Imagen } = require('../utils/validar');
const { guardarBase64 } = require('../utils/fotos');

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM clientes ORDER BY id DESC');
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const nombre = str(b.nombre, 100);
    if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio' });
    const email = str(b.email, 150);
    if (!esEmail(email)) return res.status(400).json({ error: 'Email inválido' });

    let fotoUrl = null;
    if (b.foto && esBase64Imagen(b.foto)) {
      fotoUrl = guardarBase64(b.foto);
    }

    const [result] = await pool.query(
      'INSERT INTO clientes (nombre, telefono, email, direccion, notas, foto_url) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, str(b.telefono, 30), email, str(b.direccion, 300), str(b.notas, 500), fotoUrl]
    );

    res.status(201).json({ ok: true, id: result.insertId });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = num(req.params.id, 1);
    const b = req.body || {};
    const nombre = str(b.nombre, 100);
    if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio' });
    const email = str(b.email, 150);
    if (!esEmail(email)) return res.status(400).json({ error: 'Email inválido' });

    let fotoUrl = b.foto === null ? null : undefined;
    if (b.foto && esBase64Imagen(b.foto)) {
      fotoUrl = guardarBase64(b.foto);
    }

    if (fotoUrl === undefined) {
      await pool.query(
        'UPDATE clientes SET nombre=?, telefono=?, email=?, direccion=?, notas=? WHERE id=?',
        [nombre, str(b.telefono, 30), email, str(b.direccion, 300), str(b.notas, 500), id]
      );
    } else {
      await pool.query(
        'UPDATE clientes SET nombre=?, telefono=?, email=?, direccion=?, notas=?, foto_url=? WHERE id=?',
        [nombre, str(b.telefono, 30), email, str(b.direccion, 300), str(b.notas, 500), fotoUrl, id]
      );
    }

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM clientes WHERE id = ?', [num(req.params.id, 1)]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
