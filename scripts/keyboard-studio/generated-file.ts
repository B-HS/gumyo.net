import { join } from 'node:path'
import { format, resolveConfig } from 'prettier'

const PROJECT_DIR = join(import.meta.dir, '..', '..')

export const VENDOR_DIR = join(PROJECT_DIR, 'vendor', 'keyboard-studio')
export const ENTITIES_DIR = join(PROJECT_DIR, 'src', 'entities', 'keyboard-studio')

export const formatGeneratedFile = async (path: string, source: string) => format(source, { ...(await resolveConfig(path)), filepath: path })

export const emitStringConstant = (name: string, value: string) => `export const ${name} = ${JSON.stringify(value)}\n`

export const emitStringRecord = (name: string, record: Record<string, string>) => {
    const body = Object.keys(record)
        .sort()
        .map((key) => `${JSON.stringify(key)}: ${JSON.stringify(record[key])},`)
        .join('\n')
    return `export const ${name}: Record<string, string> = {\n${body}\n}\n`
}

export const omitNodes = (source: string, names: readonly string[]) =>
    names.reduce((result, name) => result.replace(new RegExp(`^[ \\t]*\\(${name}(?:[ \\t][^()\\n]*)?\\)[ \\t]*\\n`, 'gm'), ''), source)
