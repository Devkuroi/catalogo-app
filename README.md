# PromoCatálogo · Catálogo de Productos en Promoción (Node.js MVC)

Aplicación web desarrollada con arquitectura **Modelo-Vista-Controlador (MVC)** sobre **Node.js + Express**, con validación con persistencia, autocompletado inteligente de ubicaciones internacionales y pipeline de Integración Continua con **Git** y **Jenkins**.

> El proyecto se migró desde PHP a Node.js conservando la misma estructura (`app/`, `assets/`, `sql/`, `tests/`), las mismas rutas (`/?r=<ruta>`) y la misma base de datos MySQL.

**Tecnologías:** Express, mysql8, express-session, bcryptjs, EJS, dotenv, Bootstrap 5.

---

## 1. Requerimientos de Código y Funcionalidad

### A. Validación y Persistencia en Formulario de Inscripción
- **Persistencia sin pérdida de datos:** Al diligenciar el formulario de registro (`/?r=registro`), si ocurre algún error de validación (backend o frontend), la información ingresada **no se borra**: se guarda en la sesión (patrón flash) y la vista la vuelve a mostrar en cada campo. Por seguridad, únicamente los campos de contraseña se limpian.
- **Señalizaciones claras y específicas:** Cada campo con error recibe la clase visual `.is-invalid` (borde rojo) junto con un mensaje específico en un contenedor `.invalid-feedback` contiguo al campo.
- **Resumen superior accesible:** Se muestra una alerta con el número exacto de campos que requieren corrección y se enfoca automáticamente el primer elemento erróneo.

### B. Autocompletado de País por Ciudad (Colombia, Italia y Francia)
- **Catálogo ampliado:** Catálogo de ciudades y regiones en `app/models/Ubicacion.js` para **Colombia**, **Italia** y **Francia**, con nombres en español y nativos (*Roma*, *Milán/Milano*, *Florencia/Firenze*, *París*, *Marsella/Marseille*, *Bogotá*, *Medellín*, etc.).
- **Autocompletado automático:**
  - Al escribir o elegir una ciudad conocida (ej. "Roma"), el país se completa con "Italia" y se bloquea visualmente con un candado.
  - El botón "Cambiar ciudad" desbloquea la selección.
  - Normalización insensible a tildes, mayúsculas y espacios múltiples.
  - Reglas de documento dinámicas según el país (Cédula de Ciudadanía en Colombia, Codice Fiscale en Italia, Carte d'Identité en Francia).

### C. "Ver detalles" del Catálogo
- **Modal interactivo con información completa:** el botón "Ver detalles" del catálogo (`/?r=catalogo`) abre un modal accesible con:
  - Título, categoría y badge de descuento (-% OFF).
  - Descripción del producto.
  - Comparativa de precio promocional vs. precio regular.
  - Ahorro exacto y porcentaje de beneficio.
  - Fechas de vigencia y días restantes.
  - Garantía del producto y botón de acción.

---

## 2. Estructura del Proyecto

```
catalogo-app/
├── index.js              # Punto de entrada (Express, sesiones, rutas)
├── package.json
├── .env                  # Variables de entorno (no se versiona)
├── .env.example          # Plantilla de variables de entorno
├── Jenkinsfile           # Pipeline de CI
├── app/
│   ├── config/           # config.js (ajustes) y db.js (pool MySQL)
│   ├── core/             # Router, Session, Controller base y helpers
│   ├── controllers/      # Home, Auth, Catalogo, Admin, Error
│   ├── models/           # Usuario, Producto, Ubicacion
│   └── views/            # Vistas EJS (layouts, partials, auth, catalogo, admin)
├── assets/               # CSS, JS del cliente e imágenes
├── sql/                  # database.sql
└── tests/                # run_tests.js
```

---

## 3. Requerimientos DevOps: Git y Jenkins

### A. Gestión de Versiones (Git)
El historial del repositorio está estructurado en commits semánticos:
1. `refactor: estructurar proyecto bajo arquitectura MVC y Front Controller`
2. `feat(registro): implementar persistencia de datos y mensajes de error específicos por campo`
3. `feat(ubicacion): catálogo de ciudades de Colombia, Italia y Francia con autocompletado automático de país`
4. `fix(catalogo): corregir botón 'Ver detalles' desplegando modal con información detallada del producto`
5. `ci(devops): agregar Jenkinsfile declarativo y suite de pruebas automatizadas para integración continua`
6. `feat: migración del proyecto de PHP a Node.js (Express, mysql2, EJS)` (rama `migracion-node`)

**Modificación visible verificable:** en el pie de página se muestra el distintivo `v1.2.0 CI/CD Jenkins` y las banderas de Colombia, Italia y Francia.

### B. Integración Continua (Jenkins CI)
El `Jenkinsfile` declarativo ejecuta en cada commit / push:
1. **Checkout & Entorno:** verificación de las versiones de Git, Node.js y npm.
2. **Instalación de dependencias:** `npm ci`.
3. **Linting de sintaxis:** `node --check` sobre todos los archivos `.js` (excluyendo `node_modules`).
4. **Pruebas automatizadas:** `npm test` (runner nativo de Node), que valida:
   - Normalización de texto (tildes y mayúsculas).
   - Autocompletado de ciudades (Roma → Italia) y ciudades presentes en dos países (Florencia).
   - Validación de países soportados y patrón de documento de Colombia.
   - Helpers de formato (`precio`, `e`, `url`).
   - Que todas las vistas EJS compilen sin errores de sintaxis.
5. **Auditoría de seguridad:** presencia de los archivos clave y verificación de que `.env` no esté versionado.
6. **Empaquetado y artefacto:** generación de `dist_promocatalogo.zip` / `.tar.gz`.

> El agente de Jenkins debe tener **Node.js** instalado.

---

## 4. Instalación y Ejecución Local

### Requisitos
- [Node.js](https://nodejs.org/) 18 o superior
- MySQL (por ejemplo, el de XAMPP)

### Pasos
1. **Instala las dependencias:**
   ```bash
   npm install
   ```
2. **Crea la base de datos:** enciende MySQL (XAMPP), entra a <http://localhost/phpmyadmin>, crea la base `catalogo_db` e importa `sql/database.sql`.
3. **Configura las variables de entorno:** copia `.env.example` a `.env` y ajusta los valores:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=catalogo_db
   SESSION_SECRET=una_clave_cualquiera
   PORT=3000
   ```
   En XAMPP, el usuario `root` no tiene contraseña por defecto.
4. **Inicia la aplicación:**
   ```bash
   npm start
   ```
5. Abre <http://localhost:3000>.

### Ejecutar las pruebas
```bash
npm test
```

### Credenciales de Prueba Demo
| Rol | Correo | Contraseña | País | Ciudad |
|---|---|---|---|---|
| **Administrador** | `admin@catalogo.com` | `Admin123*` | Colombia | Cali |
| **Usuario** | `usuario@catalogo.com` | `Usuario123*` | Italia | Roma |

Las cuentas demo se crean automáticamente al abrir la pantalla de login mientras `modo_demo` esté en `true` (`app/config/config.js`). **Ponlo en `false` antes de publicar en producción.**
