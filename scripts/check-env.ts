type EnvCheck = { site: string; read: () => unknown }

/** Refuses the local verification origin, because it also lets the image optimizer read local addresses. */
export const checkImageEnv = () => {
    if (process.env.IMAGE_DEV_ORIGIN) throw new Error('IMAGE_DEV_ORIGIN 은 로컬 검증에서만 쓴다. 운영 환경에서 지운다')
}

const ENV_CHECKS: readonly EnvCheck[] = [
    { site: '공통', read: checkImageEnv },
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
    process.stdout.write(`환경변수를 확인했다: 검사 ${ENV_CHECKS.length}개\n`)
}
