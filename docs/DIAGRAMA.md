# Diagrama para revisión

Una atención completa, de la voz del profesional al mensaje que recibe el paciente. El detalle de contratos y endpoints está en [ARQUITECTURA.md](ARQUITECTURA.md).

## Arquitectura

```mermaid
flowchart TB
  subgraph Celular["Celular del profesional · Vite + React + TypeScript"]
    INI["Inicio<br/>pacientes del día"]
    ATE["Atención<br/>dicta y revisa la ficha"]
    DER["Derivación<br/>línea de tiempo en vivo"]
    PAC["Vista del paciente<br/>mensaje y audio"]
  end

  subgraph Medico["Celular del médico"]
    BAN["Bandeja<br/>derivaciones por prioridad"]
  end

  subgraph Navegador["APIs del navegador"]
    MIC["Web Speech API<br/>dictado es-CL"]
    TTS["speechSynthesis<br/>voz de respaldo"]
  end

  subgraph Funciones["Vercel Functions · la clave nunca sale de acá"]
    FICHA["POST /api/ficha"]
    REGLAS["reglas.ts<br/>umbrales clínicos en código"]
    AGENTE["POST /api/derivacion<br/>agente con 6 herramientas"]
    ATEN["/api/atenciones"]
    DERS["/api/derivaciones"]
    VOZ["POST /api/voz"]
  end

  IA["API de IA<br/>(Velum, inkling-2-mini)"]
  EL["ElevenLabs<br/>voz natural en español"]
  BD[("Supabase<br/>atenciones y derivaciones<br/>sin claves: memoria")]
  JSON[("data/*.json<br/>pacientes · red de salud · traslados")]

  MIC -- texto dictado --> ATE
  INI --> ATE
  ATE -- "paciente + transcripción" --> FICHA
  FICHA --> REGLAS
  FICHA -. "si hay IA_API_KEY" .-> IA
  FICHA -- "ficha con alertas<br/>marcadas regla o IA" --> ATE
  ATE -- "el profesional acepta derivar" --> DER
  DER --> AGENTE
  AGENTE <-. "llamadas a herramientas<br/>si hay IA_API_KEY" .-> IA
  AGENTE --> JSON
  AGENTE -- "un paso por línea, NDJSON" --> DER
  DER -- "el profesional aprueba el mensaje" --> PAC
  PAC -- "Escuchar" --> VOZ
  VOZ --> EL
  PAC -. "si no hay voz" .-> TTS
  ATE --> ATEN
  DER --> DERS
  ATEN --> BD
  DERS --> BD
  BD --> DERS
  DERS --> BAN
```

## Dónde decide una persona

El sistema propone en tres momentos y se detiene en los tres hasta que el profesional responde.

```mermaid
flowchart LR
  D1["Dicta la atención"] --> IA1["La IA arma la ficha<br/>y marca las alarmas"]
  IA1 --> H1{{"El profesional corrige<br/>y confirma la ficha"}}
  H1 --> H2{{"El profesional acepta<br/>o rechaza derivar"}}
  H2 --> IA2["El agente coordina<br/>hora, traslado, familia"]
  IA2 --> H3{{"El profesional aprueba<br/>el mensaje al paciente"}}
  H3 --> FIN["El paciente lo recibe<br/>escrito y en audio"]

  style H1 fill:#fdf0d5,stroke:#9c6f19
  style H2 fill:#fdf0d5,stroke:#9c6f19
  style H3 fill:#fdf0d5,stroke:#9c6f19
```

La IA nunca diagnostica ni receta. Los textos de la app lo dicen con todas sus letras: la ficha cierra con "Sugerencia: decide el equipo de salud", y el mensaje al paciente parte aclarando que no es un diagnóstico.

## Las seis herramientas del agente

`buscar_hospital`, `pedir_hora`, `coordinar_traslado`, `avisar_familiar`, `enviar_a_medico` y `redactar_mensaje_paciente`. Leen `data/` y responden con una demora de medio segundo a segundo y medio, para que la línea de tiempo se llene como lo haría contra una agenda real.

El modelo decide a cuál llamar y en qué orden. Cuando la prioridad es alta, `pedir_hora` responde sin cupo la primera vez en el hospital más cercano, y el agente tiene que buscar otra opción de la red por su cuenta. Ese reintento se ve en pantalla.

Sin `IA_API_KEY` el agente recorre las seis en orden fijo, con el mismo reintento, y emite los mismos pasos. La demo funciona igual, sin que el modelo decida.

En producción estas seis herramientas se cambian por las APIs del hospital, de la ambulancia y del SMS. El contrato que ve el resto del sistema no cambia.
