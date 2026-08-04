// Crea la base de datos, aplica el esquema y siembra datos iniciales.
const mysql = require('mysql2/promise');
const schema = require('./schema');
const seed = require('./seed');

async function initDB() {
  // Conexión temporal sin base de datos para poder crearla
  const tmp = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  });

  await tmp.query(
    `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await tmp.end();

  const pool = require('../config/db');
  for (const sql of schema) await pool.query(sql);
  await seed(pool);
  console.log('✅ Base de datos MySQL lista');
  return pool;
}

module.exports = { initDB };
