const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, 'tienda.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error al abrir la base de datos:', err.message);
    return;
  }
  console.log('Base de datos abierta en', dbPath);
});

const runAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });

const getAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

const allAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });

const initDatabase = async () => {
  await runAsync(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    )
  `);

  await runAsync(`
    CREATE TABLE IF NOT EXISTS marcas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT UNIQUE NOT NULL
    )
  `);

  await runAsync(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      marca_id INTEGER NOT NULL,
      precio REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      FOREIGN KEY(marca_id) REFERENCES marcas(id),
      UNIQUE(nombre, marca_id)
    )
  `);

  await runAsync(`
    CREATE TABLE IF NOT EXISTS movimientos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      producto_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      cantidad INTEGER NOT NULL,
      fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      usuario_id INTEGER,
      FOREIGN KEY(producto_id) REFERENCES productos(id),
      FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
    )
  `);
};

const getOrCreateMarca = async (nombre) => {
  const row = await getAsync(`SELECT id FROM marcas WHERE nombre = ?`, [nombre]);
  if (row) return row.id;
  const result = await runAsync(`INSERT INTO marcas(nombre) VALUES(?)`, [nombre]);
  return result.lastID;
};

const crearProducto = async ({ nombre, marca, cantidad = 0, precio = 0 }) => {
  const marcaId = await getOrCreateMarca(marca);
  const existing = await getAsync(
    `SELECT id FROM productos WHERE nombre = ? AND marca_id = ?`,
    [nombre, marcaId]
  );
  if (existing) {
    await runAsync(`UPDATE productos SET stock = stock + ? WHERE id = ?`, [cantidad, existing.id]);
    return existing.id;
  }
  const result = await runAsync(
    `INSERT INTO productos(nombre, marca_id, precio, stock) VALUES(?, ?, ?, ?)`,
    [nombre, marcaId, precio, cantidad]
  );
  return result.lastID;
};

const listarProductos = async () =>
  allAsync(`
    SELECT p.id, p.nombre, m.nombre AS marca, p.precio, p.stock
    FROM productos p
    JOIN marcas m ON p.marca_id = m.id
    ORDER BY p.nombre
  `);

const crearUsuario = async ({ usuario, password }) =>
  runAsync(`INSERT INTO usuarios(usuario, password) VALUES(?, ?)`, [usuario, password]);

const obtenerUsuario = async (usuario) =>
  getAsync(`SELECT * FROM usuarios WHERE usuario = ?`, [usuario]);

initDatabase().catch((err) => {
  console.error('Error inicializando la base de datos:', err.message);
});

module.exports = {
  db,
  runAsync,
  getAsync,
  allAsync,
  initDatabase,
  crearUsuario,
  obtenerUsuario,
  crearProducto,
  listarProductos,
  getOrCreateMarca,
};
