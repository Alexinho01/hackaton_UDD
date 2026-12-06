# Modelo de negocio de DocFlow

Hecho con el lienzo de *Generación de modelos de negocio* (Osterwalder y Pigneur): nueve módulos que describen cómo DocFlow crea, entrega y captura valor. Las cifras con fuente salen de [PITCH-DATOS.md](PITCH-DATOS.md). Las demás están marcadas como **supuesto**: son estimaciones para el primer año y hay que validarlas con un piloto.

## La idea en una línea

DocFlow lo usa el técnico de salud, lo paga la institución que administra el centro y el paciente lo recibe gratis. En el libro, este caso corresponde al patrón **"gratis como modelo de negocio"**: un segmento recibe el valor sin pagar, porque otro segmento lo financia. También tiene rasgos de **plataforma multilateral**, porque el centro rural y el hospital de referencia se necesitan mutuamente para que la derivación funcione.

## Lienzo

![Lienzo de modelo de negocio de DocFlow](img/lienzo-docflow.png)

| Asociaciones clave | Actividades clave | Propuestas de valor | Relaciones con clientes | Segmentos de mercado |
|---|---|---|---|---|
| Departamentos de Salud Municipal y Servicios de Salud (pilotos y venta)<br>Hospitales de referencia (reciben las derivaciones)<br>Proveedor del modelo de IA, ElevenLabs (voz), Supabase y Vercel<br>Universidades y médicos de APS (validan las reglas clínicas)<br>Gremios de TENS (adopción y capacitación) | Mantener y validar las reglas clínicas de alarma<br>Operar la IA y el agente de derivación<br>Implementar y capacitar en cada comuna<br>Conectar con la red asistencial (horas, traslados)<br>Cuidar la seguridad y la privacidad de los datos de salud | **Al técnico:** dicta en vez de escribir; la ficha se arma sola, marca las alarmas y coordina la derivación en segundos, sin llamadas.<br>**A la institución:** derivaciones priorizadas y registradas, menos traslados innecesarios y trazabilidad de cada decisión.<br>**Al hospital:** recibe la ficha antes de que llegue el paciente.<br>**Al paciente:** indicaciones en palabras simples, en texto y en audio.<br>Siempre: la IA sugiere y el equipo de salud decide. | Implementación presencial y capacitación en cada comuna (asistencia personal)<br>Después, autoservicio: la app guía el dictado y la decisión<br>Soporte por WhatsApp para los técnicos<br>Comunidad de técnicos para compartir casos y mejoras | **Usuarios:** técnicos de salud que atienden solos en centros rurales. En Chile, 3.694 TENS en 1.106 postas; 913 de ellas sin equipo profesional permanente.<br>**Clientes que pagan:** municipios que administran postas y Servicios de Salud.<br>**Beneficiarios gratis:** los 939.806 habitantes que se atienden en esas postas, y los hospitales que reciben las derivaciones.<br>**Después:** centros rurales de otros países con el mismo modelo de ronda médica (hipótesis). |
| **Recursos clave** | | | **Canales** | |
| Reglas clínicas y prompts validados (intelectual)<br>Software: app web, agente y bandeja del hospital<br>Equipo: desarrollo y un asesor clínico<br>Datos de la red asistencial de cada comuna | | | Venta directa a municipios y Servicios de Salud, partiendo con un piloto<br>Compra pública (Mercado Público)<br>Entrega como app web en cualquier celular, sin instalar nada<br>Congresos de atención primaria y recomendación entre comunas | |

| Estructura de costes | Fuentes de ingresos |
|---|---|
| **Fijos:** nube (Vercel y Supabase), desarrollo y asesoría clínica.<br>**Variables:** IA por atención, voz por mensaje, envío de mensajes al paciente y capacitación por comuna.<br>Modelo **según costes**: infraestructura liviana y pago por uso de la IA, para que el precio por centro sea bajo. | **Cuota de suscripción** por centro de salud al mes.<br>**Implementación** por comuna, con pago único (capacitación y conexión con su red).<br>Piloto sin costo los primeros 3 meses, para validar el impacto con datos reales.<br>Más adelante: licencia por volumen para un Servicio de Salud completo. |

