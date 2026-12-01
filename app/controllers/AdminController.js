const Controller = require('../core/Controller');
const Session = require('../core/Session');
const Usuario = require('../models/Usuario');
const Producto = require('../models/Producto');

class AdminController extends Controller {
  async index(req, res) {
    if (this.requiereAdmin(req, res)) return;

    const modeloUsuario = new Usuario();
    const usuarios = await modeloUsuario.todos();
    const productos = await new Producto().todos();
    const porPais = await modeloUsuario.totalesPorPais();

    await this.render(req, res, 'admin/index', {
      titulo: 'Panel de administración',
      usuarios,
      productos,
      stats: {
        usuarios: usuarios.length,
        colombia: Number(porPais['Colombia'] || 0),
        espana: Number(porPais['España'] || 0),
        vigentes: productos.filter((p) => p.vigente).length,
        productos: productos.length,
      },
      tab: req.query.tab === 'productos' ? 'productos' : 'usuarios',
      scripts: ['js/admin.js'],
    });
  }

  async cambiarEstadoProducto(req, res) {
    if (this.requiereAdmin(req, res)) return;
    if (!this.esPost(req)) return this.redirect(res, 'admin');
    if (this.verificarCsrf(req, res, 'admin')) return;

    const modelo = new Producto();
    const id = parseInt(req.body.id, 10) || 0;

    if (await modelo.cambiarEstado(id)) {
      const p = await modelo.buscarPorId(id);
      Session.flash(
        req,
        'success',
        `"${p.nombre}" ahora está ${p.activo ? 'activo' : 'oculto'} en el catálogo.`
      );
    } else {
      Session.flash(req, 'danger', 'No se encontró el producto.');
    }
    this.redirect(res, 'admin', { tab: 'productos' });
  }
}

module.exports = AdminController;