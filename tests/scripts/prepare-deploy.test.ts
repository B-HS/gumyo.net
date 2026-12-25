import { expect, test } from 'bun:test'
import { runDeploySteps } from '@scripts/prepare-deploy'

test('운영 환경으로 실행하고 실패한 단계에서 멈춘다', async () => {
    const steps = [
        ['bun', '-e', "process.exit(process.env.NODE_ENV === 'production' ? 0 : 1)"],
        ['bun', '-e', 'process.exit(3)'],
        ['bun', '-e', 'process.exit(4)'],
    ] as const

    await expect(runDeploySteps(steps)).rejects.toThrow('종료 코드 3')
})
