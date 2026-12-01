const crypto = require('crypto');

const Session = {
  /* ---------- Usuario autenticado ---------- */
  login(req, usuario) {
    return new Promise((resolve, reject) => {
      req.session.regenerate((err) => {
        if (err) return reject(err);
        req.session.usuario = {
          id: Number(usuario.id),
          nombre: `${usuario.nombre} ${usuario.apellidos}`,
          correo: usuario.correo,
          rol: usuario.rol,
        };
        resolve();
      });
    });
  },

  logout(req) {
    return new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
  },

  usuario(req) {
    return req.session.usuario || null;
  },

  esAdmin(req) {
    return (req.session.usuario || {}).rol === 'admin';
  },

  /* ---------- Mensajes flash ---------- */
  flash(req, tipo, mensaje) {
    req.session._flash = { tipo, mensaje };
  },

  obtenerFlash(req) {
    const flash = req.session._flash || null;
    delete req.session._flash;
    return flash;
  },

  /* ---------- Datos de formulario tras un error ---------- */
  guardarFormulario(req, old, errores) {
    req.session._old = old;
    req.session._errores = errores;
  },

  obtenerFormulario(req) {
    const datos = [req.session._old || {}, req.session._errores || {}];
    delete req.session._old;
    delete req.session._errores;
    return datos;
  },

  /* ---------- CSRF ---------- */
  csrfToken(req) {
    if (!req.session._csrf) {
      req.session._csrf = crypto.randomBytes(32).toString('hex');
    }
    return req.session._csrf;
  },

  csrfValido(req, token) {
    if (typeof token !== 'string') return false;
    const real = Buffer.from(Session.csrfToken(req));
    const recibido = Buffer.from(token);
    return real.length === recibido.length && crypto.timingSafeEqual(real, recibido);
  },
};

module.exports = Session;