## Por qué cada bloque

**Segmento.** Quien usa DocFlow no es quien paga. El TENS es el usuario y su problema es real: decide solo si un paciente se deriva, en lugares donde 7 de cada 10 postas no tienen teléfono fijo. Quien paga es la institución que administra la posta, porque le interesa derivar bien y dejar registro. El early adopter es una comuna rural con entre 3 y 8 postas y un departamento de salud dispuesto a probar. Todavía no hay entrevistas con TENS ni con municipios: es lo primero que hay que hacer.

**Propuesta de valor.** Hoy el TENS anota a mano, decide con lo que sabe y coordina el traslado por teléfono, si hay señal. DocFlow cambia tres cosas. La ficha se arma sola a partir del dictado. Las alarmas se revisan dos veces, con reglas clínicas que no dependen de la IA y con la IA encima. Y la derivación completa (hora, traslado, aviso a la familia y ficha al hospital) se coordina en segundos. La diferencia con la telemedicina tradicional es que no exige un médico conectado en ese momento.

**Operación.** Sin reglas clínicas validadas no hay propuesta de valor, por eso el asesor clínico es un recurso clave y no un extra. La implementación es presencial porque la adopción depende de que el TENS confíe en la herramienta desde el primer día. El canal de entrada es el piloto con un municipio: es la forma habitual de comprar tecnología en salud pública y permite mostrar resultados antes de una compra mayor.

**Ingresos y costes.** El precio se cobra por centro y no por atención, para que el municipio pueda presupuestarlo y para que el técnico no dude en usarlo. El costo variable más grande es la IA. Por eso las reglas clínicas corren en el propio código: si la IA falla o no hay conexión, la ficha se arma igual.

## Números del primer año (supuestos)

Montos en pesos chilenos, sin IVA, con el dólar a $940.

| Concepto | Supuesto | Monto año 1 |
|---|---|---|
| Suscripción | $80.000 por centro al mes. Piloto de 5 postas gratis los meses 1 a 3 y pagando desde el mes 4 (45 centro-mes). Dos comunas más desde el mes 6, con 10 postas (70 centro-mes). | $9.200.000 |
| Implementación | $300.000 por comuna, 2 comunas (el piloto no paga). | $600.000 |
| **Ingresos** | | **$9.800.000** |
| IA, voz y mensajes | $15.000 por centro al mes (unas 300 atenciones a unos $40 cada una, más los mensajes), en 130 centro-mes. | −$1.950.000 |
| Nube | Vercel y Supabase, unos USD 50 al mes. | −$564.000 |
| Equipo | Desarrollo a media jornada ($700.000 al mes) y asesor clínico part-time ($200.000 al mes). | −$10.800.000 |
| **Resultado operacional** | | **−$3.514.000** |

**Lectura.** El primer año no se paga solo, y es esperable: el piloto es gratis y las comunas entran de a poco. Cada centro deja unos $65.000 al mes después de los costos variables, y los costos fijos son de unos $950.000 al mes. Con **15 centros pagando**, DocFlow cubre sus costos. Eso equivale a tres comunas rurales medianas, el 1,4 % de las postas del país, una meta alcanzable en el segundo año si el piloto muestra resultados.

## Qué falta validar

1. Entrevistar a TENS y a jefes de departamentos de salud municipal: ¿pagarían $80.000 por posta al mes? ¿Quién firma la compra?
2. Medir en el piloto cuántos traslados innecesarios se evitan y cuánto tiempo ahorra el técnico. Ese dato justifica el precio.
3. Revisar los requisitos de la ley de derechos del paciente (Ley 20.584) y de la nueva ley de datos personales (Ley 21.719) para guardar fichas clínicas.
4. Validar las reglas clínicas con médicos de atención primaria antes de usarlas con pacientes reales.
