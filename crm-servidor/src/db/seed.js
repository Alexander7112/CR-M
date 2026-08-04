// Datos iniciales (solo si las tablas están vacías).
// El PIN inicial NO está hardcodeado: viene de .env o se genera aleatorio.
const bcrypt = require('bcryptjs');

const AREAS = [
  ['COCINA', '🍳'], ['COMEDOR', '🍽️'], ['SALÓN', '🛋️'], ['DORMITORIO PRINCIPAL', '🛏️'],
  ['DORMITORIO 2', '🛏️'], ['DORMITORIO 3', '🛏️'], ['BAÑO PRINCIPAL', '🚿'], ['BAÑO 2', '🚿'],
  ['PASILLO', '🚪'], ['GALERÍA', '🌿'], ['TERRAZA', '☀️'], ['LAVADERO', '🧺'],
  ['GARAJE', '🚗'], ['TRASTERO', '📦'], ['RECIBIDOR', '🚪'], ['DESPACHO', '💼'], ['GENERAL', '🏠']
];

const MATERIALES = {
  'PLADUR': [['Placa estándar 13mm', 5.5, 'm²'], ['Placa hidrófuga 13mm', 7.2, 'm²'], ['Placa ignífuga 13mm', 8.5, 'm²'], ['Perfil montante 48x35', 1.2, 'ml'], ['Perfil canal 70x47', 0.9, 'ml'], ['Lana de roca 50mm', 6, 'm²'], ['Cinta juntas', 0.1, 'ml'], ['Pasta juntas', 0.6, 'kg'], ['Tornillería', 0.05, 'ud']],
  'ALICATADOS Y SOLADOS': [['Azulejo pared estándar', 20, 'm²'], ['Baldosa suelo estándar', 24, 'm²'], ['Porcelánico', 45, 'm²'], ['Cemento cola C1', 0.8, 'kg'], ['Cemento cola C2', 1.2, 'kg'], ['Rejuntado', 1.5, 'kg'], ['Crucetas', 0.02, 'ud'], ['Mano de obra alicatado', 30, 'm²'], ['Mano de obra solado', 26, 'm²']],
  'PINTURA': [['Pintura plástica blanca', 2.5, 'L'], ['Pintura plástica color', 3.5, 'L'], ['Esmalte sintético', 8, 'L'], ['Imprimación', 5, 'L'], ['Masilla', 3, 'kg'], ['Lija', 0.5, 'ud'], ['Mano de obra pintura', 12, 'm²']],
  'ELECTRICIDAD': [['Cable 1,5mm', 0.3, 'ml'], ['Cable 2,5mm', 0.45, 'ml'], ['Mecanismo enchufe', 3.5, 'ud'], ['Mecanismo conmutador', 4, 'ud'], ['Caja registro', 2.5, 'ud'], ['Tubo corrugado', 0.4, 'ml'], ['Cuadro eléctrico', 115, 'ud'], ['Mano de obra electricista', 30, 'hora']],
  'FONTANERÍA': [['Tubo PPR 20mm', 1.2, 'ml'], ['Tubo PPR 25mm', 1.5, 'ml'], ['Tubo PVC 40mm', 2, 'ml'], ['Tubo PVC 110mm', 5.5, 'ml'], ['Llave de paso', 8, 'ud'], ['Sifón', 6, 'ud'], ['Codo/tee/reducción', 1.5, 'ud'], ['Mano de obra fontanero', 30, 'hora']],
  'DEMOLICIONES': [['Derribo tabique pladur', 10, 'm²'], ['Derribo tabique ladrillo', 20, 'm²'], ['Levantar suelo/alicatado', 15, 'm²'], ['Retirar techo falso', 12, 'm²'], ['Demolición sanitarios', 200, 'ud'], ['Retirada puerta con marco', 40, 'ud'], ['Picado paredes', 16, 'm²'], ['Contenedor escombros 3m³', 250, 'ud'], ['Tasa vertedero', 30, 'tonelada'], ['Mano de obra peón', 18, 'hora']],
  'TRANSPORTE': [['Transporte furgoneta pequeña', 50, 'viaje'], ['Transporte camión grande', 100, 'viaje'], ['Subida materiales sin ascensor', 3, 'piso'], ['Alquiler plataforma elevadora', 175, 'día'], ['Alquiler andamio', 4, 'm²/semana'], ['Retirada sacos escombros', 4, 'saco']],
  'ALBAÑILERÍA': [['Cemento Portland', 6, 'saco 25kg'], ['Arena', 40, 'tonelada'], ['Ladrillo hueco', 0.25, 'ud'], ['Bloque hormigón', 1.2, 'ud'], ['Mortero', 5.5, 'saco 25kg'], ['Malla electrosoldada', 3.5, 'm²'], ['Mano de obra albañil', 24, 'hora']],
  'CARPINTERÍA': [['Puerta interior bloque', 185, 'ud'], ['Marco puerta', 62, 'ud'], ['Rodapié DM', 3.5, 'ml'], ['Rodapié madera', 6, 'ml'], ['Barniz', 12, 'L'], ['Mano de obra carpintero', 26, 'hora']],
  'CRISTALERÍA': [['Vidrio simple 4mm', 25, 'm²'], ['Vidrio doble cámara', 65, 'm²'], ['Espejo 4mm', 35, 'm²'], ['Mampara fija', 180, 'm²'], ['Mampara corredera', 250, 'm²'], ['Mano de obra cristalero', 30, 'hora']]
};

async function seed(pool) {
  // Usuario admin con PIN desde .env o generado
  const [[u]] = await pool.query('SELECT COUNT(*) AS n FROM usuarios');
  if (u.n === 0) {
    let pin = process.env.INITIAL_PIN;
    let generado = false;
    if (!pin || !/^\d{4,8}$/.test(pin)) {
      pin = String(Math.floor(100000 + Math.random() * 900000));
      generado = true;
    }
    await pool.query(
      'INSERT INTO usuarios (nombre, pin_hash) VALUES (?, ?)',
      ['admin', bcrypt.hashSync(pin, 10)]
    );
    if (generado) {
      console.log('==============================================');
      console.log(' PIN INICIAL GENERADO: ' + pin);
      console.log(' Guárdalo y cámbialo luego en Configuración.');
      console.log('==============================================');
    } else {
      console.log('✅ Usuario admin creado con el PIN de .env');
    }
  }

  // Áreas
  const [[a]] = await pool.query('SELECT COUNT(*) AS n FROM areas');
  if (a.n === 0) {
    for (const [nombre, icono] of AREAS) {
      await pool.query('INSERT IGNORE INTO areas (nombre, icono) VALUES (?, ?)', [nombre, icono]);
    }
  }

  // Materiales
  const [[m]] = await pool.query('SELECT COUNT(*) AS n FROM materiales');
  if (m.n === 0) {
    for (const [cat, items] of Object.entries(MATERIALES)) {
      for (const [nombre, precio, unidad] of items) {
        await pool.query(
          'INSERT IGNORE INTO materiales (categoria, nombre, precio, unidad) VALUES (?, ?, ?, ?)',
          [cat, nombre, precio, unidad]
        );
      }
    }
  }
}

module.exports = seed;
