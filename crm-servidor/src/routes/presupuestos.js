const router = require('express').Router();
const pool = require('../config/db');
const { str, num, esBase64Imagen } = require('../utils/validar');
const { guardarBase64 } = require('../utils/fotos');

async function fotosDe(ids) {
  if (ids.length === 0) return {};
  const [rows] = await pool.query(
    'SELECT presupuesto_id, tipo, url FROM presupuesto_fotos WHERE presupuesto_id IN (?) ORDER BY id',
    [ids]
  );
  const map = {};
  for (const r of rows) {
    if (!map[r.presupuesto_id]) map[r.presupuesto_id] = { antes: [], despues: [] };
    map[r.presupuesto_id][r.tipo].push(r.url);
  }
  return map;
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.nombre AS cliente_nombre, c.telefono AS cliente_telefono 
       FROM presupuestos p 
       LEFT JOIN clientes c ON c.id = p.cliente_id 
       ORDER BY p.id DESC`
    );
    const map = await fotosDe(rows.map(r => r.id));
    res.json(rows.map(r => ({
      ...r,
      subtotal: Number(r.subtotal),
      iva: Number(r.iva),
      total: Number(r.total),
      fotos_antes: (map[r.id]?.antes || []),
      fotos_despues: (map[r.id]?.despues || [])
    })));
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const clienteId = b.clienteId ? num(b.clienteId, 1) : null;
    const partidas = Array.isArray(b.partidas) ? b.partidas.slice(0, 300) : [];
    
    if (partidas.length === 0) return res.status(400).json({ error: 'Añade al menos una partida' });

    // Calcular totales
    let subtotal = 0;
    for (const p of partidas) {
      subtotal += (Number(p.precio) || 0) * (Number(p.cantidad) || 0);
    }
    const ivaPorc = Math.min(Math.max(Number(b.iva) || 0, 0), 100);
    const iva = subtotal * (ivaPorc / 100);
    const total = subtotal + iva;

    const [result] = await pool.query(
      `INSERT INTO presupuestos (cliente_id, fecha, descripcion, partidas, subtotal, iva, total) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [clienteId, b.fecha || null, str(b.descripcion, 500), JSON.stringify(partidas), subtotal, iva, total]
    );

    // Guardar fotos si vienen
    const fotosAntes = Array.isArray(b.fotosAntes) ? b.fotosAntes.slice(0, 20) : [];
    const fotosDespues = Array.isArray(b.fotosDespues) ? b.fotosDespues.slice(0, 20) : [];

    for (const foto of fotosAntes) {
      if (esBase64Imagen(foto)) {
        const url = guardarBase64(foto);
        if (url) await pool.query('INSERT INTO presupuesto_fotos (presupuesto_id, tipo, url) VALUES (?, ?, ?)', [result.insertId, 'antes', url]);
      }
    }
    for (const foto of fotosDespues) {
      if (esBase64Imagen(foto)) {
        const url = guardarBase64(foto);
        if (url) await pool.query('INSERT INTO presupuesto_fotos (presupuesto_id, tipo, url) VALUES (?, ?, ?)', [result.insertId, 'despues', url]);
      }
    }

    res.status(201).json({ ok: true, id: result.insertId });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM presupuestos WHERE id = ?', [num(req.params.id, 1)]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
