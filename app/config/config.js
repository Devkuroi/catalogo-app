require('dotenv').config();

module.exports = {
  app: {
    nombre: 'PromoCatálogo',
    modo_demo: true,
    zona_horaria: 'America/Bogota',
  },

  db: {
    host: process.env.DB_HOST || 'localhost',
    nombre: process.env.DB_NAME || 'catalogo_db',
    usuario: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
  },

  cuentas_demo: [
    {
      rol: 'admin', etiqueta: 'Administrador',
      correo: 'admin@catalogo.com', password: 'Admin123*',
      documento: '1000000001', nombre: 'Ana', apellidos: 'Administradora',
      ciudad: 'Cali', pais: 'Colombia',
    },
    {
      rol: 'usuario', etiqueta: 'Usuario',
      correo: 'usuario@catalogo.com', password: 'Usuario123*',
      documento: 'RM12345678', nombre: 'Marco', apellidos: 'Rossi',
      ciudad: 'Roma', pais: 'Italia',
    },
  ],
};