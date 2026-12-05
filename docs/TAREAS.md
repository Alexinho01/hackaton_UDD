# Tareas por persona

Cómo usarlo: `git pull`, crear tu rama (`nombre/feature`) y decirle a tu Claude: **"Haz mi tarea de docs/TAREAS.md, sección <tu usuario>. Lee antes docs/ARQUITECTURA.md."**
Al terminar: `checker` en OK → PR o merge a `main` → avisar al grupo.

**Por ahora no hay clave de Claude.** Las rutas `api/` se construyen primero con respuestas simuladas realistas que cumplen los tipos de `src/types.ts`, detrás de una función fácil de reemplazar (`generarFicha`, `ejecutarAgente`). La llamada real a Claude se conecta después, sin cambiar el contrato.

---

## GodSlayer32: Inicio y Atención (rol A)
Rama: `godslayer32/atencion`

1. **`src/estado/`**: context de React con pacientes (desde `data/pacientes.json`), fichas y derivaciones; persiste en `localStorage`. Expone `guardarFicha`, `guardarDerivacion`, `obtenerPaciente`.
2. **`src/pantallas/Inicio.tsx`**: lista de pacientes del día de la Posta Rural Las Palmas (nombre, edad, motivo si ya tiene ficha, estado: sin atender / atendido / derivado). Tocar uno lleva a `/atencion/:id`. Estado vacío si no hay pacientes.
3. **`src/pantallas/Atencion.tsx`**, en tres pasos en la misma pantalla:
   - **Dictar:** botón grande de micrófono con Web Speech API (`es-CL`, resultados intermedios visibles). Si el navegador no la soporta, mostrar un cuadro de texto para escribir. Botón "Armar ficha".
   - **Cargando:** mientras responde `/api/ficha`.
   - **Revisar:** ficha editable (motivo, síntomas, signos vitales, medicamentos), alertas arriba (roja/amarilla, con su razón y si vienen de "regla" o "IA") y la sugerencia de derivación con prioridad. Botones **"Derivar"** (guarda la ficha y navega a `/derivacion/:id`) y **"Cerrar sin derivar"**.
   - Error: mensaje claro y botón reintentar, sin perder lo dictado.
4. Mientras `/api/ficha` no exista, usar una `Ficha` de ejemplo fija (caso Don Luis) detrás de una constante fácil de quitar.

Listo cuando: se puede dictar, ver la ficha, editarla y apretar Derivar, con estados cargando/vacío/error.

---

## Clubbeb: IA de la ficha (rol B)
Rama: `clubbeb/ficha`

1. **`api/_lib/reglas.ts`**: función pura `evaluarReglas(signos: SignosVitales, paciente: Paciente): Alerta[]` con `fuente: 'regla'`. Mínimo: PA ≥ 180/110 roja, ≥ 160/100 amarilla; SatO2 < 92 roja; FC > 120 o < 50 roja; temperatura ≥ 39 roja en < 5 o > 65 años, amarilla en el resto; glicemia > 300 o < 70 roja. Mayor de 75 años sube la severidad de amarilla a roja en PA.
2. **`api/ficha.ts`**: recibe `{ paciente, transcripcion }`. **Primera versión sin Claude:** `generarFicha` extrae signos vitales con expresiones regulares simples ("presión 170 100", "saturación 91", "temperatura 39,2") y arma el resto con plantillas por caso; las alertas salen de `evaluarReglas`. **Después**, `generarFicha` llama a Claude (`claude-opus-5-5`, `messages.parse` con esquema Zod que calce con `Ficha`, effort `low`, `fallbacks: "default"` con la beta `server-side-fallback-2026-07-01`), junta las alertas de la IA con las de `evaluarReglas` sin duplicar y devuelve la `Ficha`.
   - Prompt de sistema: asistente para TENS de posta rural en Chile; extrae solo lo dicho, no inventa valores; señales de alarma con razón breve; sugiere derivar con prioridad y especialidad; nunca diagnostica ni receta; lenguaje clínico simple en español de Chile.
   - Errores: 400 sin transcripción, 502 si Claude falla, con `{ error }`.
3. Probar con las transcripciones de los 3 casos de la sección 7 de la arquitectura y dejarlas en `api/_lib/casos-prueba.ts`.

Listo cuando: los 3 casos devuelven una `Ficha` válida y Don Luis sale con alerta roja y prioridad alta.

---

## Alexinho01: Agente de derivación (rol C)
Rama: `alexinho01/derivacion`

1. **`api/_lib/herramientas.ts`**: herramientas simuladas con Zod (`betaZodTool`), leyendo `data/`, con demoras de 0,5 a 1,5 s: `buscar_hospital`, `pedir_hora` (sin cupo la primera vez en el hospital más cercano si la prioridad es alta), `coordinar_traslado`, `avisar_familiar`, `enviar_a_medico`, `redactar_mensaje_paciente`.
2. **`api/derivacion.ts`**: **primera versión sin Claude:** `ejecutarAgente` recorre las herramientas en orden fijo (incluido el reintento de hora) y emite los mismos pasos por NDJSON. **Después**, `ejecutarAgente` usa Tool Runner con `claude-opus-5-5`, effort `medium`; cada herramienta emite un `PasoDerivacion` por NDJSON (`en_curso` y luego `ok`, `reintento` o `error`); al final, `{ fin: Derivacion }`.
3. **`src/pantallas/Derivacion.tsx`**: línea de tiempo que se llena en vivo; al terminar, resumen (hospital, hora, traslado, familia avisada) y vista previa del mensaje al paciente con botones "Aprobar y enviar" y "Editar". Aprobar navega a `/paciente/:id`.

Listo cuando: el caso Don Luis muestra el reintento de hora y termina con el mensaje aprobado.

---

## feeerog: Tema, datos y vista del paciente (rol D)
Rama: `feeerog/paciente`

1. **`src/theme.ts`**: revisar la versión inicial y ajustar con la skill `ui-ux-pro-max`: contraste AA, tamaños de letra grandes (el TENS puede usar tablet con guantes o con prisa), colores para alerta roja, amarilla y ok.
2. **`data/`**: revisar que los 7 pacientes, la red de salud y los traslados sean creíbles (nombres, edades, medicamentos comunes, distancias reales de zona rural). Nada de "Test" ni "Lorem".
3. **`src/pantallas/Paciente.tsx`**: vista que imita un chat de WhatsApp en un marco de celular. Muestra el mensaje aprobado de la derivación: por qué lo derivan (en palabras simples), dónde y a qué hora, cómo llega, qué hacer con sus medicamentos y a quién llamar. Botón grande **"Escuchar"** que lo lee con `speechSynthesis` (voz en español; si no hay, ocultar el botón). Estado vacío si no hay mensaje aprobado.
4. Mientras no exista la derivación real, usar un mensaje de ejemplo fijo para Don Luis.

5. **App instalable en el celular:** `public/manifest.webmanifest` (nombre, colores de `theme.ts`, `display: "standalone"`), íconos de 192 y 512 px, `<link rel="manifest">`, `theme-color` y `apple-touch-icon` en `index.html`, y viewport con `viewport-fit=cover`. Sin service worker (no hace falta para la demo).

Listo cuando: la vista se ve como un celular, el audio se escucha, respeta `theme.ts` y la app se puede agregar a la pantalla de inicio del celular y abre en pantalla completa.
