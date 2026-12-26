import { constants } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { AUTH_SECRET, HUB_ONLY_ACCOUNTS, type HubOnlyAccount } from './accounts'
import { type ProcessGroup, run } from './commands'
import { createDatabase, createDatabaseUrl, runSql, toSqlText } from './database'
import { getFileUrl } from './gateway'
import { createHubData } from './seeds/hub'
import { createLongResume, type WebResume } from './seeds/resume'
import type { Slot } from './slot'

const COMPARE_DIRECTORY = 'tools/compare/src'
const SEED_ADMIN_ID = 'compare-user-admin'
const SEED_PICTURE_ORIGIN = 'https://blogimg.gumyo.net'
const BUCKET = 'compare-bucket'
const UNREACHABLE_MONGO_URL = 'mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=200&connectTimeoutMS=200'
const PICTURE_PATH = 'public/icon/bicon.png'
const THUMBNAIL_WIDTH = 100
const UPLOAD_REVISION = process.env.UPLOAD_REVISION ?? 'origin/dev'
const UPLOAD_LAUNCHER = resolve(import.meta.dir, 'upload-server.ts')
const START_TIMEOUT_MS = 30_000

export type Fixture = { match: RegExp; status?: number; headers?: Record<string, string>; body: string | Uint8Array<ArrayBuffer> }
type Suite = { upstream?: Fixture[] }
type ServerAddresses = { port: number; upstreamPort: number; databaseUrl: string; mongoUri: string }

type CompareTools = {
    config: { CRON_SECRET: string; createEnvironment: (addresses: ServerAddresses) => Record<string, string> }
    roles: { ADD_ROLES: string }
    upstream: { createUpstreamServerAt: (port: number, fixtures: Fixture[]) => { stop: () => Promise<void> } }
    resume: { WEB_RESUME: WebResume }
    auth: { AUTH_UPSTREAM: Fixture[] }
    ai: { AI_UPSTREAM: Fixture[] }
    mail: { MAIL_UPSTREAM: Fixture[] }
    spotify: { spotifySuite: Suite }
    weather: { weatherSuite: Suite }
}

const TOOL_PATHS = {
    config: 'config.ts',
    roles: 'roles.ts',
    upstream: 'upstream.ts',
    resume: 'browser/web-resume.ts',
    auth: 'cases/auth.ts',
    ai: 'cases/ai.ts',
    mail: 'cases/mail.ts',
    spotify: 'cases/spotify.ts',
    weather: 'cases/weather.ts',
} as const satisfies Record<keyof CompareTools, string>

const loadTool = async <Name extends keyof CompareTools>(hubDirectory: string, name: Name): Promise<CompareTools[Name]> =>
    import(resolve(hubDirectory, COMPARE_DIRECTORY, TOOL_PATHS[name]))

const createGithubFixtures = ({ role, name, githubId, email }: HubOnlyAccount): Fixture[] => [
    {
        match: new RegExp(`github\\.com/login/oauth/access_token .*code=${role}&`),
        body: JSON.stringify({ access_token: `token-${role}`, token_type: 'bearer', scope: 'read:user,user:email' }),
    },
    {
        match: new RegExp(`api\\.github\\.com/user/emails#token-${role}$`),
        body: JSON.stringify([{ email, primary: true, verified: true }]),
    },
    {
        match: new RegExp(`api\\.github\\.com/user#token-${role}$`),
        body: JSON.stringify({ id: githubId, login: role, name, email, avatar_url: null }),
    },
]

export const startServices = async (slot: Slot, hubDirectory: string, extraFixtures: Fixture[]) => {
    const [upstream, auth, ai, mail, spotify, weather] = await Promise.all([
        loadTool(hubDirectory, 'upstream'),
        loadTool(hubDirectory, 'auth'),
        loadTool(hubDirectory, 'ai'),
        loadTool(hubDirectory, 'mail'),
        loadTool(hubDirectory, 'spotify'),
        loadTool(hubDirectory, 'weather'),
    ])
    upstream.createUpstreamServerAt(slot.ports.services, [
        ...extraFixtures,
        ...HUB_ONLY_ACCOUNTS.flatMap(createGithubFixtures),
        ...auth.AUTH_UPSTREAM,
        ...mail.MAIL_UPSTREAM,
        ...ai.AI_UPSTREAM,
        ...(spotify.spotifySuite.upstream ?? []),
        ...(weather.weatherSuite.upstream ?? []),
    ])
}

