# Bitácora de cubiertas-app

Registro del plan, lo hecho, las decisiones y lo pendiente. Se actualiza en cada paso.

**Qué es:** backend para una gomería/venta de cubiertas. Controla el stock con su costo de compra,
registra ventas (forma de pago, cliente) y permite calcular ganancias por período.

**Stack:** Node 24 · Express 5 · Prisma 7 + PostgreSQL · Zod 4

---

## Convenciones

- **Commits:** `Fase N: descripción en español`. Solo figura la cuenta `ulisesduarte`, sin coautores.
- **Capas:** ruta → validador (Zod) → controller → service → base de datos.
  - El controller solo recibe y responde. La lógica va en el service.
  - Los errores de negocio se lanzan con `AppError(mensaje, status)` y `errorHandler` los responde.
- **Nada se borra:** productos y clientes se desactivan (`active: false`) y las ventas se anulan (`ANULADA`).
- **Plata:** siempre `Decimal(12,2)`, nunca números comunes de JavaScript. En el JSON los importes llegan como texto (`"72000"`).
- **Fechas:** la base guarda en UTC (3 horas adelantada) y se queda así: es el mismo momento, y no depende de dónde esté el servidor. Los filtros y reportes usan la hora de Argentina (`-03:00`).
- **`shortcut:`:** comentario que marca un atajo con un límite conocido y dice cuándo mejorarlo.

---

## Plan por fases

| Fase | Objetivo | Estado |
|---|---|---|
| 0. Fundamentos | Express, .env, Git, conexión a PostgreSQL | ✅ |
| 1. Modelado | Prisma 7, tablas, relaciones, migraciones | ✅ |
| 2. CRUD base | Productos y clientes, validación (Zod), errores centralizados | ✅ |
| 3. Stock y ventas | Transacciones, bloqueo de filas, snapshot de precios | ✅ |
| 4. Seguridad | Login (JWT), roles, helmet, rate limiting, CORS | ✅ |
| 5. Analítica | Ganancia por período, más vendidos, ventas por tipo de cliente | ✅ |
| 6. Excel | Planilla de ventas del dueño y descarga en .xlsx | ✅ |
| 7. Frontend | React + Vite + Tailwind: formularios, tablas, dashboard | ✅ |
| 8. Cierre | Contraseñas, copias de seguridad, registro de errores, despliegue | 🔄 en curso |

### Fase 3: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| — | Ingresos y ajustes de stock con costo promedio ponderado | ✅ | `4716d63` |
| — | Crear ventas (transacción, bloqueo, snapshot de precios) | ✅ | `c6887ed` |
| — | Correcciones de la revisión técnica | ✅ | `42bf821` |
| 1 | Listar y ver ventas, con filtro de fechas en hora argentina | ✅ | `21cec20` |
| 2 | Anular ventas (devuelve stock, movimiento ANULACION) | ✅ | `e2f7fb5` |
| 3 | Historial de movimientos de stock por producto | ✅ | `cb5a566` |
| 4 | Arreglos chicos (ver abajo) | ✅ | `63089b8` |
| 5 | Primeros tests automáticos (`node:test`) con base separada | ✅ | `d453031` |

**Paso 4, arreglos chicos:**
- Las ventas guardan `unitCost` en su movimiento `VENTA` (antes quedaba `null`). Las ventas anteriores siguen en `null`.
- Cambiar el costo a mano (`PATCH` con `costPrice`) **sigue permitido**, porque es la única forma de corregir un costo mal cargado. Pero ahora deja un movimiento `AJUSTE` de cantidad 0 con el motivo `Cambio de costo: X → Y`.
  - Plan original: prohibirlo. Se descartó porque los ajustes de stock no cambian el costo, así que un error de carga no se podría corregir.
- Se sacó el parámetro `data` que sobraba en `deactiveCustomer`.

