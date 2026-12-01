const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');

const Ubicacion = require('../app/models/Ubicacion');
const helpers = require('../app/core/helpers');

function archivos(dir, ext, lista = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) archivos(p, ext, lista);
    else if (p.endsWith(ext)) lista.push(p);
  }
  return lista;
}

test('Ubicacion: normaliza tildes y mayúsculas', () => {
  assert.equal(Ubicacion.normalizar('  BOGOTÁ '), 'bogota');
});

test('Ubicacion: Florencia existe en Colombia e Italia', () => {
  const paises = Ubicacion.buscar('florencia').map((c) => c.pais).sort();
  assert.deepEqual(paises, ['Colombia', 'Italia']);
});

test('Ubicacion: una ciudad de un solo país se detecta', () => {
  const r = Ubicacion.buscar('Roma');
  assert.equal(r.length, 1);
  assert.equal(r[0].pais, 'Italia');
});

test('Ubicacion: solo acepta países soportados', () => {
  assert.ok(Ubicacion.esPaisValido('Colombia'));
  assert.ok(!Ubicacion.esPaisValido('constructor'));
});

test('Ubicacion: patrón de documento de Colombia', () => {
  const re = new RegExp(Ubicacion.PAISES.Colombia.documento_patron);
  assert.ok(re.test('1000000001'));
  assert.ok(!re.test('abc'));
});

test('helpers: precio, e y url', () => {
  assert.equal(helpers.precio(1234.5), '$1.234,50');
  assert.equal(helpers.e('<b>"hola"</b>'), '&lt;b&gt;&quot;hola&quot;&lt;/b&gt;');
  assert.equal(helpers.url('login'), '/?r=login');
  assert.equal(helpers.url(), '/');
});

test('Vistas EJS: todas compilan sin errores de sintaxis', () => {
  const vistas = archivos(path.join(__dirname, '..', 'app', 'views'), '.ejs');
  assert.ok(vistas.length > 0);
  for (const v of vistas) {
    assert.doesNotThrow(() => ejs.compile(fs.readFileSync(v, 'utf8'), { filename: v }), v);
  }
});