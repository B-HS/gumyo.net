import { spawn, type Subprocess } from 'bun'
import { writeFileSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { GATEWAY_URL, STORAGE_URL, startGateway } from './gateway'

const ROOT = resolve(import.meta.dir, '../../..')
const HUB_DIR = process.env.HUB_DIR ?? resolve(homedir(), 'personal-repo/b-hub')
const APPS_REPO_DIR = process.env.APPS_REPO_DIR ?? resolve(ROOT, '../gumyo.net-apps')
const APPS_DIR = resolve(APPS_REPO_DIR, 'apps')
const COMPARE_DIR = resolve(HUB_DIR, 'tools/compare/src')
const WORK_DIR = resolve(tmpdir(), 'gumyo-local-hub')
const UPLOAD_DIR = resolve(WORK_DIR, 'upload-server')
const UPLOAD_REVISION = process.env.UPLOAD_REVISION ?? 'origin/dev'
const UPLOAD_PORT = 19405
const UPLOAD_URL = `http://localhost:${UPLOAD_PORT}`
const OBJECT_ROOT = '/r2/compare-bucket'
const START_TIMEOUT_MS = 120_000
const START_POLL_MS = 200
const LOCAL_QUOTA_BYTES = 1024 ** 3

const APPS = {
    blog: { port: 4101, environment: { NEXT_PUBLIC_API_URL: GATEWAY_URL, SITE_URL: 'http://localhost:4101', IMAGE_DEV_ORIGIN: GATEWAY_URL } },
    calendar: { port: 4102, environment: { NEXT_PUBLIC_API_URL: GATEWAY_URL, API_URL: GATEWAY_URL } },
    storage: { port: 4103, environment: { NEXT_PUBLIC_API_BASE_URL: GATEWAY_URL, NEXT_PUBLIC_UPLOAD_SERVER_URL: UPLOAD_URL } },
    resume: { port: 4104, environment: { NEXT_PUBLIC_API_URL: GATEWAY_URL } },
} as const
const APP_ORIGINS = Object.values(APPS).map(({ port }) => `http://localhost:${port}`)

const children: { name: string; process: Subprocess }[] = []

const run = async (command: string[], cwd: string) => {
    const child = spawn(command, { cwd, stdout: 'ignore', stderr: 'pipe' })
    const [errorOutput, exitCode] = await Promise.all([new Response(child.stderr).text(), child.exited])
    if (exitCode !== 0) throw new Error(`${command.join(' ')} 실패(${exitCode}): ${errorOutput}`)
}

const openLog = (name: string) => {
    const path = resolve(WORK_DIR, name)
    writeFileSync(path, '')
    return Bun.file(path)
}

const start = (name: string, command: string[], cwd: string, environment: Record<string, string>) => {
    const child = spawn(command, {
        cwd,
        env: { PATH: process.env.PATH ?? '', HOME: homedir(), ...environment },
        stdout: openLog(`${name}.log`),
        stderr: openLog(`${name}.error.log`),
    })
    children.push({ name, process: child })
    return child
}

const waitFor = async (name: string, url: string) => {
    const deadline = Date.now() + START_TIMEOUT_MS
    while (Date.now() < deadline) {
        const child = children.find((started) => started.name === name)?.process
        if (child && child.exitCode !== null) throw new Error(`${name} 이 시작 중 종료됐다. ${WORK_DIR}/${name}.error.log`)
        const isReady = await fetch(url, { redirect: 'manual' }).then(
            ({ status }) => status < 500,
            () => false,
        )
        if (isReady) return console.log(`${name.padEnd(14)} ${url}`)
        await Bun.sleep(START_POLL_MS)
    }
    throw new Error(`${name} 시작 시간 초과`)
}

const stop = async () => {
    for (const { process: child } of children.toReversed()) child.kill()
    await Promise.all(children.map(({ process: child }) => child.exited))
}

const checkAppsRepo = async () => {
    const hasRootProxy = await Bun.file(resolve(APPS_REPO_DIR, 'src/proxy.ts')).exists()
    const isInstalled = await Bun.file(resolve(APPS_DIR, 'blog/node_modules/.bin/next')).exists()
    if (hasRootProxy || !isInstalled) throw new Error(`앱을 띄울 수 없는 폴더다: ${APPS_REPO_DIR}. README 의 준비를 따른다`)
}

const createLocalData = (ownerId: string) => `
    UPDATE user SET image = NULL, timezone = 'Asia/Seoul', storage_quota_bytes = ${LOCAL_QUOTA_BYTES};
    INSERT INTO calendar_event (id, user_id, uid, summary, location, dtstart, dtend, is_all_day, rrule, group_id, dtstamp) VALUES
        ('local-event-1', '${ownerId}', 'local-1', '디자인 점검', '회의실', TIMESTAMP(CURDATE(), '10:00:00'), TIMESTAMP(CURDATE(), '11:30:00'), 0, NULL, 'compare-group-admin', NOW()),
        ('local-event-2', '${ownerId}', 'local-2', '배포 준비', NULL, TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '14:00:00'), TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '15:00:00'), 0, NULL, 'compare-group-admin', NOW()),
        ('local-event-3', '${ownerId}', 'local-3', '휴가', NULL, CURDATE() + INTERVAL 3 DAY, CURDATE() + INTERVAL 6 DAY, 1, NULL, NULL, NOW()),
        ('local-event-4', '${ownerId}', 'local-4', '주간 회의', NULL, TIMESTAMP(CURDATE() - INTERVAL 7 DAY, '09:30:00'), TIMESTAMP(CURDATE() - INTERVAL 7 DAY, '10:00:00'), 0, '{"freq": "WEEKLY", "interval": 1}', 'compare-group-admin', NOW());
`

const prepareDatabase = async () => {
    const [{ runMysql }, { SIDE_CONFIG, MYSQL_ROOT_PASSWORD }, { WEB_RESUME }, constants, schema, seed] = await Promise.all([
        import(resolve(COMPARE_DIR, 'database.ts')),
        import(resolve(COMPARE_DIR, 'config.ts')),
        import(resolve(COMPARE_DIR, 'browser/web-resume.ts')),
        Bun.file(resolve(APPS_DIR, 'blog/lib/constants.ts')).text(),
        Bun.file(resolve(HUB_DIR, 'database/schema.sql')).text(),
        Bun.file(resolve(HUB_DIR, 'database/seed.sql')).text(),
    ])
    const ownerId = constants.match(/OWNER_USER_ID = '([^']+)'/)?.[1]
    if (!ownerId) throw new Error('블로그 소유자 ID 를 찾지 못했다')
    const { database } = SIDE_CONFIG.rust
    const resumeText = JSON.stringify(WEB_RESUME).replaceAll('\\', '\\\\').replaceAll("'", "\\'")
    await runMysql(`
        DROP DATABASE IF EXISTS ${database};
        CREATE DATABASE ${database};
        CREATE USER IF NOT EXISTS ${database} IDENTIFIED BY '${MYSQL_ROOT_PASSWORD}';
        GRANT ALL ON ${database}.* TO ${database};
    `)
    const localSeed = seed.replaceAll('compare-user-admin', ownerId).replaceAll('https://blogimg.gumyo.net', `${STORAGE_URL}/compare-bucket`)
    await runMysql(
        [
            'SET FOREIGN_KEY_CHECKS = 0;',
            schema,
            'SET FOREIGN_KEY_CHECKS = 1;',
            localSeed,
            `UPDATE resumes SET data = '${resumeText}' WHERE type = 'web';`,
            createLocalData(ownerId),
        ].join('\n'),
        database,
    )
    return ownerId
}