### Fase 4: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| 1 | Usuarios: tabla, rol y contraseña cifrada, comando `create-owner` | ✅ | `78a5e89` |
| 2 | Login con email y contraseña, devuelve un JWT | ✅ | `00e9add` |
| 3 | Permisos: exigir el JWT y revisar el rol en cada ruta; crear empleados | ✅ | `2912edb` |
| 3b | Límite de descuento del empleado (10 %) | ✅ | `4493b34` |
| 3c | Ver usuarios y dar de baja | ✅ | `d34f1c3` |
| 4 | Guardar qué usuario hizo cada venta y movimiento | ✅ | `3ec1540` |
| 4b | Correcciones de la revisión (centavos, mensaje del límite, `.gitignore`) | ✅ | `2628ed1` |
| 5 | Ocultar costos al empleado | ✅ | `76a031f` |
| 6 | Límite de intentos de login, helmet, CORS y dependencias con fallas conocidas (`npm audit fix`) | ✅ | `6c68482` |

**Permisos:**

| Acción | Dueño | Empleado |
|---|---|---|
| Ver productos, vender, ver ventas, cargar y editar clientes | ✅ | ✅ |
| Ver costos y reportes | ✅ | ❌ |
| Hacer descuentos | ✅ | hasta 10 % |
| Desactivar o reactivar clientes | ✅ | ❌ |
| Anular ventas | ✅ | ❌ |
| Crear, editar o desactivar productos | ✅ | ❌ |
| Ingresos, ajustes e historial de stock | ✅ | ❌ |
| Ver, crear y dar de baja usuarios | ✅ | ❌ |

**Crear el primer dueño:** `npm run create-owner` desde `server/`. La contraseña no se ve al escribirla.

**Si el dueño se olvida su contraseña:** `npm run reset-password` desde `server/`.

### Fase 5: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| 1 | Resumen de un período: ventas, costo y ganancia | ✅ | `50719a6` |
| 2 | Gastos y ganancia neta | postergado (ver Pendientes) | |
| 3 | Mes a mes y semana a semana | ✅ | `16ecc63` |
| 4 | Rankings: cubierta, marca, forma de pago, tipo de cliente | ✅ | `3ff1bdf` |
| 5 | Stock crítico (lista de cubiertas a reponer) | descartado: se compra para vender, no para acumular. También se sacó el campo `minStock` | `b482d8a` |

### Fase 6: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| 1 | Planilla de ventas, resumen por año y descarga en Excel | ✅ | `edbfc2e` |

### Fase 7: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| 1 | Base de las pantallas, login y menú según el rol | ✅ | `91174a3` |
| 2 | Cubiertas: ver y buscar; el dueño carga, edita y suma stock | ✅ | `d66603f` |
| 3 | Clientes: ver, buscar, cargar y editar; el dueño desactiva | ✅ | `7249aaa` |
| 4 | Vender: cubiertas, cliente, pago, descuento y total | ✅ | `d8acead` |
| 5 | Ventas: historial por período, detalle y anulación | ✅ | `ac0c894` |
| 6 | Reportes: resumen, comparación, rankings, planilla estilo Excel y botón "Crear Excel" | ✅ | `225f313` |
| 7 | Usuarios: alta y baja de empleados | ✅ | `6233ff0` |

### Fase 8: pasos

| # | Paso | Estado | Commit |
|---|---|---|---|
| 1 | Contraseñas temporales, cambiar la propia y reactivar cuentas | ✅ | `ccd4f00` |
| 2 | Copias de seguridad de la base | salteado por ahora | |
| 2b | Identidad de Ruedas Corban: logo, colores y menú de usuario | ✅ | `871d81f` |
| 3 | Registro de errores en un archivo | pendiente | |
| 4a | Preparar la app para publicarla: una sola dirección, receta de Render e íconos para el celular | ✅ | `94b68e5` |
| 4b | Base en Neon, en blanco y con el usuario dueño | ✅ | (sin código) |
| 4b2 | Menú del celular en una sola barra desplegable | ✅ | `f8ad0e6` |
| 4c | Publicar en Render: https://ruedas-corban.onrender.com | ✅ | (sin código) |
| 4d | Sacar el código de las cubiertas y avisar si están repetidas; Vender muestra todas sin buscar | ✅ | (hash en el próximo paso) |

**Uso previsto:** dos personas, más desde el celular que desde la compu.

**Cómo abrir la app:** hacen falta dos terminales, una con `npm run dev` en `server/` y otra con `npm run dev` en `client/`. Después, abrir `http://localhost:5173`. La primera vez, `npm install` en cada carpeta.

---

## Tests

