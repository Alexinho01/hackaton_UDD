import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Monta api/*.ts en /api/<nombre> durante el desarrollo, con la firma (req, res) de Vercel.
function apiDev(): Plugin {
  return {
    name: 'api-dev',
    configureServer(server) {
      // Los handlers de api/ leen process.env; Vite solo expone VITE_* al cliente, así que se vuelcan aquí.
      for (const [k, v] of Object.entries(loadEnv(server.config.mode, process.cwd(), ''))) process.env[k] ??= v
      server.middlewares.use('/api', async (req, res, next) => {
        const nombre = (req.url ?? '').split('?')[0].replace(/^\//, '')
        if (!/^[a-z][\w-]*$/i.test(nombre) || !existsSync(join(server.config.root, 'api', `${nombre}.ts`))) {
          return next()
        }
        ;(req as typeof req & { query?: unknown }).query = Object.fromEntries(new URL(req.url ?? '', 'http://localhost').searchParams)
        const r = res as ServerResponse & { status: (c: number) => unknown; json: (b: unknown) => void; send: (b: Buffer) => void }
        r.status = (codigo) => {
          res.statusCode = codigo
          return r
        }
        r.json = (cuerpo) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(cuerpo))
        }
        r.send = (cuerpo) => {
          res.end(cuerpo)
        }
        try {
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const texto = Buffer.concat(chunks).toString()
          try {
            ;(req as typeof req & { body?: unknown }).body = texto ? JSON.parse(texto) : undefined
          } catch {
            r.status(400)
            return r.json({ error: 'JSON inválido' })
          }
          const modulo = await server.ssrLoadModule(`/api/${nombre}.ts`)
          await modulo.default(req, r)
        } catch (e) {
          server.ssrFixStacktrace(e as Error)
          if (res.headersSent) res.end()
          else {
            r.status(500)
            r.json({ error: (e as Error).message })
          }
        }
      })
    },
  }
}

export default defineConfig({ plugins: [react(), apiDev()] })
