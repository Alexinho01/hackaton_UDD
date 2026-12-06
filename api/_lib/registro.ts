import { zodResponseFormat } from 'openai/helpers/zod'
import { z } from 'zod'
import { normalizar } from './ficha-local.js'
import { getClient, modelo } from './ia.js'

// Lo que se saca del dictado para inscribir a un paciente. Vacío ("" o []) = no se dijo;
// el formulario de revisión lo pide antes de inscribir.
export const Inscripcion = z.object({
  nombre: z.string(),
  edad: z.number().nullable(),
  sexo: z.enum(['F', 'M', '']),
  localidad: z.string(),
  telefono: z.string(),
  antecedentes: z.array(z.string()),
  medicamentos: z.array(z.string()),
  alergias: z.array(z.string()),
  contactoFamiliar: z.object({ nombre: z.string(), relacion: z.string(), telefono: z.string() }),
})
export type Inscripcion = z.infer<typeof Inscripcion>

const SYSTEM = `Extraes los datos de inscripción de un paciente nuevo en una posta rural de Chile, a partir de lo que dictó el técnico de salud.
- Solo lo que se dijo. Si un dato no se dijo, deja "" (o [] o null). Nunca inventes.
- nombre: nombre completo con mayúscula inicial en cada palabra.
- sexo: "F" o "M" solo si se dijo o se deduce sin duda (señora, doña, don, mujer, hombre); si no, "".
- telefono: formato "+56 9 XXXX XXXX".
- antecedentes: enfermedades crónicas o relevantes, cada una corta con mayúscula inicial ("Hipertensión arterial").
- medicamentos: como se dijeron, con dosis si se dijo ("Losartán 50 mg cada 12 h").
- alergias: [] si dijo que no tiene.
- contactoFamiliar.relacion con mayúscula inicial ("Hija").`

export async function inscripcionIA(texto: string): Promise<Inscripcion> {
  const res = await getClient().chat.completions.create(
    {
      model: modelo(),
      response_format: zodResponseFormat(Inscripcion, 'inscripcion'),
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: texto },
      ],
    },
    { timeout: 15_000, maxRetries: 0 },
  )
  const eleccion = res.choices[0]
  if (eleccion?.finish_reason === 'content_filter') throw new Error('La IA rechazó la solicitud')
  return Inscripcion.parse(JSON.parse(eleccion?.message.content ?? ''))
}

const mayusculas = (t: string) => t.trim().replace(/\s+/g, ' ').replace(/(^|\s)(\p{L})/gu, (_, e: string, l: string) => e + l.toUpperCase())
const primeraMayuscula = (t: string) => t.trim().replace(/^\p{L}/u, (l) => l.toUpperCase())

const TELEFONO = /(?:\+?\s*56\s*)?9[\s-]*(\d{4})[\s-]*(\d{4})\b/
const telefono = (t: string) => {
  const m = t.match(TELEFONO)
  return m ? `+56 9 ${m[1]} ${m[2]}` : ''
}

const RELACION = /\b(?:su|la|el)\s+(hija|hijo|esposa|esposo|marido|señora|madre|mamá|padre|papá|hermana|hermano|pareja|nieta|nieto|sobrina|sobrino|vecina|vecino)\b/

const CRONICAS: [RegExp, string][] = [
  [/hipertens/, 'Hipertensión arterial'],
  [/diab[eé]t/, 'Diabetes tipo 2'],
  [/\basma/, 'Asma'],
  [/\bepoc\b/, 'EPOC'],
  [/artrosis/, 'Artrosis'],
  [/hipotiroid/, 'Hipotiroidismo'],
  [/depresi/, 'Depresión'],
  [/infarto/, 'Infarto previo'],
  [/dislipid|colesterol alto/, 'Dislipidemia'],
  [/epilep/, 'Epilepsia'],
]

// Respaldo sin IA: reconoce las frases de la guía de la pantalla ("se llama…", "tiene 45 años",
// "vive en…", "toma…", "alérgico a…", "su hija Marta, teléfono…"). Lo que no reconoce queda vacío.
export function inscripcionLocal(dictado: string): Inscripcion {
  const t = normalizar(dictado.toLowerCase())
  const corte = t.search(RELACION)
  const propio = corte >= 0 ? t.slice(0, corte) : t
  const familia = corte >= 0 ? t.slice(corte) : ''

  const nombre = propio.match(/(?:se llama|su nombre es|nombre|señora|señor|doña|don)\s+((?:(?!tiene\b|de\b|es\b|vive\b|y\b|con\b|su\b|tel[eé]fono\b)[\p{L}]+\s*){1,4})/u)?.[1] ?? ''
  const edad = propio.match(/(\d{1,3})\s*años/)?.[1]
  const sexo = /\b(mujer|femenino|señora|doña)\b/.test(propio) ? 'F' : /\b(hombre|masculino|don|señor|caballero)\b/.test(propio) ? 'M' : ''
  const localidad = propio.match(/vive en\s+([^,.]+?)(?=\s*(?:[,.]|\by\b|\bsu\b|\bes\b|\btiene\b|\btel[eé]fono\b|\d|$))/)?.[1] ?? ''
  const remedios = propio.match(/\btoma(?:ndo)?\s+([^.]+?)(?=\s*(?:\.|\bes al[eé]rgic|\bal[eé]rgic|\bno tiene al|$))/)?.[1] ?? ''
  const alergia = /\b(no tiene alergias|sin alergias|no es al[eé]rgic)/.test(propio) ? '' : (propio.match(/al[eé]rgic[oa] a(?:\s+la|\s+el|\s+los|\s+las)?\s+([^,.]+)/)?.[1] ?? '')

  const relacion = familia.match(RELACION)?.[1] ?? ''
  const nombreFamiliar = familia.match(new RegExp(`${relacion}\\s*(?:,|que se llama|se llama|es)?\\s*((?:(?!tel[eé]fono\\b|su\\b|y\\b|al\\b|n[uú]mero\\b)[\\p{L}]+\\s*){1,3})`, 'u'))?.[1] ?? ''

  return {
    nombre: mayusculas(nombre),
    edad: edad ? Number(edad) : null,
    sexo,
    localidad: mayusculas(localidad),
    telefono: telefono(propio),
    antecedentes: CRONICAS.filter(([re]) => re.test(propio)).map(([, n]) => n),
    medicamentos: remedios ? remedios.split(/\s*,\s*|\s+y\s+/).filter(Boolean).map(primeraMayuscula) : [],
    alergias: alergia ? [primeraMayuscula(alergia)] : [],
    contactoFamiliar: { nombre: mayusculas(nombreFamiliar), relacion: primeraMayuscula(relacion), telefono: telefono(familia) },
  }
}
