import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { Glob } from 'bun'
import { SITE_IDS } from '@shared/constants/site'
import { IIDX_SESSION_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { SITE_PROXY_CONFIG } from '@shared/proxy/site-proxy-config'

const ROOT = join(import.meta.dir, '../..')
const TOOL_FOLDER = 'docs/utils/local-hub'
const THEME_KEYS_LINE = /^const THEME_KEYS = \[(.+)\]$/m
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
