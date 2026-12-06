# DocFlow

**DocFlow es un asistente para centros de salud sin médico permanente: el técnico dicta la atención, la IA arma la ficha y marca las señales de alarma, el equipo de salud decide, y el agente coordina la derivación completa.**

Hackathon Hack Infra Futuro, track 04 "Industrias Olvidadas".

## El problema

En muchos lugares el médico llega de ronda y, el resto de la semana, el técnico resuelve solo: atiende, anota a mano, decide si el caso es grave y coordina el traslado por teléfono. En Chile ese técnico es el TENS. Ahí nació el problema: 913 de las 1.106 postas rurales no tienen equipo profesional permanente (Minsal/OPS, 2024). Ese dato es el origen y la evidencia. El producto sirve a cualquier centro de salud con la misma situación.

<p>
  <img src="docs/capturas/hoy.png" alt="Pantalla Hoy con el siguiente paciente" width="280">
  <img src="docs/capturas/atencion-revisar.png" alt="Ficha con señales de alarma por regla y por IA" width="280">
</p>

## Cómo funciona

1. **Dictado.** El técnico dicta lo que observa, con el micrófono del navegador.
2. **Ficha con señales de alarma.** La ficha se arma sola. Cada alarma muestra su fuente: una regla clínica o la IA.
3. **Decide el humano.** El técnico corrige la ficha y acepta o rechaza la derivación.
4. **El agente coordina.** Si se acepta, un agente busca hospital, pide hora, coordina el traslado y redacta el mensaje.
5. **El paciente o su adulto responsable recibe el mensaje** en palabras simples, en texto y con un botón para escucharlo.
6. **El hospital ve la derivación priorizada** en su bandeja.

## Decide el humano, en tres puntos

La IA sugiere y nunca diagnostica ni receta. El equipo de salud corrige y confirma la ficha, acepta o rechaza la derivación, y aprueba el mensaje antes de que salga.

## Las alarmas se revisan dos veces

Las reglas clínicas viven en código y no dependen de ningún modelo: presión de 180/110 o más, saturación bajo 92 %, pulso sobre 120 o bajo 50, fiebre de 39 °C o más en un niño menor de 5 o en un adulto mayor de 65. Una presión de 160/100 pesa más en un paciente sobre 75 años, y la alerta lo dice. Sobre esa base, la IA agrega lo que las reglas no ven. Cada alerta muestra si viene de una regla o de la IA, así el técnico sabe cuánto pesa.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin variables de entorno la app funciona igual: las fichas se arman con las reglas clínicas locales, el agente usa herramientas simuladas y las atenciones quedan en memoria del servidor.

Para conectar la IA, la voz y la base compartida, copia `.env.example` a `.env` y completa `IA_API_KEY`, `IA_BASE_URL`, `IA_MODELO`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Sin la IA, la ficha se arma con las reglas y el agente sigue un orden fijo. Las claves solo las leen las funciones de `api/`, nunca el navegador.

El dictado usa la Web Speech API, que pide un contexto seguro: funciona en `localhost` y en https, en Chrome. Lo probamos en Chrome de Android. En Safari de iPhone falla seguido, sobre todo después de reproducir audio, así que ahí la app sugiere dictar con el micrófono del teclado: el texto llega igual al cuadro y la ficha se arma igual. Para probarlo en un celular por USB, `adb reverse tcp:5173 tcp:5173` deja el `localhost` del computador disponible en el teléfono.

Demo en vivo: https://hackaton-udd.vercel.app

## Stack

Vite, React y TypeScript con React Router en el navegador. Las funciones de `api/` corren en Vercel y son las únicas que hablan con el modelo de IA (API compatible con OpenAI, configurable con `IA_MODELO`) y con Supabase. El dictado usa la Web Speech API del navegador en `es-CL`. El mensaje al paciente se escucha con una voz natural de ElevenLabs, también llamada desde `api/`; si no está disponible, lee `speechSynthesis` del navegador. Todo el color, el espaciado y la tipografía salen de un solo `src/theme.ts`. Íconos de `lucide-react`.

La arquitectura completa, con los contratos y los endpoints, está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). El diagrama para revisión rápida está en [docs/DIAGRAMA.md](docs/DIAGRAMA.md).

## Estado actual

Funciona de punta a punta: dictar, revisar la ficha, derivar, aprobar el mensaje y verlo en la bandeja del hospital.

Las integraciones con hospitales, ambulancias y SMS están simuladas en `api/_lib/herramientas.ts`, con datos de `data/` y demoras de medio segundo a segundo y medio. En producción se cambian por las APIs reales sin tocar el resto del sistema.

## Equipo

| | |
|---|---|
| [@GodSlayer32](https://github.com/GodSlayer32) | Inicio, Atención y estado global |
| [@Clubbeb](https://github.com/Clubbeb) | `/api/ficha`, reglas clínicas y ficha con IA |
| [@Alexinho01](https://github.com/Alexinho01) | `/api/derivacion`, herramientas simuladas, Derivación y bandeja |
| [@feeerog](https://github.com/feeerog) | `theme.ts`, datos demo y vista del paciente |
