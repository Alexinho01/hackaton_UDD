# Guion del pitch de DocFlow

Duración estimada: ~2:30 de 3:00. Presenta Alex. En la mesa del juez, demo con el celular en la mano; en el escenario, video.

## 1. Gancho

> "Hola, me presento: soy Alex, y vamos a presentar DocFlow. ¿Sabías que en el mundo faltan aproximadamente 7 millones de trabajadores de la salud en zonas rurales? Esto provoca que muchas veces en estos centros de salud solo atienda una persona."

Fuente: OIT, 2015.

## 2. Problema

> "En Chile, por ejemplo, en 913 de las 1.106 postas rurales no hay ningún profesional de planta. Atiende un técnico, el TENS, y según el Minsal el médico llega de ronda una vez a la semana, cada 15 días o una vez al mes. Mientras tanto, el TENS decide solo."

Lámina: "913 de 1.106". Fuentes: Minsal/OPS 2024; ronda, Minsal 2019.

## 3. Solución y demo

> "Ese técnico enfrenta tres cuellos de botella: el papeleo, decidir solo y coordinar la derivación. DocFlow ataca los tres.
>
> Primero, el papeleo. En vez de escribir, el técnico dicta…
> *(dictar: "Viene por mareo desde ayer. Presión 178 con 104, pulso 88, saturación 96. Toma enalapril, pero lo dejó hace cuatro días.")*
> …y la ficha queda armada en segundos. Ese tiempo vuelve a la atención.
>
> Segundo, decidir solo. DocFlow revisa las alarmas dos veces, con reglas clínicas fijas y con IA. Aquí marca prioridad alta. Sugiere, pero el que decide es el técnico.
>
> Tercero, la derivación. Al aceptar, un agente coordina la hora, el traslado y el aviso a la familia, sin llamadas. En la demo, con datos simulados. Y el hospital recibe la ficha antes que al paciente, ordenada por prioridad: lo urgente primero.
>
> Y el paciente no se va con dudas: recibe las indicaciones en palabras simples, y también las puede escuchar.
>
> Más tiempo para el técnico, derivaciones ordenadas para el hospital y claridad para el paciente."

En el celular: Atender ahora → Dictar → Armar ficha → Derivar → Aprobar y enviar → Ver bandeja del hospital → Volver → Ver su celular → Escuchar.

Respaldo: si el dictado falla, pegar el mismo texto en el cuadro y seguir.

## 4. Modelo de negocio

> "Esto lo paga la institución que administra el centro, mediante una suscripción mensual. El paciente no paga nada. Partimos por Chile, donde con solo 15 postas cubrimos nuestros costos. Y este mismo problema existe en cada zona rural del mundo."

Las 15 postas son una estimación (docs/MODELO_NEGOCIO.md). Si preguntan: "Es nuestra estimación de costos de IA y nube; lo validamos en el piloto."

## 5. Cierre

> "Faltan siete millones de trabajadores de la salud en el campo. Nuestro objetivo no es reemplazarlos, sino acompañarlos. Nuestro siguiente paso es probar DocFlow con técnicos reales, en un centro rural. Porque quien atiende solo merece ayuda en cada decisión. Eso es DocFlow."

## Antes de cada prueba

- Celular con sonido y volumen alto.
- "Reiniciar demo" en la Bandeja.
- Pantalla Hoy abierta con el siguiente paciente listo.
- Texto del dictado copiado, listo para pegar.
- Avisar al equipo que nadie pruebe en producción ni toque "Reiniciar demo": la base es compartida y la bandeja quedaría vacía.

## Si preguntan

- ¿Validaron el precio? "Todavía no. Es lo primero del piloto."
- ¿Y si la IA se equivoca? "Las reglas fijas revisan igual, y siempre decide el técnico."
- ¿En qué se diferencian de la telemedicina? "No necesita un médico conectado, y las alarmas no dependen solo de la IA."
- ¿Por qué no va al hospital con cardiología? "No tenía cupo, así que el agente lo derivó al hospital de mayor complejidad con urgencia."
- ¿Está conectado con hospitales? "Todavía no: hospital, traslado y mensajes están simulados, y se cambian por las APIs reales sin tocar el resto."