- **Cómo correrlos:** `npm test` desde `server/`. Antes de cada corrida, `pretest` aplica las migraciones a la base de tests.
- **Base separada:** `ruedas_test`, configurada en `server/.env.test`. Ese archivo no se sube porque tiene la contraseña; el modelo está en `.env.test.example`.
- **Guardia de seguridad:** los tests se niegan a correr si la base no termina en `_test`, porque borran todo con `TRUNCATE` antes de cada test.
- **Qué prueban** (`server/test/sale.test.js`):
  1. Vender descuenta el stock y anular lo devuelve. Anular dos veces da 409.
  2. Anular después de un ingreso a otro precio recalcula el costo promedio (55.000 → 52.500).
  3. Sin stock suficiente, la venta se rechaza y no cambia nada (la transacción se deshace).
- **Contraseñas** (`auth.test.js` y `permissions.test.js`): cambiarla pide la actual y cierra las otras sesiones; con una temporal no se usa ninguna ruta hasta elegir la propia; sirve solo la última temporal.
- **Cubiertas** (`server/test/product.test.js`): no se carga dos veces la misma, salvo que la otra esté desactivada.
- **Usuarios** (`server/test/user.test.js`): la contraseña se guarda cifrada y no sale en las respuestas; no se repiten emails.
- **Login** (`server/test/auth.test.js`): el pase es válido y vence a las 12 h; clave incorrecta, email inexistente y usuario desactivado responden igual.
- **Permisos** (`server/test/permissions.test.js`): cada ruta con cada rol, sin pase, y con pases vencidos o falsos. Al agregar una ruta, sumarla a la lista del test.
- **Protecciones** (`server/test/security.test.js`): el login se frena después de 10 intentos fallidos; CORS y encabezados de seguridad.
- **Reportes** (`server/test/report.test.js`): ganancia con descuento, anuladas, cambio de costo posterior, pérdida, período vacío, corte del día en hora argentina, y que el Excel tenga lo mismo que la planilla.
- **Pantallas** (`client/test/`, con `npm test` desde `client/`): los buscadores de cubiertas y de clientes, la lectura de importes, la cuenta del total de una venta y los períodos en hora argentina.
- Los archivos corren de a uno (`--test-concurrency=1`) porque comparten la base.
- En los tres de ventas se verifica la regla de oro: la suma de movimientos = stock.

---

## Endpoints