const fillStorage = async (upstreamUrl: string, ownerId: string) => {
    const picture = Bun.file(resolve(HUB_DIR, 'public/icon/bicon.png'))
    const put = (key: string, body: Blob | string, contentType: string) =>
        fetch(`${upstreamUrl}${OBJECT_ROOT}/${encodeURI(key)}`, { method: 'PUT', body, headers: { 'content-type': contentType } })
    await Promise.all([
        ...[
            '11111111-1111-4111-8111-111111111111.webp',
            'blog/22222222-2222-4222-8222-222222222222.webp',
            'messages/33333333.webp',
            'elsewhere/4.webp',
            'users/compare-user-normal/b/photo.png',
        ].map((key) => put(key, picture, 'image/png')),
        put('users/compare-user-normal/a/보고서 1.pdf', '%PDF-1.4', 'application/pdf'),
        put('users/compare-user-normal/g/deep.txt', '깊은 폴더의 파일', 'text/plain; charset=utf-8'),
        put(`users/${ownerId}/f/admin.txt`, '관리자 파일', 'text/plain; charset=utf-8'),
    ])
}

const prepareUploadServer = async () => {
    const archive = resolve(WORK_DIR, 'upload-server.tar')
    await rm(UPLOAD_DIR, { recursive: true, force: true })
    await mkdir(UPLOAD_DIR, { recursive: true })
    await run(['git', '-C', HUB_DIR, 'archive', '--output', archive, `${UPLOAD_REVISION}:deploy/upload-server`], ROOT)
    await run(['tar', '-x', '-f', archive, '-C', UPLOAD_DIR], ROOT)
    await run(['bun', 'install', '--frozen-lockfile'], UPLOAD_DIR)
}

