# Arquitectura del PMV

Contrato del equipo. Todo agente (dev, Explore, checker) y toda persona lo lee antes de tocar código. Si algo de acá tiene que cambiar, se avisa al arquitecto; nadie lo cambia por su cuenta.

## 1. Qué hace, en una línea
El TENS de una posta rural dicta la atención; la IA arma la ficha, marca señales de alarma y sugiere derivar; si el TENS acepta, un agente coordina la derivación completa (hora, traslado, familia, médico) y le explica al paciente, en palabras simples, qué sigue.

## 2. Diagrama

```mermaid
flowchart LR
  subgraph Navegador["Navegador (Vite + React)"]
    TENS["TENS<br/>Atención y revisión"]
    DER["Derivación en curso<br/>(línea de tiempo)"]
    PAC["Vista paciente<br/>(estilo WhatsApp + audio)"]
    MIC["Dictado<br/>Web Speech API es-CL"]
    TTS["Lectura en voz alta<br/>speechSynthesis"]
  end

  subgraph Vercel["Vercel Functions (TypeScript)"]
    F1["POST /api/ficha"]
    R["Reglas clínicas<br/>(código, sin IA)"]
    F2["POST /api/derivacion<br/>agente con herramientas"]
    H["Herramientas simuladas<br/>buscar_hospital · pedir_hora<br/>coordinar_traslado · avisar_familiar<br/>enviar_a_medico · redactar_mensaje_paciente"]
  end

  CL["API de IA<br/>(Velum, inkling-2-mini)"]
  D[("data/*.json<br/>pacientes · red de salud<br/>traslados")]

  MIC -- texto --> TENS
  TENS -- transcripción + paciente --> F1
  F1 -- salida estructurada --> CL
  F1 --> R
  R -- ficha + alertas --> TENS
  TENS -- "TENS acepta derivar" --> F2
  F2 <-- tool use --> CL
  F2 --> H
  H --> D
  F2 -- pasos en vivo (NDJSON) --> DER
  DER -- "TENS aprueba mensaje" --> PAC
  PAC --> TTS
```

**Puntos donde decide una persona (se muestran en el pitch):**
1. El TENS corrige y confirma la ficha.
2. El TENS acepta o rechaza la derivación sugerida.
3. El TENS aprueba el mensaje al paciente antes de enviarlo.

## 3. Decisiones técnicas
| Tema | Decisión | Por qué |
|---|---|---|
| Frontend | Vite + React + TS, React Router. **Diseño mobile-first**: se diseña para 390 px de ancho y luego se adapta a tablet y escritorio. Instalable en el celular (manifest + ícono, pantalla completa) | El TENS usa celular o tablet; en la demo se muestra en un celular real o en un marco de celular en el proyector |
| Backend | Vercel Functions en `api/` | La clave de Claude nunca llega al navegador; deploy en un paso |
| Modelo | Velum Labs `inkling-2-mini` vía API compatible con OpenAI (SDK `openai` con `baseURL`; variables `IA_API_KEY`, `IA_BASE_URL`, `IA_MODELO`) | Un solo modelo para ficha y agente; cambiar de proveedor es cambiar variables |
| Ficha | `chat.completions` con `response_format` json_schema estricto (desde Zod); respaldo por reglas si la IA falla o no está configurada | JSON válido siempre; la demo no depende de la red |
| Agente | Loop manual de tool calling (máx. 12 vueltas) con las herramientas simuladas; si la IA falla o no termina, cae al orden fijo | Nosotros controlamos el loop y transmitimos cada paso; sin infraestructura extra |
| Rechazos | Cualquier error o rechazo de la IA activa el respaldo: ficha por reglas y agente en orden fijo | El TENS siempre recibe una ficha y una derivación completas |
| Streaming al front | Respuesta NDJSON (una línea JSON por paso) leída con `fetch` + `ReadableStream` | La línea de tiempo se llena en vivo; más simple que WebSockets |
| Dictado | Web Speech API (`lang: "es-CL"`) | Gratis, sin backend. Funciona en Chrome; la demo se hace en Chrome |
| Audio al paciente | `speechSynthesis` del navegador | Gratis; voz es-ES/es-US es suficiente |
| Señales de alarma | Doble capa: reglas fijas en código + IA | Las reglas nunca fallan con valores claros (PA ≥ 180/110, SatO2 < 92 %, etc.); la IA agrega lo que las reglas no ven. Cada alerta dice su fuente |
| Datos | Pacientes y red de salud en JSON (`data/`). Atenciones y derivaciones en **Supabase**, accedido solo desde `api/` con la service role (`api/_lib/db.ts`); sin variables de Supabase usa un almacén en memoria. `localStorage` solo como caché | Las fichas se comparten entre dispositivos (TENS y médico) y la clave nunca llega al navegador |
| Alcance | Cualquier centro de salud de primera línea: primero Chile, después internacional. La demo usa una posta rural; la red de cada centro viene de los datos | El problema (una persona atiende sola y coordina derivaciones por teléfono) se repite en SAPU, CESFAM, atención domiciliaria y ambulancias |
| Integraciones externas | Simuladas en `api/_lib/herramientas.ts` con datos realistas y demoras de 0,5 a 1,5 s | No hay APIs reales de hospitales; en el pitch se dice "en producción se conecta a la agenda del hospital" |

