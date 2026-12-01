const bcrypt = require('bcryptjs');
const Controller = require('../core/Controller');
const Session = require('../core/Session');
const config = require('../config/config');
const Usuario = require('../models/Usuario');
const Ubicacion = require('../models/Ubicacion');

class AuthController extends Controller {
  async login(req, res) {
    if (this.soloInvitados(req, res)) return;

    const modoDemo = Boolean(config.app.modo_demo);
    const usuarios = new Usuario();
    if (modoDemo) {
      await usuarios.asegurarCuentasDemo(config.cuentas_demo);
    }

    if (this.esPost(req)) {
      if (this.verificarCsrf(req, res, 'login')) return;

      const correo = String(req.body.correo ?? '').trim();
      const password = String(req.body.password ?? '');

      if (correo === '' || password === '') {
        Session.guardarFormulario(req, { correo }, { general: 'Escribe tu correo y tu contraseña.' });
        return this.redirect(res, 'login');
      }

      const usuario = await usuarios.buscarPorCorreo(correo);

      // Mensaje genérico: no revela si el correo existe o no
      if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
        Session.guardarFormulario(req, { correo }, { general: 'Correo o contraseña incorrectos.' });
        return this.redirect(res, 'login');
      }

      await Session.login(req, usuario);
      Session.flash(req, 'success', `¡Hola de nuevo, ${usuario.nombre}!`);
      return this.redirect(res, usuario.rol === 'admin' ? 'admin' : 'catalogo');
    }

    const [old, errores] = Session.obtenerFormulario(req);

    await this.render(req, res, 'auth/login', {
      titulo: 'Iniciar sesión',
      old,
      errores,
      cuentasDemo: modoDemo ? config.cuentas_demo : [],
      scripts: ['js/form-utils.js', 'js/login.js'],
    }, 'auth');
  }

  async registro(req, res) {
    if (this.soloInvitados(req, res)) return;

    if (this.esPost(req)) {
      if (this.verificarCsrf(req, res, 'registro')) return;

      const usuarios = new Usuario();
      const [datos, errores] = await usuarios.validarRegistro(Usuario.limpiar(req.body));

      if (Object.keys(errores).length > 0) {
        delete datos.password; // nunca se devuelven contraseñas
        delete datos.confirm_password;
        Session.guardarFormulario(req, datos, errores);
        return this.redirect(res, 'registro');
      }

      await usuarios.crear(datos);
      Session.guardarFormulario(req, { correo: datos.correo }, {});
      Session.flash(req, 'success', `¡Cuenta creada, ${datos.nombre}! Ya puedes iniciar sesión.`);
      return this.redirect(res, 'login');
    }

    const [old, errores] = Session.obtenerFormulario(req);

    await this.render(req, res, 'auth/registro', {
      titulo: 'Crear cuenta',
      old,
      errores,
      paises: Ubicacion.PAISES,
      ciudades: Ubicacion.ciudades(),
      scripts: ['js/form-utils.js', 'js/registro.js'],
    }, 'auth');
  }

  async logout(req, res) {
    if (this.esPost(req) && Session.csrfValido(req, req.body && req.body._csrf)) {
      await Session.logout(req);
      Session.flash(req, 'info', 'Cerraste sesión correctamente.');
    }
    this.redirect(res, 'login');
  }
}

module.exports = AuthController;