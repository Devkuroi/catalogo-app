const Controller = require('../core/Controller');

class HomeController extends Controller {
  async index(req, res) {
    if (this.soloInvitados(req, res)) return;
    await this.render(req, res, 'home/index', { titulo: 'Bienvenido' }, 'auth');
  }
}

module.exports = HomeController;