**Detalle que luce:** `pedir_hora` responde "sin cupo" la primera vez para el hospital más cercano cuando la prioridad es alta, y el agente tiene que buscar otra opción por su cuenta. Así se ve que razona y no sigue un guion.

## 4. Contratos (tipos en `src/types.ts`)
Estos tipos los comparten front y back. Solo el arquitecto los cambia.

```ts
export type Prioridad = 'alta' | 'media' | 'baja';

export interface Paciente {
  id: string; rut: string; nombre: string; edad: number; sexo: 'F' | 'M';  // id interno: el RUT no va en URLs ni como clave
  localidad: string; telefono: string;
  contactoFamiliar: { nombre: string; relacion: string; telefono: string };
  antecedentes: string[]; medicamentos: string[]; alergias: string[];
}

export interface SignosVitales {
  paSistolica?: number; paDiastolica?: number; fc?: number; fr?: number;
  temperatura?: number; satO2?: number; glicemia?: number;
}

export interface Alerta {
  senal: string;          // "Presión muy alta"
  razon: string;          // "170/100 con mareo en mayor de 75 años"
  severidad: 'roja' | 'amarilla';
  fuente: 'regla' | 'ia';
}

export interface Ficha {
  pacienteId: string;
  transcripcion: string;
  motivoConsulta: string;
  sintomas: string[];
  signos: SignosVitales;
  medicamentosActuales: string[];
  alertas: Alerta[];
  sugerencia: { derivar: boolean; prioridad: Prioridad; especialidad: string; justificacion: string };
  paciente?: Paciente;    // copia al momento de la atención (los inscritos en la posta no están en data/)
  indicacionesPaciente: string; // mensaje final al paciente (o a su adulto responsable si es menor de 15); siempre lleno, genérico si se deriva
}

export interface PasoDerivacion {
  id: string;
  tipo: 'hospital' | 'hora' | 'traslado' | 'familia' | 'medico' | 'mensaje';
  estado: 'en_curso' | 'ok' | 'reintento' | 'error';
  titulo: string;         // "Hora confirmada en Hospital de Curacaví"
  detalle?: string;
}

export interface Derivacion {
  id: string;
  ficha: Ficha;
  hospital: string;
  hora: string;           // ISO
  traslado: { tipo: string; salida: string };
  pasos: PasoDerivacion[];
  mensajePaciente: { texto: string; aprobado: boolean };
}
```

## 5. Endpoints
| Endpoint | Entrada | Salida | Errores |
|---|---|---|---|
| `POST /api/ficha` | `{ paciente: Paciente, transcripcion: string }` | `Ficha` | 400 si falta transcripción; 502 si Claude falla (el front muestra "No pudimos armar la ficha, reintenta") |
| `POST /api/derivacion` | `{ ficha: Ficha, paciente: Paciente }` | Stream NDJSON: varias líneas `{ "paso": PasoDerivacion }` y una final `{ "fin": Derivacion }` | Línea `{ "error": string }` y cierre |
| `POST /api/inscripcion` | `{ texto: string }` (datos dictados de un paciente nuevo) | Datos de inscripción; vacío lo que no se dijo. IA con respaldo por reglas | 400 sin texto |
| `GET /api/atenciones?pacienteId=` | — | `Atencion[]`, más reciente primero | 502 si falla la base |
| `POST /api/atenciones` | `{ ficha: Ficha }` | `Atencion` | 400 / 502 |
| `GET /api/derivaciones` | — | `Derivacion[]` por prioridad y fecha (bandeja del médico) | 502 |
| `POST /api/derivaciones` | `{ atencionId: string, derivacion: Derivacion }` | `{ ok: true }` | 400 / 502 |

