class Router {
  constructor() {
    this.rutas = new Map();
  }

  agregar(ruta, Controlador, accion) {
    this.rutas.set(ruta, [Controlador, accion]);
    return this;
  }

  middleware() {
    return async (req, res) => {
      const ErrorController = require('../controllers/ErrorController');
      const ruta = String(req.query.r || '').replace(/^\/+|\/+$/g, '');
      const destino = this.rutas.get(ruta);

      if (!destino) {
        res.status(404);
        return new ErrorController().noEncontrado(req, res);
      }

      const [Controlador, accion] = destino;
      try {
        await new Controlador()[accion](req, res);
      } catch (err) {
        console.error(err);
        if (err.code || err.sqlState) {
          res.status(500);
          return new ErrorController().baseDatos(req, res);
        }
        res.status(500).send('Error interno del servidor');
      }
    };
  }
}

module.exports = Router;