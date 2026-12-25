type EnvCheck = { site: string; read: () => unknown }

const ENV_CHECKS: readonly EnvCheck[] = [
    { site: 'blog', read: async () => (await import('@shared/blog/server/env')).getEnv() },
    { site: 'luck', read: async () => (await import('@shared/luck/server/env')).getLuckEnv() },
    {
        site: 'iidx-rank',
        read: async () => {
            const { getDatabaseEnv, getEnv } = await import('@shared/iidx-rank/server/env')
            return { ...getDatabaseEnv(), ...getEnv() }
        },
    },
    { site: 'trip', read: async () => (await import('@shared/trip/server/env')).checkEnv() },
]

/**
 * Reads the environment of every site and returns one message per failed site.
 * @param checks - `read` calls the `getEnv` of the site, such as `async () => (await import('@shared/trip/server/env')).getEnv()`
 */
export const findEnvIssues = async (checks: readonly EnvCheck[]) => {
    const results = await Promise.allSettled(checks.map(async ({ read }) => read()))
    return results.flatMap((result, index) =>
        result.status === 'rejected'
            ? [`${checks[index]?.site}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`]
            : [],
    )
}

if (import.meta.main) {
    const issues = await findEnvIssues(ENV_CHECKS)
    if (issues.length > 0) {
        process.stderr.write(`${issues.join('\n')}\n`)
        process.exit(1)
    }
    process.stdout.write(`환경변수를 확인했다: 사이트 ${ENV_CHECKS.length}개\n`)
}
