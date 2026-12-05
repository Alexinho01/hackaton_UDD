import Anthropic from '@anthropic-ai/sdk'

let client: Anthropic | undefined

// Perezoso: sin ANTHROPIC_API_KEY, `new Anthropic()` lanza al importar el módulo.
export const getClient = () => (client ??= new Anthropic())
