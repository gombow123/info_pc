const { runAsync } = require('./db');

runAsync(
  `INSERT INTO usuarios (usuario, password) VALUES (?, ?)`,
  ['admin', '1234']
)
  .then((result) => {
    console.log('Usuario creado con ID:', result.lastID);
  })
  .catch((err) => {
    console.error('Error al crear usuario:', err.message);
  });
