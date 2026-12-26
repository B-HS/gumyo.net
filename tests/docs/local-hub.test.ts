import { expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Glob } from 'bun'
import { SITE_IDS } from '@shared/constants/site'
import { IIDX_SESSION_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { SITE_PROXY_CONFIG } from '@shared/proxy/site-proxy-config'

const ROOT = join(import.meta.dir, '../..')
const TOOL_FOLDER = 'docs/utils/local-hub'
const THEME_KEYS_LINE = /^const THEME_KEYS = \[(.+)\]$/m
const LOCAL_CONSTANT = /^const (\w+)/gm
const STORAGE_KEY = /storageKey: '([^']+)'/g

const readText = (path: string) => Bun.file(join(ROOT, path)).text()

test('로컬 확인 도구는 모든 사이트의 테마 저장 키에 고른 테마를 넣는다', async () => {
    const paths = await Array.fromAsync(new Glob('src/shared/**/constants/*.ts').scan({ cwd: ROOT }))
    const storageKeys = (await Promise.all(paths.map(readText))).flatMap((text) => [...text.matchAll(STORAGE_KEY)].map(([, key]) => `'${key}'`))
    const themeKeys = THEME_KEYS_LINE.exec(await readText(`${TOOL_FOLDER}/browser.ts`))?.[1]?.split(', ')

    expect(storageKeys).toContain("'rbms-theme'")
    expect(themeKeys?.toSorted()).toEqual([...new Set(storageKeys)].toSorted())
})

test('로컬 확인 도구는 API 를 hub 로 넘기는 사이트의 앱을 hub 에서 켠다', async () => {
    const text = await readText(`${TOOL_FOLDER}/sites.ts`)
    const apps = SITE_IDS.flatMap((site) => SITE_PROXY_CONFIG[site].hubApiPrefix?.replace('/api/', '') ?? [])

    expect(apps).toContain('rbms')
    expect(apps.filter((app) => !text.includes(`hubApp: '${app}'`))).toEqual([])
})

test('로컬 확인 도구의 iidx-rank 역할은 중계가 덮어쓸 수 있는 범위에 세션 쿠키를 넣는다', async () => {
    const [accounts, gateway] = await Promise.all(['accounts.ts', 'gateway.ts'].map((name) => readText(`${TOOL_FOLDER}/${name}`)))

    expect(gateway).toContain('Domain=${domain}')
    expect(accounts).toContain(`const IIDX_SESSION_COOKIE = '${IIDX_SESSION_COOKIE_NAME}'`)
    expect(accounts).toContain('{ name: IIDX_SESSION_COOKIE, value: token, domain: `.${slot.domain}` }')
})

test('로컬 확인 도구는 옛 앱의 폴더가 없으면 채울 환경변수를 알리고 시작하지 않는다', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'local-hub-test-'))
    try {
        const command = ['start', 'rbms', '--slot', '99', '--hub-dir', directory, '--old-dir', join(directory, 'missing')]
        const child = Bun.spawn([process.execPath, '--no-env-file', join(ROOT, TOOL_FOLDER, 'stack.ts'), ...command], {
            cwd: ROOT,
            env: { ...process.env, LOCAL_HUB_WORK_DIR: join(directory, 'work') },
            stdout: 'ignore',
            stderr: 'pipe',
        })
        const [message, exitCode] = await Promise.all([new Response(child.stderr).text(), child.exited])

        expect(message).toContain('APPS_REPO_DIR')
        expect(exitCode).toBe(1)
    } finally {
        await rm(directory, { recursive: true, force: true })
    }
})

test('rbms 문서에 적은 시험 자료의 곡 수가 만드는 수와 같다', async () => {
    const [seed, document] = await Promise.all([readText(`${TOOL_FOLDER}/seeds/rbms.ts`), readText('docs/memory/sites/rbms.md')])
    const chartCount = /^const CHART_COUNT = (\d+)$/m.exec(seed)?.[1]
    const playedCount = /id: USER_ID, chartCount: (\d+)/.exec(seed)?.[1]

    expect(document).toContain(`앞쪽 ${chartCount}곡에 차트 정보가 있고, 그 가운데 앞쪽 ${playedCount}곡에 \`local_user\` 의 기록이 있다`)
})

test('로컬 확인 도구에는 부르는 곳이 없는 함수와 상수를 두지 않는다', async () => {
    const paths = await Array.fromAsync(new Glob(`${TOOL_FOLDER}/*.ts`).scan({ cwd: ROOT }))
    const unused = (await Promise.all(paths.map(readText))).flatMap((text) =>
        [...text.matchAll(LOCAL_CONSTANT)].flatMap(([, name]) => (name && text.split(new RegExp(`\\b${name}\\b`)).length === 2 ? name : [])),
    )

    expect(paths).toContain(`${TOOL_FOLDER}/accounts.ts`)
    expect(unused).toEqual([])
})
