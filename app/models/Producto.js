const db = require('../config/db');
const config = require('../config/config');

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria configurada. */
function hoyISO() {
  return new Date().toLocaleDateString('en-CA', { timeZone: config.app.zona_horaria });
}

const aUTC = (iso) => Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`);

class Producto {
  /** Productos activos cuya promoción sigue vigente. */
  async vigentes() {
    const [filas] = await db.execute(
      `SELECT * FROM productos
       WHERE activo = 1 AND fecha_fin >= ?
       ORDER BY fecha_fin ASC`,
      [hoyISO()]
    );
    return filas.map((p) => this.enriquecer(p));
  }

  async todos() {
    const [filas] = await db.query('SELECT * FROM productos ORDER BY id ASC');
    return filas.map((p) => this.enriquecer(p));
  }

  async cambiarEstado(id) {
    const [r] = await db.execute(
      'UPDATE productos SET activo = 1 - activo WHERE id = ?',
      [id]
    );
    return r.affectedRows > 0;
  }

  async buscarPorId(id) {
    const [filas] = await db.execute('SELECT * FROM productos WHERE id = ?', [id]);
    return filas[0] ? this.enriquecer(filas[0]) : null;
  }

  /** Agrega campos calculados que necesitan las vistas. */
  enriquecer(p) {
    const original = Number(p.precio_original);
    const promo = Number(p.precio_promocion);
    const activo = Boolean(p.activo);
    const dias = Math.round((aUTC(p.fecha_fin) - aUTC(hoyISO())) / 86400000);

    return {
      ...p,
      activo,
      descuento: original > 0 ? Math.round(((original - promo) / original) * 100) : 0,
      ahorro: original - promo,
      dias_restantes: dias >= 0 ? dias : -1,
      vigente: activo && dias >= 0,
    };
  }
}

module.exports = Producto;