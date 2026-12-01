const fs = require('fs');
const path = require('path');

const ROOT_PATH = path.join(__dirname, '..', '..');

/** Escapa texto para imprimirlo en HTML de forma segura. */
function e(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Genera la URL de una ruta: url('login') => /?r=login */
function url(ruta = '', params = {}) {
  const query = new URLSearchParams();
  if (ruta !== '') query.set('r', ruta);
  for (const [k, v] of Object.entries(params)) query.set(k, v);
  const qs = query.toString();
  return '/' + (qs ? '?' + qs : '');
}

/** Ruta pública de un recurso estático con versión para evitar caché antigua. */
function asset(ruta) {
  const archivo = path.join(ROOT_PATH, 'assets', ruta);
  let version = 1;
  try { version = Math.floor(fs.statSync(archivo).mtimeMs / 1000); } catch (_) {}
  return `/assets/${ruta}?v=${version}`;
}

/** Icono de Bootstrap Icons según el tipo de producto. */
function icono_producto(p) {
  const mapa = {
    laptop: 'laptop', smartphone: 'phone', 'teléfono': 'phone', auricular: 'headphones',
    smartwatch: 'smartwatch', reloj: 'smartwatch', 'cámara': 'camera', tablet: 'tablet',
  };
  const nombre = String((p && p.nombre) || '').toLowerCase();
  for (const [clave, icono] of Object.entries(mapa)) {
    if (nombre.includes(clave)) return icono;
  }
  return 'bag';
}

/** Formatea un precio: 1234.5 => $1.234,50 */
function precio(valor) {
  return '$' + Number(valor).toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

module.exports = { ROOT_PATH, e, url, asset, icono_producto, precio };