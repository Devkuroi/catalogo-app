require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const config = require('./app/config/config');
const Router = require('./app/core/Router');

const HomeController = require('./app/controllers/HomeController');
const AuthController = require('./app/controllers/AuthController');
const CatalogoController = require('./app/controllers/CatalogoController');
const AdminController = require('./app/controllers/AdminController');

process.env.TZ = config.app.zona_horaria;

const app = express();

app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

// Mismas rutas que el index.php original
const router = new Router();
router
  .agregar('',               HomeController,     'index')
  .agregar('login',          AuthController,     'login')
  .agregar('registro',       AuthController,     'registro')
  .agregar('logout',         AuthController,     'logout')
  .agregar('catalogo',       CatalogoController, 'index')
  .agregar('admin',          AdminController,    'index')
  .agregar('admin/producto', AdminController,    'cambiarEstadoProducto');

app.all('/', router.middleware());

app.listen(process.env.PORT || 3000, () =>
  console.log(`http://localhost:${process.env.PORT || 3000}`));