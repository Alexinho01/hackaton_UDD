# Hackathon 24 h

## Reto (completar al arrancar)
- **Problema:** Track 04 "Industrias Olvidadas": software o agentes de IA para sectores que operan como en 1998 y para quien hace el trabajo duro. Idea: asistente por voz para el TENS de una posta rural. Dicta la atención, la IA arma la ficha, detecta señales de alarma y sugiere derivar (decide el humano); el médico recibe la derivación priorizada y el paciente recibe indicaciones simples por mensaje y audio.
- **Criterios de evaluación:** impacto en la sociedad 35 %, creatividad 25 %, funcionalidad 25 %, complejidad 15 %
- **Entregables y hora límite:** app completa (PMV) + diagrama de arquitectura para los jueces + pitch. Entrega domingo 06-12 a las 12:00. Cronograma en `docs/ARQUITECTURA.md` sección 9.
- **Plataforma y stack elegido:** web (Vite + React + TS, deploy en Vercel), API de Claude vía función serverless, dictado con Web Speech API, datos demo en `data/`

Mientras esté en _pendiente_, lo primero es el checklist de arranque.

**Arquitectura, contratos y dueños de cada carpeta: `docs/ARQUITECTURA.md`. Leerlo antes de cualquier tarea de código.**

## Checklist de arranque (hora 0 a 1)
1. Pedir el enunciado y las bases; completar la sección Reto.
2. Leer los criterios de evaluación y ordenar todo según ellos.
3. Proponer el flujo principal (happy path) y 3 a 5 pantallas o vistas como máximo. El equipo aprueba.
4. Crear la base del proyecto, `theme.ts` y los datos demo; primer commit.
   - **Expo:** el template por defecto (SDK 58) trae errores de tipos y lint. Usar `npx create-expo-app@latest --template blank-typescript` y agregar Expo Router (`npx expo install expo-router`), o borrar el código de ejemplo del template por defecto.
   - Correr `npx expo lint` una vez para que instale ESLint (o `npm run lint` en web).
   - Primer commit recién cuando `checker` dé `OK`.
5. Repartir tareas cortas a `dev`.

## Tiempos (24 h)
- **Hora 1:** alcance cerrado. Lo que no esté en la lista no se hace.
- **Hora 12:** demo de punta a punta funcionando, aunque sea fea.
- **Hora 16:** congelar features. Desde acá solo pulir, arreglar y probar.
- **Hora 20:** README, pitch y video o capturas listos.
- **Última hora:** nada de cambios grandes. Solo ensayar la demo.
- `main` siempre funciona. Commits chicos y seguidos.

## Roles (obligatorio)
- **Tú (Opus) = arquitecto + director de diseño.** Decides alcance, pantallas, flujo y dirección visual. Divides en tareas cortas y revisas. NO escribes código largo ni lees archivos grandes.
- **`dev` (Sonnet)** = implementa. Spec corta: archivo, qué muestra, estados (cargando/vacío/error), interacción.
- **`Explore` (Haiku)** = lee/busca archivos y docs; devuelve resumen.
- **`checker` (Haiku)** = corre el chequeo de tipos y lint; reporta solo errores.

## Stack por defecto (según lo que pida el reto)
- **App móvil:** Expo (SDK actual) + Expo Router + TypeScript. Probar con Expo Go (`npx expo start`).
- **Web:** Vite + React + TypeScript.
- **Datos:** mock local en `data/` (JSON). Backend solo si el reto lo exige; en ese caso, Supabase.
- Sin librerías de UI pesadas. Todo lo visual sale de un único `theme.ts` (colores, tipografía, espaciado, radios).
- Iconos: `@expo/vector-icons` en móvil, `lucide-react` en web.
- Skill de stack para `dev`: `react-native-skills` en móvil, `react-best-practices` en web.
- Las skills `accessibility-*` necesitan un MCP de AccessLint que no está instalado: usar solo su metodología WCAG.

## Prioridades
1. Un flujo principal completo y pulido. Mejor 3 pantallas impecables que 8 a medias.
2. Nada de colores ni tamaños sueltos fuera de `theme.ts`.
3. Cada pantalla con estados vacío/cargando/error.
4. Antes de dar una pantalla por terminada: skill `ui-ux-pro-max` para revisar UX y accesibilidad.
5. Datos demo realistas (nombres, fotos, números creíbles), nunca "Lorem ipsum" ni "Test 1".
6. Textos de la app y del README con la skill `antislop-copywriting`.

## Código mínimo (skill `ponytail`)
- `dev` usa la skill `ponytail` (nivel `full`) en toda tarea de código: el cambio más chico que resuelve la tarea completa, reusando lo que ya existe en el repo y sin agregar dependencias por pocas líneas.
- Nunca recorta validación, manejo de errores, accesibilidad ni los estados vacío/cargando/error.
- Al reportar, `dev` dice en una línea qué dejó afuera o no revisó.

## Comentarios en el código
- Todo comentario se escribe y revisa con la skill `antislop-code`: solo comentarios que expliquen el porqué o algo no obvio. Nada de comentarios genéricos que repiten lo que hace el código.
- `dev` pasa `antislop-code` sobre los archivos que tocó antes de dar la tarea por terminada.

## Demo y entrega
- **Web:** deploy en Vercel desde `main`; el link va en el README.
- **Móvil:** Expo Go con `npx expo start --tunnel` (funciona aunque el wifi del evento bloquee la red local).
- Grabar un video de la demo antes de la hora 20 como respaldo si algo falla en vivo.
- Probar la demo en un dispositivo distinto al de desarrollo.

## Trabajo en equipo
- Una rama corta por persona y por tarea (`nombre/feature`); merge a `main` solo después de que `checker` dé `OK`.
- Repartir por carpetas o pantallas para no tocar el mismo archivo a la vez. `theme.ts` y `data/` los edita una sola persona por vez.
- Hacer `git pull` antes de empezar cada tarea.

## Secretos
- Claves (Supabase, APIs) solo en `.env`, que está en `.gitignore`. Versionar un `.env.example` con los nombres de las variables, sin valores.
- Nunca pegar claves en el código, en commits ni en el chat.

## README y pitch (hora 20)
- **README:** problema, solución en una frase, captura o GIF, cómo correrlo (3 comandos máximo), link a la demo, stack y equipo.
- **Pitch (3 min):** problema con un dato concreto → demo del happy path en vivo → qué lo hace distinto → próximos pasos.
- Ambos escritos con `antislop-copywriting`.

## Git / GitHub
- Nunca agregar a Claude como coautor ni colaborador: sin `Co-Authored-By`, sin "Generated with Claude Code" en commits ni PRs.
- Mensajes de commit escritos con la skill `antislop-copywriting`: simples y prácticos, una línea que diga qué cambió (en español, imperativo), sin relleno ni emojis. Cuerpo solo si hace falta explicar el porqué.

## Usuario en cada respuesta
- Empezar cada respuesta con el usuario de GitHub de quien corre la sesión, seguido de una coma. Ej: `Alexinho01, ...`.
- El usuario lo inyecta el hook `SessionStart` de `.claude/settings.json` (`gh api user`, con respaldo en `git config user.name`). No escribir un nombre fijo: cada integrante ve el suyo.

## Ahorro de tokens
- Respuestas cortas, sin repetir código ni resumir lo hecho. Citar `archivo:línea`.
- Subagentes reportan en ≤10 líneas, sin pegar código.
- Una feature por sesión; al terminarla, sugerir `/clear`.
- Nunca leer `node_modules/`, `.expo/`, `dist/`, `package-lock.json`, `ios/`, `android/`.