export const storeFile = async (slot: Slot, path: string, body: Blob | string, contentType: string) => {
    const response = await fetch(`${slot.servicesUrl}/r2/${encodeURI(path)}`, { method: 'PUT', body, headers: { 'content-type': contentType } })
    if (!response.ok) throw new Error(`파일을 넣지 못했다: ${path} ${response.status}`)
}

/** Every site that runs a hub reads the id of its owner here, even a site without an old app. */
export const getOwnerIdPath = (oldDirectory: string) => resolve(oldDirectory, 'apps/blog/lib/constants.ts')

const readOwnerId = async (oldDirectory: string) => {
    const constants = await Bun.file(getOwnerIdPath(oldDirectory)).text()
    const ownerId = /OWNER_USER_ID = '([^']+)'/.exec(constants)?.[1]
    if (ownerId === undefined) throw new Error('블로그 소유자 ID 를 찾지 못했다')
    return ownerId
}

const TURN_APPS_ON = "UPDATE domain_switch SET mode = 'on';"

type HubDatabaseOptions = { hubDirectory: string; sourceDirectory: string; pictureUrl: string; ownerId: string }

const createHubDatabase = async (slot: Slot, { hubDirectory, sourceDirectory, pictureUrl, ownerId }: HubDatabaseOptions) => {
    const name = slot.databases.hub
    const [seed, { ADD_ROLES }, { WEB_RESUME }, thumbnail] = await Promise.all([
        Bun.file(resolve(sourceDirectory, 'database/seed.sql')).text(),
        loadTool(hubDirectory, 'roles'),
        loadTool(hubDirectory, 'resume'),
        sharp(resolve(hubDirectory, PICTURE_PATH)).resize(THUMBNAIL_WIDTH).webp().toBuffer(),
    ])
    await createDatabase(name)
    await run([getHubBinary(sourceDirectory), 'migrate'], { environment: { DATABASE_URL: createDatabaseUrl(name) } })
    await runSql(
        [
            seed.replaceAll(SEED_ADMIN_ID, ownerId).replaceAll(SEED_PICTURE_ORIGIN, pictureUrl),
            ADD_ROLES,
            TURN_APPS_ON,
            `UPDATE resumes SET data = ${toSqlText(JSON.stringify(createLongResume(WEB_RESUME)))} WHERE type = 'web';`,
            createHubData({ ownerId, pictureUrl, thumbnail, hasTrender: slot.site === 'trender' }),
        ].join('\n'),
        name,
    )
}

const fillBucket = async (slot: Slot, hubDirectory: string, ownerId: string) => {
    const picture = Bun.file(resolve(hubDirectory, PICTURE_PATH))
    const store = async (key: string, body: Blob | string, contentType: string) => storeFile(slot, `${BUCKET}/${key}`, body, contentType)
    await Promise.all([
        ...[
            '11111111-1111-4111-8111-111111111111.webp',
            'blog/22222222-2222-4222-8222-222222222222.webp',
            'messages/33333333.webp',
            'elsewhere/4.webp',
            'users/compare-user-normal/b/photo.png',
        ].map(async (key) => store(key, picture, 'image/png')),
        store('users/compare-user-normal/a/보고서 1.pdf', '%PDF-1.4', 'application/pdf'),
        store('users/compare-user-normal/g/deep.txt', '깊은 폴더의 파일', 'text/plain; charset=utf-8'),
        store(`users/${ownerId}/f/admin.txt`, '관리자 파일', 'text/plain; charset=utf-8'),
    ])
}

export type HubOptions = {
    hubDirectory: string
    sourceDirectory: string
    oldDirectory: string
    hasConsole: boolean
    signedFileUrl?: string
    hubApp?: string
    environment?: Record<string, string>
}

export const getHubBinary = (sourceDirectory: string) => process.env.HUB_BINARY ?? resolve(sourceDirectory, 'target/debug/hub')

