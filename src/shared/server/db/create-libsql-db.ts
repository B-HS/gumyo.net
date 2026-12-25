import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'

type LibsqlDbOptions<Schema> = { schema: Schema; url: string; authToken?: string }

const LOCAL_FILE_URL = /^file:(?:\/\/)?([^?#]+)/

const createLocalDirectory = (url: string) => {
    const [, path] = LOCAL_FILE_URL.exec(url) ?? []
    if (path !== undefined) mkdirSync(dirname(decodeURIComponent(path)), { recursive: true })
}

export const createLibsqlDb = <Schema extends Record<string, unknown>>({ schema, url, authToken }: LibsqlDbOptions<Schema>) => {
    createLocalDirectory(url)
    return drizzle(createClient({ url, authToken }), { schema })
}
