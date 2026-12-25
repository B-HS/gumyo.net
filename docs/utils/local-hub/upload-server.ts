import { resolve } from 'node:path'
import { LOOPBACK_ADDRESSES } from './commands'

type UploadServer = { port: number; fetch: (request: Request) => Response | Promise<Response>; maxRequestBodySize: number }

const { default: server }: { default: UploadServer } = await import(resolve(process.cwd(), 'index.ts'))

LOOPBACK_ADDRESSES.forEach((hostname) => Bun.serve({ ...server, hostname }))