## 6. Estructura de carpetas y dueños
```
api/
  ficha.ts                 # B
  derivacion.ts            # C
  _lib/claude.ts           # B (cliente compartido)
  _lib/reglas.ts           # B
  _lib/herramientas.ts     # C
src/
  types.ts                 # Arquitecto
  theme.ts                 # D
  estado/                  # A (context + localStorage)
  pantallas/Inicio.tsx     # A  lista de pacientes del día
  pantallas/Atencion.tsx   # A  dictado + ficha + revisión
  pantallas/Derivacion.tsx # C  línea de tiempo + aprobar mensaje
  pantallas/Paciente.tsx   # D  vista WhatsApp + audio
  componentes/             # quien lo crea; avisar si es compartido
data/
  pacientes.json           # D
  red-salud.json           # D  posta, hospitales, especialidades, distancias
  traslados.json           # D
docs/ARQUITECTURA.md       # Arquitecto
```
| Rol | Persona | Rama | Responsable de |
|---|---|---|---|
| A | GodSlayer32 | `godslayer32/<feature>` | Inicio, Atención (dictado y revisión), estado global |
| B | Clubbeb | `clubbeb/<feature>` | `/api/ficha`, reglas clínicas, cliente de Claude |
| C | Alexinho01 | `alexinho01/<feature>` | `/api/derivacion`, herramientas simuladas, pantalla Derivación; integración final |
| D | feeerog | `feeerog/<feature>` | `theme.ts`, datos demo, vista Paciente |

Pitch, README, diagrama para jueces y video: entre todos, después del congelamiento de features.

## 9. Cronograma (entrega: domingo 06-12, 12:00)
| Hora | Hito |
|---|---|
| Sáb 20:00 | Base del proyecto en `main`; cada uno arranca en su rama |
| Dom 00:00 | Cada pieza funciona sola con datos de ejemplo fijos |
| **Dom 04:00** | **Demo de punta a punta funcionando**, aunque sea fea |
| **Dom 07:00** | **Congelar features.** Solo pulir, arreglar y probar |
| Dom 09:30 | README, pitch, diagrama y video de respaldo listos |
| Dom 11:00 | Sin cambios. Solo ensayar la demo |
| Dom 12:00 | Entrega |

## 7. Datos demo
- Posta: **Posta Rural Las Palmas** (comuna inventada, realista). Hospitales de la red: uno de baja complejidad a 25 min y uno de mayor complejidad a 1 h 10 min.
- 6 a 8 pacientes con nombres chilenos creíbles, edades 4 a 86, antecedentes comunes (hipertensión, diabetes tipo 2, EPOC).
- 3 casos guionizados para la demo:
  1. **Don Luis Carrasco, 78**: PA 178/104, mareo → deriva prioridad alta. Caso estrella.
  2. **Rosa Muñoz, 54**: control de diabetes, glicemia 142 → no deriva.
  3. **Tomás Peña, 6**: fiebre 39,2 °C hace 3 días → deriva prioridad media.

## 8. Reglas para los agentes del equipo
- Leer este archivo antes de cada tarea. Respetar tipos, endpoints y carpetas.
- No cambiar `src/types.ts`, `theme.ts` ni `data/` si no eres el dueño.
- La clave de Claude va solo en `.env` como `ANTHROPIC_API_KEY`, y solo la leen las funciones de `api/`.
- La IA nunca diagnostica ni receta: los prompts y los textos de la app dicen "sugerencia, decide el TENS".
- Cada pantalla con estados cargando, vacío y error.
- Todo color y tamaño sale de `theme.ts`.
- Mobile-first: cada pantalla se prueba primero a 390 px de ancho (DevTools, modo dispositivo). Botones de al menos 44 px de alto, texto base de al menos 16 px, nada de hover como única forma de interactuar.
