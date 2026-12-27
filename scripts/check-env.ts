type EnvCheck = { site: string; read: () => unknown }

/** Refuses the local verification origin, because it also lets the image optimizer read local addresses. */
export const checkImageEnv = () => {
    if (process.env.IMAGE_DEV_ORIGIN) throw new Error('IMAGE_DEV_ORIGIN 은 로컬 검증에서만 쓴다. 운영 환경에서 지운다')
}

const ANALYTICS_VALUES: readonly (string | undefined)[] = ['0', '1']

/** Asks for a decision, because without a value the statistics are off and nothing tells. */
export const checkBlogAnalyticsEnv = () => {
    if (!ANALYTICS_VALUES.includes(process.env.BLOG_ANALYTICS_ENABLED))
        throw new Error('BLOG_ANALYTICS_ENABLED 를 적는다. 1 이면 방문 통계를 켜고 0 이면 끈다')
}

const ENV_CHECKS: readonly EnvCheck[] = [
    { site: '공통', read: checkImageEnv },
    { site: 'blog', read: checkBlogAnalyticsEnv },
    { site: 'blog', read: async () => (await import('@shared/blog/server/env')).getEnv() },
    { site: 'luck', read: async () => (await import('@shared/luck/server/env')).getLuckEnv() },
]

/**
 * Reads the environment of every site and returns one message per failed site.
 * @param checks - `read` calls the `getEnv` of the site, such as `async () => (await import('@shared/blog/server/env')).getEnv()`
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
