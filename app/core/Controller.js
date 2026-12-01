const ejs = require('ejs');
const path = require('path');
const Session = require('./Session');
const helpers = require('./helpers');
const config = require('../config/config');

const VIEWS = path.join(__dirname, '..', 'views');

class Controller {
  /**
   * Renderiza una vista dentro de un layout.
   * Las vistas reciben: los datos, flash, usuario y los helpers
   * (e, url, asset, csrf_field, icono_producto, precio).
   */
  async render(req, res, vista, datos = {}, layout = 'main') {
    const base = {
      titulo: '',
      scripts: [],
      config,
      rutaActual: req.query.r || '',
      esAdmin: Session.esAdmin(req),
      e: helpers.e,
      url: helpers.url,
      asset: helpers.asset,
      icono_producto: helpers.icono_producto,
      precio: helpers.precio,
      csrf_field: () =>
        `<input type="hidden" name="_csrf" value="${helpers.e(Session.csrfToken(req))}">`,
      flash: Session.obtenerFlash(req),
      usuario: Session.usuario(req),
      ...datos,
    };

    const contenido = await ejs.renderFile(path.join(VIEWS, `${vista}.ejs`), base);
    const html = await ejs.renderFile(
      path.join(VIEWS, 'layouts', `${layout}.ejs`),
      { ...base, contenido }
    );
    res.send(html);
  }

  redirect(res, ruta, params = {}) {
    res.redirect(helpers.url(ruta, params));
  }

  esPost(req) {
    return req.method === 'POST';
  }

  /*
   * Los filtros siguientes devuelven true cuando YA respondieron
   * (redirigieron). Úsalos así:  if (this.requiereLogin(req, res)) return;
   */

  verificarCsrf(req, res, rutaRetorno) {
    if (!Session.csrfValido(req, req.body && req.body._csrf)) {
      Session.flash(req, 'danger', 'Tu sesión expiró. Vuelve a intentarlo.');
      this.redirect(res, rutaRetorno);
      return true;
    }
    return false;
  }

  requiereLogin(req, res) {
    if (!Session.usuario(req)) {
      Session.flash(req, 'warning', 'Inicia sesión para continuar.');
      this.redirect(res, 'login');
      return true;
    }
    return false;
  }

  requiereAdmin(req, res) {
    if (this.requiereLogin(req, res)) return true;
    if (!Session.esAdmin(req)) {
      Session.flash(req, 'danger', 'No tienes permisos para acceder a esa sección.');
      this.redirect(res, 'catalogo');
      return true;
    }
    return false;
  }

  soloInvitados(req, res) {
    if (Session.usuario(req)) {
      this.redirect(res, Session.esAdmin(req) ? 'admin' : 'catalogo');
      return true;
    }
    return false;
  }
}

module.exports = Controller;