Todo lo que empieza con `/api` pide el encabezado `Authorization: Bearer <token>`, menos el login.

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/health` | Estado del servidor y de la base |
| POST | `/api/auth/login` | Entra con email y contraseña; devuelve `token` y los datos del usuario |
| POST | `/api/auth/password` | Cambia la contraseña propia (pide la actual); devuelve un `token` nuevo |
| GET | `/api/users` | Lista los usuarios, también los desactivados (solo dueño) |
| DELETE | `/api/users/:id` | Desactiva un usuario (solo dueño, y no a sí mismo) |
| POST | `/api/users` | Crea un usuario y devuelve su contraseña temporal (solo dueño; sin aclarar el rol, queda `EMPLEADO`) |
| POST | `/api/users/:id/temporary-password` | Le pone una contraseña temporal nueva (solo dueño, y no a sí mismo) |
| POST | `/api/users/:id/reactivate` | Reactiva una cuenta dada de baja (solo dueño) |
| GET | `/api/products` | Lista los productos activos |
| GET | `/api/products/:id` | Un producto |
| POST | `/api/products` | Crea un producto (si trae stock, crea un INGRESO "Stock inicial") |
| PATCH | `/api/products/:id` | Edita un producto |
| DELETE | `/api/products/:id` | Desactiva un producto |
| POST | `/api/products/:id/ingresses` | Ingreso de mercadería: suma stock y recalcula el costo promedio |
| POST | `/api/products/:id/adjustments` | Ajuste de stock (+/-) con motivo |
| GET | `/api/products/:id/movements` | Historial de stock del producto, con quién hizo cada movimiento |
| GET | `/api/customers` | Lista los clientes activos |
| GET | `/api/customers/:id` | Un cliente |
| POST | `/api/customers` | Crea un cliente |
| PATCH | `/api/customers/:id` | Edita un cliente |
| DELETE | `/api/customers/:id` | Desactiva un cliente |
| GET | `/api/sales?from=AAAA-MM-DD&to=AAAA-MM-DD` | Lista ventas (fechas opcionales, hora AR) |
| GET | `/api/sales/:id` | Una venta con ítems, productos, cliente, quién vendió (`user`) y, si se anuló, quién y cuándo (`stockMovements`) |
| POST | `/api/sales` | Crea una venta |
| POST | `/api/sales/:id/cancel` | Anula una venta |
| GET | `/api/reports/summary?from=AAAA-MM-DD&to=AAAA-MM-DD` | Resumen del período (solo dueño): `sales`, `units`, `revenue` (cobrado, con el descuento ya restado), `discounts`, `cost`, `profit` (sin descontar gastos) |
| GET | `/api/reports/periods?group=month&from=...&to=...` | Lo mismo, mes a mes (`month`, por defecto), semana a semana (`week`) o año a año (`year`). `start` es el primer día de cada período (solo dueño) |
| GET | `/api/reports/ranking?by=product&from=...&to=...` | Ranking por `product` (por defecto), `brand`, `paymentMethod` o `customerType`, de más a menos cubiertas vendidas (solo dueño) |
| GET | `/api/reports/sales?from=...&to=...` | La planilla: una fila por cubierta vendida, con cliente, forma de pago, quién vendió, costo y ganancia (solo dueño) |
| GET | `/api/reports/sales/excel?group=month&from=...&to=...` | Descarga `ventas.xlsx` con la planilla y el resumen, agrupado como en `periods` (solo dueño) |

---

## Decisiones técnicas (y por qué)

- **Snapshot de precios:** cada `SaleItem` guarda su `unitPrice` y `unitCost`. Así la ganancia de una venta vieja no cambia si después se actualizan los precios.
- **Costo promedio ponderado** (`weightedCost` en `stock.service.js`): al entrar mercadería se mezcla el costo del stock que ya había con el de lo que entra. Ejemplo: 3 a $50.000 + 2 a $60.000 = $54.000 c/u. Se usa en ingresos y en anulaciones, que devuelven las cubiertas con el costo que tenían al venderse.
- **Transacciones:** venta, anulación, ingreso y ajuste pasan "todo o nada" (`prisma.$transaction`).
- **Bloqueo de filas (`FOR UPDATE`):** evita que dos operaciones simultáneas lean el mismo stock y lo pisen. En la anulación también se bloquea la venta, para que no se anule dos veces.
- **Bloquear en orden de id:** evita deadlocks, que es cuando dos operaciones quedan esperándose para siempre.
- **La suma de movimientos = stock:** `StockMovement` registra todo con signo (+ entra, − sale). Sirve para auditar. Verificado el 2026-12-20 con los 3 productos.
- **`validate(schema, "query")`:** en Express 5 `req.query` es de solo lectura, por eso los filtros validados van a `req.validQuery`.
- **Cambio de costo con registro:** editar `costPrice` deja un `AJUSTE` de cantidad 0 en el historial. No altera el stock (la suma de movimientos sigue dando el stock), pero deja asentado cuándo y de cuánto a cuánto cambió.
- **Contraseñas con `scrypt`** (`utils/password.js`): se guarda `sal:hash`, nunca la contraseña. Viene con Node, no hace falta instalar nada.
- **`passwordHash` oculto por defecto:** `omit` en `config/prisma.js` lo saca de todas las consultas. Solo el login lo pide a propósito.
- **JWT:** el pase lleva solo el id del usuario y vence a las 12 h. El rol se consulta en la base en cada pedido (paso 3), así un cambio de rol o una baja valen al instante.
- **`JWT_SECRET`** firma los pases. Está en `.env` (no se sube). Si se cambia, todos tienen que volver a entrar.
- **Contraseñas temporales:** las inventa la app, distintas cada vez, y se muestran una sola vez. Quien entra con una está obligado a elegir la suya (`requireOwnPassword`). No se manda un mail con un link porque la app corre en una sola compu y haría falta un servicio de correo; se puede sumar al publicarla.
- **Cambiar la contraseña cierra las sesiones:** el pase lleva la fecha del último cambio (`passwordChangedAt`) y `requireAuth` rechaza los que no coinciden.
- **Login sin pistas:** mismo mensaje y misma demora si falla el email o la contraseña, para que nadie averigüe quién tiene cuenta.
- **Cerrado por defecto:** `requireAuth` está en `app.js` antes de todas las rutas. Una ruta nueva nace protegida aunque uno se olvide.
- **Límite de descuento** (`EMPLOYEE_MAX_DISCOUNT` en `sale.service.js`): sin él, un empleado podía vender a $0 con un descuento del 100 %. Se calcula sobre el total de la venta. El descuento acepta hasta 2 decimales, como la base.
- **Baja de usuarios:** se desactivan, no se borran, para no perder quién hizo cada cosa. El pase que ya tenían deja de servir al instante. Nadie puede desactivarse a sí mismo. Si dos dueños se dieran de baja entre sí a la vez no quedaría ninguno: se arregla con `npm run create-owner` y otro email.
- **Quién hizo qué** (`userId` en `Sale` y `StockMovement`): sale siempre del pase, nunca de lo que manda la persona. Quien anuló queda en el movimiento `ANULACION`. Está vacío en lo anterior al paso 4, porque no se registraba. `onDelete: Restrict`: la base no deja borrar a un usuario con historial.
- **Costos ocultos** (`hideCosts` en `middlewares/auth.js`): al empleado se le sacan `costPrice` y `unitCost` de toda respuesta, en un solo lugar. Las ventas los siguen guardando. **Si se agrega un campo con costos o ganancias y otro nombre, sumarlo a `COST_FIELDS`** o dejar esa ruta solo para el dueño.
- **Límite de login** (`auth.routes.js`): 10 intentos fallidos cada 15 minutos por conexión (IP); después responde 429. Entrar bien no gasta intentos. La cuenta vive en memoria: reiniciar la app la pone en cero.
- **CORS:** desde un navegador solo puede usar la app la página de `CORS_ORIGIN` (`.env`). Si falta, se usa `http://localhost:5173`, la de Vite. No reemplaza al login: programas como Postman no pasan por CORS.
- **Dependencias con fallas:** `npm audit` marca 4 que vienen con la herramienta `prisma` (`mysql2` y `effect`). La app no las carga al funcionar. El arreglo pide Prisma 8, que es un cambio grande.
- **Ganancia de un período** (`report.service.js`): suma del total de las ventas `COMPLETADA` menos el costo que tenían las cubiertas al venderse. Una venta anulada sale del período en que se vendió, aunque se anule después.
- **`dateRange`** (`sale.service.js`): arma el filtro de fechas en hora argentina. Lo comparten el listado de ventas y los reportes, así un mismo día significa lo mismo en los dos.
- **Mes a mes y semana a semana** (`listPeriods` en `report.service.js`): las semanas van de lunes a domingo. Los períodos sin ventas que quedan en el medio salen en cero, para que no parezca que faltan. Si el rango corta un mes o una semana, ese período sale incompleto.
- **Rankings** (`getRanking` en `report.service.js`): el descuento es de toda la venta, así que se reparte entre los ítems en proporción a su precio. El último se lleva el resto, para que la suma dé igual que el resumen. Las marcas se juntan sin distinguir mayúsculas; un error de tipeo sigue apareciendo aparte. Las ventas sin cliente salen como "Cliente sin datos".
- **Excel** (`excel.service.js`): sale de las mismas funciones que la planilla y el resumen, así que siempre coinciden. Los importes van como números y las fechas en hora argentina. Se usa `write-excel-file` y no `exceljs`, que sumaba 3 dependencias con fallas conocidas.
- **Pantallas** (`client/`): Vite le pasa al servidor lo que empieza con `/api`, así la pantalla no necesita saber su dirección. La sesión se guarda en `sessionStorage`: aguanta una recarga y se borra al cerrar la pestaña. El menú según el rol es solo comodidad; el permiso lo controla el servidor. La letra es Bahnschrift, que ya viene con Windows.
- **Pantalla de Vender** (`Sell.jsx`): al entrar muestra todas las cubiertas, con las que no tienen stock al final, y el buscador las filtra. Manda qué cubiertas y cuántas, nunca el precio, que lo pone el servidor. El total de la pantalla es un aviso; el resumen final muestra el que guardó el servidor. Si el servidor no responde, pide revisar el stock antes de repetir, para no vender dos veces.
- **Límite de descuento:** el número está en `sale.service.js`, que es el que manda, y en `client/src/cart.js`, que solo avisa. Si cambia, cambiar los dos.
- **Publicación (Render + Neon, planes gratis):** Render corre la app y Neon guarda la base. En Render hay un solo programa: el servidor entrega también las pantallas ya armadas (`client/dist`). La receta está en `render.yaml`; las claves no van ahí.
- **Dos bases separadas:** la app publicada usa Neon y empezó en blanco. La de la compu (`ruedas`) quedó con los datos de prueba y sirve para desarrollar: lo que se carga en una no aparece en la otra.
- **Dirección de Neon:** está en `server/.env.neon` (ignorado por Git) y en Render. Se usa la directa, sin `-pooler`.
- **Identidad de Ruedas Corban:** el logo es una cubierta abierta que forma una C, con la llanta en rojo (`client/public/logo.svg`; también es el ícono de la pestaña). Los colores están en `client/src/index.css`: rojo, negro, gris y blanco.
- **El rojo tiene dos usos:** `marca` para la identidad (logo, entrada, sección abierta) y `alerta` para errores, pérdidas y lo que no se puede deshacer. Lo que salió bien va en negro, para que no parezca un error.
- **Menú en el celular** (`Layout.jsx`): una barra de 56 px con el logo y un botón que dice la sección abierta y despliega el resto. Es el mismo menú de la compu mostrado de otra forma, no una copia. En `index.css`, `md` pide ancho y también altura, para que un celular acostado siga con esta versión.
- **Menú de usuario** (`UserMenu.jsx`): usa `popover`, que ya trae el navegador. El ícono es rojo para el dueño y gris para el empleado.
- **Fechas en las pantallas** (`dates.js`): siempre en hora argentina, aunque la compu tenga otra zona horaria.
- **Pantalla de Reportes** (`Reports.jsx`): solo muestra lo que calcula el servidor, así coincide con el Excel. El Excel baja las fechas elegidas y su resumen usa la misma división (semana, mes o año) que se ve en pantalla.
- **`useApi.js` y `Period.jsx`:** pedir datos y elegir fechas, compartido por Ventas y Reportes. Los datos se muestran solo si son de las fechas elegidas.
- **`ListPage.jsx`:** la pantalla con buscador, lista y ventanas que comparten Cubiertas, Clientes y Usuarios. Cada sección le pasa sus propios componentes.
- **Sesión vencida:** si el servidor responde 401, `api.js` avisa y `App.jsx` vuelve al login con un mensaje.
- **Importes en los formularios** (`format.js`): se escriben como texto, `80.000` o `80.000,50`. Un campo numérico del navegador leería `80.000` como 80. `80.5` se rechaza porque no se sabe si son miles o centavos.
- **Cubiertas sin código:** nadie lo escribe ni lo ve. La columna `sku` sigue en la base y Prisma la completa sola con un valor único. Lo que identifica a una cubierta es marca + modelo + medida: `createProduct` responde 409 si ya hay una activa igual, sin importar mayúsculas. Solo se controla al cargar, no al editar.
- **Editar una cubierta** manda solo lo que cambió, para no pisar un costo que se actualizó mientras la ventana estaba abierta.
- **401 y 403:** 401 = no sé quién sos (`requireAuth`). 403 = sé quién sos, pero no podés (`requireOwner`).
- **404 antes que lista vacía:** el historial de un producto que no existe devuelve 404, no `[]`.

---

## Pendientes conocidos (para fases futuras)

- **Reactivar cubiertas y clientes:** desde la app no se puede.
- **Combustible de las entregas (futura actualización):** es el único gasto del negocio; no hay alquiler ni sueldos. Idea: registrar cada viaje, aparte de las ventas, y calcular km ÷ km por litro × precio del litro, guardando el precio de ese día. Hasta entonces, `profit` no lo descuenta.
- **A evaluar si el negocio lo necesita:** proveedores y compras con factura, pagos combinados (una parte en efectivo y otra con transferencia), cuenta corriente (fiado), buscar por medida (205/55 R16), normalizar marcas, motivo de la anulación, anulación parcial.
- **`TRUST_PROXY`:** publicada, se comprobó que el límite de login no se saltea inventando IP. Falta comprobar que cuente por separado a dos personas en redes distintas.
- **Prisma 8:** evaluar la actualización, que corrige las 4 dependencias con fallas.
- **Paginación** en listados (marcado con `shortcut:`).
- **Horario de verano:** si Argentina lo vuelve a usar, cambiar `AR_OFFSET` en `sale.service.js`.