const main = async () => {
    await checkAppsRepo()
    await mkdir(WORK_DIR, { recursive: true })
    await run(['docker', 'compose', 'up', '-d', '--wait', 'mysql', 'mongo-rust'], HUB_DIR)
    const [{ RUST_BINARY, SIDE_CONFIG, CRON_SECRET, createServerEnv }, { createUpstreamServer }, { authSuite }, { AI_UPSTREAM }] = await Promise.all([
        import(resolve(COMPARE_DIR, 'config.ts')),
        import(resolve(COMPARE_DIR, 'upstream.ts')),
        import(resolve(COMPARE_DIR, 'cases/auth.ts')),
        import(resolve(COMPARE_DIR, 'cases/ai.ts')),
    ])
    const { port, upstreamPort } = SIDE_CONFIG.rust
    const hubUrl = `http://127.0.0.1:${port}`
    const upstreamUrl = `http://127.0.0.1:${upstreamPort}`

    const [ownerId] = await Promise.all([prepareDatabase(), prepareUploadServer()])
    createUpstreamServer('rust', [...authSuite.upstream, ...AI_UPSTREAM])
    await fillStorage(upstreamUrl, ownerId)

    start('hub', [RUST_BINARY], WORK_DIR, {
        ...createServerEnv('rust'),
        BASE_URL: GATEWAY_URL,
        COOKIE_DOMAIN: '',
        TRUSTED_ORIGINS: APP_ORIGINS.join(','),
        UPLOAD_SERVER_URL: `${UPLOAD_URL}/upload-blog-image`,
        R2_CUSTOM_DOMAIN: `${STORAGE_URL}/compare-bucket`,
    })
    await waitFor('hub', `${hubUrl}/api/blog/posts`)
    startGateway({ hubUrl, upstreamUrl, appOrigins: APP_ORIGINS })
    await waitFor('gateway', `${GATEWAY_URL}/api/health`)

    start('upload-server', ['bun', '--no-env-file', '--preload', resolve(COMPARE_DIR, 'origin-preload.ts'), 'index.ts'], UPLOAD_DIR, {
        PORT: String(UPLOAD_PORT),
        HUB_BASE_URL: hubUrl,
        UPLOAD_SERVER_SECRET: CRON_SECRET,
        ALLOWED_ORIGINS: APP_ORIGINS.join(','),
        UPSTREAM_ORIGIN: upstreamUrl,
        R2_END_POINT: `${upstreamUrl}/r2`,
        R2_ACCESS_KEY_ID: 'compare-r2-id',
        R2_SECRET_ACCESS_KEY: 'compare-r2-secret',
        R2_BUCKET: 'compare-bucket',
    })
    await waitFor('upload-server', `${UPLOAD_URL}/health`)

    await Promise.all(
        Object.entries(APPS).map(([name, { port: appPort, environment }]) => {
            const directory = resolve(APPS_DIR, name)
            start(name, [resolve(directory, 'node_modules/.bin/next'), 'dev', '-p', String(appPort), '-H', 'localhost'], directory, {
                NEXT_TELEMETRY_DISABLED: '1',
                ...environment,
            })
            return waitFor(name, `http://localhost:${appPort}/`)
        }),
    )
    console.log(`준비됐다. 기록은 ${WORK_DIR} 에 있다.`)
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, async () => {
        await stop()
        process.exit(0)
    })
}

try {
    await main()
} catch (error) {
    console.error(error)
    await stop()
    process.exit(1)
}
