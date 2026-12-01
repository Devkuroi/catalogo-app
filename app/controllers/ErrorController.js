const Controller = require('../core/Controller');

class ErrorController extends Controller {
  async noEncontrado(req, res) {
    await this.render(req, res, 'errors/error', {
      titulo: 'Página no encontrada',
      codigo: 404,
      mensaje: 'La página que buscas no existe o fue movida.',
    }, 'auth');
  }

  async baseDatos(req, res) {
    await this.render(req, res, 'errors/error', {
      titulo: 'Error de conexión',
      codigo: 500,
      mensaje: 'No pudimos conectar con la base de datos. Verifica que MySQL esté encendido en XAMPP y que hayas importado sql/database.sql.',
    }, 'auth');
  }
}

module.exports = ErrorController;