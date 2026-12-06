# Posta Rural

**En una posta rural, el TENS atiende solo y coordina cada derivación por teléfono.** Esta app le deja dictar la atención, le arma la ficha, le marca las señales de alarma y coordina la derivación completa, sin sacarle la decisión de las manos.

Hackathon Hack Infra Futuro, track 04 "Industrias Olvidadas".

## Cómo funciona

El TENS dicta lo que observa. La ficha se arma sola, con las señales de alarma marcadas y su fuente a la vista. Si el TENS acepta derivar, un agente busca hospital, pide hora, coordina el traslado, avisa a la familia y redacta el mensaje al paciente. El paciente recibe ese mensaje en palabras simples, con un botón para escucharlo.

| Pacientes del día | Ficha con señales de alarma | Derivación en curso |
|---|---|---|
| ![Lista de pacientes de la posta](docs/img/1-inicio.png) | ![Ficha con una señal roja por regla y una amarilla por IA](docs/img/2-ficha.png) | ![Línea de tiempo del agente coordinando la derivación](docs/img/3-derivacion.png) |

| Mensaje al paciente | Bandeja del médico |
|---|---|
| ![Mensaje estilo WhatsApp con hora, traslado y medicamentos](docs/img/4-paciente.png) | ![Derivaciones recibidas ordenadas por prioridad](docs/img/5-bandeja.png) |

## Decide el humano, en tres puntos

La IA sugiere y nunca diagnostica ni receta. El TENS corrige y confirma la ficha, acepta o rechaza la derivación, y aprueba el mensaje antes de que salga.

## Las alarmas se revisan dos veces

Las reglas clínicas viven en código y no dependen de ningún modelo: presión de 180/110 o más, saturación bajo 92 %, pulso sobre 120 o bajo 50, fiebre de 39 °C o más en un niño menor de 5 o en un adulto mayor de 65. Una presión de 160/100 pesa más en un paciente sobre 75 años, y la alerta lo dice. Sobre esa base, la IA agrega lo que las reglas no ven. Cada alerta muestra si viene de una regla o de la IA, así el TENS sabe cuánto pesa.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin variables de entorno la app funciona igual: las fichas se arman con las reglas clínicas locales, el agente usa herramientas simuladas y las atenciones quedan en memoria del servidor.

Para conectar la IA y la base compartida, copia `.env.example` a `.env` y completa `IA_API_KEY`, `IA_BASE_URL`, `IA_MODELO`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Sin la IA, la ficha se arma con las reglas y el agente sigue un orden fijo. Las claves solo las leen las funciones de `api/`, nunca el navegador.

El dictado usa la Web Speech API, que pide un contexto seguro: funciona en `localhost` y en https, en Chrome. Lo probamos en Chrome de Android. En Safari de iPhone falla seguido, sobre todo después de reproducir audio, así que ahí la app sugiere dictar con el micrófono del teclado: el texto llega igual al cuadro y la ficha se arma igual. Para probarlo en un celular por USB, `adb reverse tcp:5173 tcp:5173` deja el `localhost` del computador disponible en el teléfono.

Demo en vivo: https://hackaton-udd.vercel.app

## Stack

Vite, React y TypeScript con React Router en el navegador. Las funciones de `api/` corren en Vercel y son las únicas que hablan con el modelo de IA (`inkling-2-mini` de Velum, vía API compatible con OpenAI) y con Supabase. El dictado usa la Web Speech API del navegador en `es-CL`. El mensaje al paciente se escucha con una voz natural de ElevenLabs, también llamada desde `api/`; si no está disponible, lee `speechSynthesis` del navegador. Todo el color, el espaciado y la tipografía salen de un solo `src/theme.ts`. Íconos de `lucide-react`.

La arquitectura completa, con los contratos y los endpoints, está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). El diagrama para revisión rápida está en [docs/DIAGRAMA.md](docs/DIAGRAMA.md).

## Estado actual

Funciona de punta a punta: dictar, revisar la ficha, derivar, aprobar el mensaje y verlo en la bandeja del médico.

Las integraciones con hospitales, ambulancias y SMS están simuladas en `api/_lib/herramientas.ts`, con datos de `data/` y demoras de medio segundo a segundo y medio. En producción se cambian por las APIs reales sin tocar el resto del sistema.

## Equipo

| | |
|---|---|
| [@GodSlayer32](https://github.com/GodSlayer32) | Inicio, Atención y estado global |
| [@Clubbeb](https://github.com/Clubbeb) | `/api/ficha`, reglas clínicas y ficha con IA |
| [@Alexinho01](https://github.com/Alexinho01) | `/api/derivacion`, herramientas simuladas, Derivación y bandeja |
| [@feeerog](https://github.com/feeerog) | `theme.ts`, datos demo y vista del paciente |
