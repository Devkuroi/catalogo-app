const mysql = require('mysql2/promise');
const { db } = require('./config');

module.exports = mysql.createPool({
  host: db.host,
  user: db.usuario,
  password: db.password,
  database: db.nombre,
  charset: db.charset,
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
});