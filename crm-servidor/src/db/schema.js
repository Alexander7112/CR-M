// Esquema de base de datos MySQL. Se aplica al arrancar si no existe.
module.exports = [
  `CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    pin_hash VARCHAR(100) NOT NULL,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(30) NOT NULL DEFAULT '',
    email VARCHAR(150) NOT NULL DEFAULT '',
    direccion VARCHAR(300) NOT NULL DEFAULT '',
    notas VARCHAR(500) NOT NULL DEFAULT '',
    foto_url VARCHAR(255) DEFAULT NULL,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS areas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    icono VARCHAR(8) NOT NULL DEFAULT '🏠'
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS materiales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    categoria VARCHAR(60) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    precio DECIMAL(10,2) NOT NULL DEFAULT 0,
    unidad VARCHAR(20) NOT NULL DEFAULT 'ud',
    UNIQUE KEY uq_material (categoria, nombre)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS presupuestos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NULL,
    fecha DATE NULL,
    descripcion VARCHAR(500) NOT NULL DEFAULT '',
    partidas JSON NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    iva DECIMAL(12,2) NOT NULL DEFAULT 0,
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pres_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS presupuesto_fotos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    presupuesto_id INT NOT NULL,
    tipo ENUM('antes','despues') NOT NULL,
    url VARCHAR(255) NOT NULL,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_foto_pres FOREIGN KEY (presupuesto_id) REFERENCES presupuestos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS config (
    clave VARCHAR(60) PRIMARY KEY,
    valor VARCHAR(300) NOT NULL DEFAULT ''
  ) ENGINE=InnoDB`
];