export const startHub = async (slot: Slot, processes: ProcessGroup, options: HubOptions) => {
    const { hubDirectory, sourceDirectory, oldDirectory, hasConsole, signedFileUrl, hubApp, environment = {} } = options
    const pictureUrl = getFileUrl(slot, BUCKET)
    const binary = resolve(slot.data, 'hub')
    const [{ CRON_SECRET, createEnvironment }, ownerId] = await Promise.all([loadTool(hubDirectory, 'config'), readOwnerId(oldDirectory)])
    await Promise.all([
        createHubDatabase(slot, { hubDirectory, sourceDirectory, pictureUrl, ownerId }),
        fillBucket(slot, hubDirectory, ownerId),
        copyFile(getHubBinary(sourceDirectory), binary, constants.COPYFILE_FICLONE),
    ])
    // A hub without all addresses of the app answers 503 whatever the database says. This command fails then and tells why.
    if (hubApp !== undefined) await run([binary, 'domain', hubApp, 'on'], { environment: { DATABASE_URL: createDatabaseUrl(slot.databases.hub) } })
    processes.start('hub', {
        command: [binary],
        cwd: slot.data,
        environment: {
            ...createEnvironment({
                port: slot.ports.server,
                upstreamPort: slot.ports.services,
                databaseUrl: createDatabaseUrl(slot.databases.hub),
                mongoUri: UNREACHABLE_MONGO_URL,
            }),
            BASE_URL: slot.origins.hub,
            COOKIE_DOMAIN: '',
            BETTER_AUTH_SECRET: AUTH_SECRET,
            TRUSTED_ORIGINS: [slot.origins.old, slot.origins.new].join(','),
            UPLOAD_SERVER_URL: `${slot.origins.upload}/upload-blog-image`,
            R2_CUSTOM_DOMAIN: signedFileUrl === undefined ? pictureUrl : `${signedFileUrl}/${BUCKET}`,
            TRENDER_WEBHOOK_SECRET: CRON_SECRET,
            ...(hasConsole ? { CONSOLE_URL: slot.origins.new } : {}),
            ...(hubApp === undefined ? {} : { [`${hubApp.toUpperCase()}_PUBLIC_URL`]: slot.origins.new }),
            ...environment,
        },
    })
    await processes.waitForAnswer('hub', `http://127.0.0.1:${slot.ports.server}/api/health`, START_TIMEOUT_MS)
    const { ok, status } = await fetch(`http://127.0.0.1:${slot.ports.server}/api/blog/posts`)
    if (!ok) throw new Error(`hub 가 DB 를 읽지 못한다(${status}). ${processes.getLogPath('hub')}`)
    return { ownerId }
}

export const startUploadServer = async (slot: Slot, processes: ProcessGroup, hubDirectory: string) => {
    const directory = resolve(slot.data, 'upload-server')
    const archive = resolve(slot.data, 'upload-server.tar')
    const { CRON_SECRET } = await loadTool(hubDirectory, 'config')
    await mkdir(directory, { recursive: true })
    await run(['git', '-C', hubDirectory, 'archive', '--output', archive, `${UPLOAD_REVISION}:deploy/upload-server`])
    await run(['tar', '-x', '-f', archive, '-C', directory])
    await run(['bun', 'install', '--frozen-lockfile'], { cwd: directory })
    processes.start('upload-server', {
        command: ['bun', '--no-env-file', '--preload', resolve(hubDirectory, COMPARE_DIRECTORY, 'origin-preload.ts'), UPLOAD_LAUNCHER],
        cwd: directory,
        environment: {
            PORT: String(slot.ports.upload),
            HUB_BASE_URL: `http://127.0.0.1:${slot.ports.server}`,
            UPLOAD_SERVER_SECRET: CRON_SECRET,
            ALLOWED_ORIGINS: [slot.origins.old, slot.origins.new].join(','),
            UPSTREAM_ORIGIN: slot.servicesUrl,
            R2_END_POINT: `${slot.servicesUrl}/r2`,
            R2_ACCESS_KEY_ID: 'compare-r2-id',
            R2_SECRET_ACCESS_KEY: 'compare-r2-secret',
            R2_BUCKET: BUCKET,
        },
    })
    await processes.waitForAnswer('upload-server', `http://127.0.0.1:${slot.ports.upload}/health`, START_TIMEOUT_MS)
}
