const bcrypt = require('bcryptjs');
const db = require('../config/db');
const Ubicacion = require('./Ubicacion');

class Usuario {
  /* ================= Consultas ================= */

  async buscarPorCorreo(correo) {
    const [filas] = await db.execute(
      'SELECT * FROM usuarios WHERE correo = ? LIMIT 1',
      [String(correo).trim().toLowerCase()]
    );
    return filas[0] || null;
  }

  async existe(campo, valor) {
    if (!['correo', 'numero_documento'].includes(campo)) {
      throw new Error('Campo no permitido');
    }
    const [filas] = await db.execute(
      `SELECT 1 FROM usuarios WHERE ${campo} = ? LIMIT 1`,
      [valor]
    );
    return filas.length > 0;
  }

  async crear(d) {
    const hash = await bcrypt.hash(d.password, 10);
    const [r] = await db.execute(
      `INSERT INTO usuarios (numero_documento, nombre, apellidos, correo, ciudad, pais, password, rol)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.numero_documento, d.nombre, d.apellidos, d.correo, d.ciudad, d.pais, hash, d.rol || 'usuario']
    );
    return r.insertId;
  }

  async todos() {
    const [filas] = await db.query(
      `SELECT id, numero_documento, nombre, apellidos, correo, ciudad, pais, rol, fecha_registro
       FROM usuarios ORDER BY fecha_registro DESC, id DESC`
    );
    return filas;
  }

  async totalesPorPais() {
    const [filas] = await db.query(
      'SELECT pais, COUNT(*) AS total FROM usuarios GROUP BY pais'
    );
    const totales = {};
    filas.forEach((f) => { totales[f.pais] = Number(f.total); });
    return totales;
  }

  /** Garantiza que existan las cuentas de prueba definidas en config.js. */
  async asegurarCuentasDemo(cuentas) {
    for (const c of cuentas) {
      if (!(await this.buscarPorCorreo(c.correo)) &&
          !(await this.existe('numero_documento', c.documento))) {
        await this.crear({
          numero_documento: c.documento,
          nombre: c.nombre,
          apellidos: c.apellidos,
          correo: c.correo,
          ciudad: c.ciudad,
          pais: c.pais,
          password: c.password,
          rol: c.rol,
        });
      }
    }
  }

  /* ================= Reglas de negocio ================= */

  /** Limpia y normaliza los datos del formulario de registro. */
  static limpiar(entrada) {
    const txt = (k) => String(entrada[k] ?? '').trim().replace(/\s+/g, ' ');
    return {
      nombre: txt('nombre'),
      apellidos: txt('apellidos'),
      ciudad: txt('ciudad'),
      pais: txt('pais'),
      numero_documento: String(entrada.numero_documento ?? '').replace(/[\s.\-]/g, '').toUpperCase(),
      correo: String(entrada.correo ?? '').trim().toLowerCase(),
      password: String(entrada.password ?? ''),
      confirm_password: String(entrada.confirm_password ?? ''),
      terminos: Boolean(entrada.terminos),
    };
  }

  /** Valida el registro. Devuelve [datosCorregidos, errores por campo]. */
  async validarRegistro(d) {
    const errores = {};
    const soloLetras = /^[\p{L}' -]{2,60}$/u;

    if (d.nombre === '') errores.nombre = 'Escribe tu nombre.';
    else if (!soloLetras.test(d.nombre)) errores.nombre = 'Usa solo letras (mínimo 2).';

    if (d.apellidos === '') errores.apellidos = 'Escribe tus apellidos.';
    else if (!soloLetras.test(d.apellidos)) errores.apellidos = 'Usa solo letras (mínimo 2).';

    // ---- Ciudad y país ----
    const coincidencias = d.ciudad !== '' ? Ubicacion.buscar(d.ciudad) : [];
    const paisesCiudad = coincidencias.map((c) => c.pais);

    if (d.ciudad === '') {
      errores.ciudad = 'Escribe tu ciudad.';
    } else if (coincidencias.length === 1) {
      d.ciudad = coincidencias[0].ciudad;
      d.pais = coincidencias[0].pais;
    } else if (coincidencias.length > 1) {
      d.ciudad = coincidencias[0].ciudad;
      if (!paisesCiudad.includes(d.pais)) {
        errores.pais = `Esta ciudad existe en ${paisesCiudad.join(' y ')}. Elige el país.`;
      }
    } else if (d.ciudad.length < 2) {
      errores.ciudad = 'El nombre de la ciudad es muy corto.';
    }

    if (!errores.pais && !Ubicacion.esPaisValido(d.pais)) {
      errores.pais = 'Selecciona Colombia, Italia o Francia.';
    }

    // ---- Documento (depende del país) ----
    if (d.numero_documento === '') {
      errores.numero_documento = 'Escribe tu número de documento.';
    } else if (Ubicacion.esPaisValido(d.pais)) {
      const info = Ubicacion.PAISES[d.pais];
      if (!new RegExp(info.documento_patron).test(d.numero_documento)) {
        errores.numero_documento = `${info.documento} no válido. ${info.documento_ayuda}`;
      }
    }
    if (!errores.numero_documento && d.numero_documento !== '' &&
        (await this.existe('numero_documento', d.numero_documento))) {
      errores.numero_documento = 'Este documento ya está registrado.';
    }

    // ---- Correo ----
    if (d.correo === '') {
      errores.correo = 'Escribe tu correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo)) {
      errores.correo = 'El correo no tiene un formato válido.';
    } else if (await this.existe('correo', d.correo)) {
      errores.correo = 'Ya existe una cuenta con este correo.';
    }

    // ---- Contraseña ----
    if (d.password.length < 8 || !/[A-Za-z]/.test(d.password) || !/\d/.test(d.password)) {
      errores.password = 'Mínimo 8 caracteres, con al menos una letra y un número.';
    }
    if (d.confirm_password === '' || d.password !== d.confirm_password) {
      errores.confirm_password = 'Las contraseñas no coinciden.';
    }

    if (!d.terminos) {
      errores.terminos = 'Debes aceptar el tratamiento de datos.';
    }

    return [d, errores];
  }
}

module.exports = Usuario;