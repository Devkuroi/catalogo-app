const mysql = require('mysql2/promise');
const { db } = require('./config');

module.exports = mysql.createPool({
  host: db.host,
  user: db.usuario,
  password: db.password,
  database: db.nombre,
  charset: db.charset,
  dateStrings: true,
  // Solo se activa en Docker (red privada entre contenedores)
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY === 'true',
  waitForConnections: true,
  connectionLimit: 10,
});