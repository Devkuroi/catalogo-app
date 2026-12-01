const Controller = require('../core/Controller');
const Producto = require('../models/Producto');

class CatalogoController extends Controller {
  async index(req, res) {
    if (this.requiereLogin(req, res)) return;

    const productos = await new Producto().vigentes();
    const categorias = [...new Set(productos.map((p) => p.categoria).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));

    await this.render(req, res, 'catalogo/index', {
      titulo: 'Catálogo',
      productos,
      categorias,
      scripts: ['js/catalogo.js'],
    });
  }
}

module.exports = CatalogoController;