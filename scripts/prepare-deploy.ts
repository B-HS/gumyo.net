type DeployStep = readonly [string, ...string[]]

const ENV_CHECK_STEP: DeployStep = ['bun', 'run', 'check:env']
const SITE_STEPS: readonly DeployStep[] = [
    ['bun', 'run', 'db:migrate:iidx-rank'],
    ['bun', 'run', 'db:seed-admins:iidx-rank'],
    ['bun', 'run', 'db:migrate:trip'],
]

/**
 * Runs the commands one by one with `NODE_ENV=production` and stops at the first failure.
 * @param steps - a command with its arguments, such as `['bun', 'run', 'db:migrate:trip']`
 */
export const runDeploySteps = async (steps: readonly DeployStep[]) => {
    for (const step of steps) {
        const { exited } = Bun.spawn([...step], { env: { ...process.env, NODE_ENV: 'production' }, stdio: ['ignore', 'inherit', 'inherit'] })
        const exitCode = await exited
        if (exitCode !== 0) throw new Error(`배포 준비를 멈췄다: ${step.join(' ')} (종료 코드 ${exitCode})`)
    }
}

if (import.meta.main) await runDeploySteps([ENV_CHECK_STEP, ...SITE_STEPS])
