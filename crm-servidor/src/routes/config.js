const router = require('express').Router();
const pool = require('../config/db');
const { str } = require('../utils/validar');

const CLAVES_PERMITIDAS = ['nombre', 'nif', 'direccion', 'telefono', 'email'];

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT clave, valor FROM config');
    const cfg = {};
    rows.forEach(r => { cfg[r.clave] = r.valor; });
    res.json(cfg);
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    for (const clave of CLAVES_PERMITIDAS) {
      if (clave in b) {
        await pool.query(
          `INSERT INTO config (clave, valor) VALUES (?, ?) 
           ON DUPLICATE KEY UPDATE valor = VALUES(valor)`,
          [clave, str(b[clave], 300)]
        );
      }
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Copia de seguridad de datos (sin archivos de foto; respalda uploads/ aparte)
router.get('/backup', async (req, res, next) => {
  try {
    const [clientes] = await pool.query('SELECT * FROM clientes');
    const [areas] = await pool.query('SELECT * FROM areas');
    const [materiales] = await pool.query('SELECT * FROM materiales');
    const [presupuestos] = await pool.query('SELECT * FROM presupuestos');
    const [fotos] = await pool.query('SELECT * FROM presupuesto_fotos');
    const [config] = await pool.query('SELECT * FROM config');
    res.json({ version: 2, fecha: new Date().toISOString(), clientes, areas, materiales, presupuestos, fotos, config });
  } catch (e) {
    next(e);
  }
});

router.post('/restore', async (req, res, next) => {
  const b = req.body || {};
  if (!b || typeof b !== 'object' || !Array.isArray(b.clientes)) {
    return res.status(400).json({ error: 'Backup inválido' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DELETE FROM presupuesto_fotos');
    await conn.query('DELETE FROM presupuestos');
    await conn.query('DELETE FROM clientes');
    await conn.query('DELETE FROM areas');
    await conn.query('DELETE FROM materiales');
    await conn.query('DELETE FROM config');

    // Restaurar datos
    for (const c of b.config || []) {
      await conn.query('INSERT INTO config (clave, valor) VALUES (?, ?)', [c.clave, c.valor]);
    }
    for (const a of b.areas || []) {
      await conn.query('INSERT INTO areas (id, nombre, icono) VALUES (?, ?, ?)', [a.id, a.nombre, a.icono]);
    }
    for (const m of b.materiales || []) {
      await conn.query('INSERT INTO materiales (id, categoria, nombre, precio, unidad) VALUES (?, ?, ?, ?, ?)', [m.id, m.categoria, m.nombre, m.precio, m.unidad]);
    }
    for (const c of b.clientes || []) {
      await conn.query('INSERT INTO clientes (id, nombre, telefono, email, direccion, notas, foto_url, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [c.id, c.nombre, c.telefono, c.email, c.direccion, c.notas, c.foto_url, c.creado_en]);
    }
    for (const p of b.presupuestos || []) {
      await conn.query('INSERT INTO presupuestos (id, cliente_id, fecha, descripcion, partidas, subtotal, iva, total, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [p.id, p.cliente_id, p.fecha, p.descripcion, p.partidas, p.subtotal, p.iva, p.total, p.creado_en]);
    }
    for (const f of b.fotos || []) {
      await conn.query('INSERT INTO presupuesto_fotos (id, presupuesto_id, tipo, url, creado_en) VALUES (?, ?, ?, ?, ?)', [f.id, f.presupuesto_id, f.tipo, f.url, f.creado_en]);
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    await conn.commit();
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
});

module.exports = router;
