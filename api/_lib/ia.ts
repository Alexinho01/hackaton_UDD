import OpenAI from 'openai'

let client: OpenAI | undefined

export const iaDisponible = () => Boolean(process.env.IA_API_KEY && process.env.IA_BASE_URL && process.env.IA_MODELO)
export const modelo = () => process.env.IA_MODELO as string

// Perezoso: las variables se leen al primer uso, no al importar el módulo.
export const getClient = () =>
  (client ??= new OpenAI({ apiKey: process.env.IA_API_KEY, baseURL: process.env.IA_BASE_URL, timeout: 25_000, maxRetries: 1 }))
