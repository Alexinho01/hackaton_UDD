# Diagrama de DocFlow

Una atención completa, de la voz del profesional al mensaje que recibe el paciente. El detalle de contratos y endpoints está en [ARQUITECTURA.md](ARQUITECTURA.md).

## Arquitectura

Imagen para la presentación: [img/arquitectura.png](img/arquitectura.png). Flujo con las decisiones humanas: [img/decisiones.png](img/decisiones.png).

```mermaid
flowchart LR
  subgraph Celular["Celular del profesional · DocFlow web"]
    DIC["Dictado por voz<br/>Web Speech API, es-CL"]
    APP["Hoy → RUT → Inscribir<br/>→ Atención → Derivación<br/>o Indicaciones"]
    PAC["Vista del paciente<br/>mensaje y audio"]
  end

  subgraph Funciones["Vercel Functions · las claves nunca salen de acá"]
    INSC["/api/inscripcion<br/>datos del paciente nuevo"]
    FICHA["/api/ficha<br/>ficha + reglas clínicas en código"]
    AGENTE["/api/derivacion<br/>agente con 6 herramientas"]
    VOZ["/api/voz"]
    REG["/api/atenciones<br/>/api/derivaciones"]
  end

  IA["Modelo de IA<br/>Velum, inkling-2-mini<br/>sin clave: respaldo local"]
  EL["ElevenLabs<br/>voz natural en español"]
  RED[("Red de salud<br/>hospitales, horas, traslados<br/>data/*.json")]
  BD[("Supabase<br/>atenciones y derivaciones")]
  BAN["Celular del médico<br/>bandeja por prioridad"]

  DIC --> APP
  APP --> INSC & FICHA & AGENTE & REG
  INSC & FICHA & AGENTE -.-> IA
  AGENTE --> RED
  APP -- "el profesional aprueba" --> PAC
  PAC --> VOZ --> EL
  REG <--> BD
  REG --> BAN
```

## Dónde decide una persona

El sistema propone y se detiene cada vez hasta que el profesional responde: al inscribir, al confirmar la ficha, al decidir si deriva y antes de que el mensaje salga.

```mermaid
flowchart LR
  R["Busca el RUT"] --> D0{{"Si no está inscrito:<br/>dicta sus datos y los confirma"}}
  D0 --> D1["Dicta la atención"]
  D1 --> IA1["La IA arma la ficha<br/>y marca las alarmas"]
  IA1 --> H1{{"El profesional corrige<br/>y confirma la ficha"}}
  H1 --> H2{{"El profesional acepta<br/>o rechaza derivar"}}
  H2 -- deriva --> IA2["El agente coordina<br/>hora, traslado, familia"]
  IA2 --> H3{{"El profesional aprueba<br/>el mensaje al paciente"}}
  H3 --> FIN["El paciente lo recibe<br/>escrito y en audio"]
  H2 -- "no deriva" --> H4{{"El profesional aprueba<br/>las indicaciones"}}
  H4 --> FIN

  style H1 fill:#fdf0d5,stroke:#9c6f19
  style H2 fill:#fdf0d5,stroke:#9c6f19
  style H3 fill:#fdf0d5,stroke:#9c6f19
  style H4 fill:#fdf0d5,stroke:#9c6f19
  style D0 fill:#fdf0d5,stroke:#9c6f19
```

La IA nunca diagnostica ni receta. Los textos de la app lo dicen con todas sus letras: la ficha cierra con "Sugerencia: decide el equipo de salud", y el mensaje al paciente parte aclarando que no es un diagnóstico.

## Las seis herramientas del agente

`buscar_hospital`, `pedir_hora`, `coordinar_traslado`, `avisar_familiar`, `enviar_a_medico` y `redactar_mensaje_paciente`. Leen `data/` y responden con una demora de medio segundo a segundo y medio, para que la línea de tiempo se llene como lo haría contra una agenda real.

El modelo decide a cuál llamar y en qué orden. Cuando la prioridad es alta, `pedir_hora` responde sin cupo la primera vez en el hospital más cercano, y el agente tiene que buscar otra opción de la red por su cuenta. Ese reintento se ve en pantalla.

Sin `IA_API_KEY` el agente recorre las seis en orden fijo, con el mismo reintento, y emite los mismos pasos. La demo funciona igual, sin que el modelo decida.

En producción estas seis herramientas se cambian por las APIs del hospital, de la ambulancia y del SMS. El contrato que ve el resto del sistema no cambia.
