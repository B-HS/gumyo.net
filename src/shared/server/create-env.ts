import { z } from 'zod'

export const createEnv = <Shape extends z.ZodRawShape>(prefix: string, shape: Shape) => {
    const schema = z.object(shape)
    let env: z.infer<typeof schema> | null = null

    return () => {
        if (env !== null) return env

        const result = schema.safeParse(Object.fromEntries(Object.keys(shape).map((name) => [name, process.env[`${prefix}${name}`] || undefined])))
        if (!result.success) {
            throw new z.ZodError(result.error.issues.map((issue) => ({ ...issue, path: [`${prefix}${issue.path.join('.')}`] })))
        }

        env = result.data
        return env
    }
}
