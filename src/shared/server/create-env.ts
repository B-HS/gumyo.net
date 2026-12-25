import { z } from 'zod'

class EnvError extends Error {
    readonly name = 'EnvError'
}

const findIssues = (schema: z.core.$ZodType, value: string | undefined) => {
    try {
        return z.safeParse(schema, value).error?.issues ?? []
    } catch (error) {
        if (error instanceof z.ZodError) return error.issues
        return [{ path: [], message: error instanceof Error ? error.name : typeof error }]
    }
}

export const createEnv = <Shape extends z.ZodRawShape>(prefix: string, shape: Shape) => {
    const schema = z.object(shape)
    let env: z.infer<typeof schema> | null = null

    return () => {
        if (env !== null) return env

        const values = Object.fromEntries(Object.keys(shape).map((name) => [name, process.env[`${prefix}${name}`] || undefined]))
        const reasons = Object.entries(shape).flatMap(([name, field]) =>
            findIssues(field, values[name]).map(({ path, message }) => `${prefix}${[name, ...path].join('.')} (${message})`),
        )
        if (reasons.length > 0) throw new EnvError(`환경변수가 없거나 형식이 맞지 않는다: ${reasons.join(', ')}`)

        env = schema.parse(values)
        return env
    }
}
