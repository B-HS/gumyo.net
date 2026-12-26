import { exists } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { AUTH_SECRET } from './accounts'
import { run } from './commands'
import { copyDatabase, createAppDatabaseUrl, createDatabase, createDatabaseUrl, runSql } from './database'
import { getFileUrl } from './gateway'
import { type Fixture, getHubBinary, storeFile } from './hub'
import { MAIL_PATH } from './mailbox'
import { createHubIidxData } from './seeds/iidx-rank-hub'
import { createHubLuckData } from './seeds/luck-hub'
import { createRbmsData } from './seeds/rbms'
import { copyTripToHub } from './seeds/trip-hub'
import { type AppSide, getSqlitePath, type Slot } from './slot'
import { createOldTrenderDatabase } from './trender'

const SEED_DIRECTORY = resolve(import.meta.dir, 'seeds')
const LAUNCHER_DIRECTORY = resolve(import.meta.dir, 'old-apps')
const SIGNED_FILE_URL = 'https://local-hub.r2.cloudflarestorage.com'
const CRON_SECRET = 'local-hub-only-cron-secret-0123456789'
const ENCRYPTION_KEY = Buffer.from('local-hub-only-encryption-key-32').toString('base64')
const SOCIAL_CREDENTIALS = { github: 'local-github', naver: 'local-naver' }

const BADGE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e11d48"/></svg>'
const ICO_SIDE = 32
const ICO_HEADER_BYTES = 22
const BITMAP_HEADER_BYTES = 40

const IIDX_BUCKET = 'iidx-files'
const IIDX_AVATAR_KEY = 'avatar/00000000-0000-4000-8000-0000000000a1.png'
const IIDX_FIXTURE_DIRECTORY = 'apps/iidx-rank/src/entities/catalog/__tests__/fixtures'
const IIDX_SHEETS = { normal: '1873149697', hard: '0', intro: '1525735813' }
const TRIP_BUCKET = 'trip-files'
const TRIP_AVATAR_KEY = 'uploads/avatar/2026/12/local.png'

type Environment = Record<string, string>

export type Directories = { hub: string; hubSource: string; old: string; new: string }

type Preparation = { slot: Slot; directories: Directories; ownerId: string | null }

export type SiteStack = {
    hub?: {
        hasUpload?: boolean
        hasConsole?: boolean
        signedFileUrl?: string
        hubApp?: string
        createEnvironment?: (slot: Slot) => Environment
    }
    needsServices: boolean
    hasMail?: boolean
    old: { createEnvironment: (slot: Slot) => Environment; launcher?: string } | null
    createNewEnvironment: (slot: Slot) => Environment
    createFixtures?: (directories: Directories) => Promise<Fixture[]>
    listDatabases: (slot: Slot) => string[]
    prepare?: (preparation: Preparation) => Promise<void>
}

const addPrefix = (site: SiteId, environment: Environment): Environment =>
    Object.fromEntries(Object.entries(environment).map(([name, value]) => [`${getSiteConfig(site).envPrefix}${name}`, value]))

const createHubEnvironment = ({ origins, internalHubUrl, site }: Slot): Environment => ({
    NEXT_PUBLIC_HUB_API_URL: origins.hub,
    HUB_API_URL: internalHubUrl,
    NEXT_PUBLIC_HUB_UPLOAD_URL: origins.upload,
    IMAGE_DEV_ORIGIN: origins.hub,
    [`${getSiteConfig(site).envPrefix}SITE_URL`]: origins.new,
})

const createSqliteUrl = (slot: Slot, side: AppSide) => `file:${getSqlitePath(slot, side)}`

const migrateNewDatabase = async ({ slot, directories }: Preparation, environment: Environment) => {
    const script = `scripts/${slot.site}/migrate.ts`
    if (!(await exists(resolve(directories.new, script)))) return
    await run(['bun', '--no-env-file', '--conditions=react-server', script], { cwd: directories.new, environment })
}

const storePicture = async (slot: Slot, { hub }: Directories, path: string) =>
    storeFile(slot, path, Bun.file(resolve(hub, 'public/icon/bicon.png')), 'image/png')

const createIidxStorageEnvironment = (slot: Slot): Environment => ({
    R2_ACCESS_KEY: 'local-r2-id',
    R2_SECRET_KEY: 'local-r2-secret',
    R2_URL: `${slot.servicesUrl}/r2/${IIDX_BUCKET}`,
})
const createOldIidxEnvironment = (slot: Slot): Environment => ({
    ...createIidxStorageEnvironment(slot),
    DATABASE_URL: createSqliteUrl(slot, 'old'),
    BETTER_AUTH_URL: slot.origins.old,
    BETTER_AUTH_SECRET: AUTH_SECRET,
    CRON_SECRET,
    GITHUB_CLIENT_ID: SOCIAL_CREDENTIALS.github,
    GITHUB_SECRET_KEY: SOCIAL_CREDENTIALS.github,
    NAVER_CLIENT_ID: SOCIAL_CREDENTIALS.naver,
    NAVER_SECRET_KEY: SOCIAL_CREDENTIALS.naver,
})

const prepareIidx = async ({ slot, directories, ownerId }: Preparation) => {
    if (ownerId === null) throw new Error('iidx-rank 의 자료는 hub 를 띄운 뒤에 만든다')
    const cwd = resolve(directories.old, 'apps/iidx-rank')
    const oldPath = getSqlitePath(slot, 'old')
    await run(['bun', '--no-env-file', 'scripts/migrate.ts'], { cwd, environment: createOldIidxEnvironment(slot) })
    await Promise.all([
        run(['bun', '--no-env-file', '--conditions=react-server', resolve(SEED_DIRECTORY, 'iidx-rank.ts'), oldPath], { cwd }),
        storePicture(slot, directories, `${IIDX_BUCKET}/${IIDX_AVATAR_KEY}`),
    ])
    await runSql(createHubIidxData(oldPath, ownerId), slot.databases.hub)
}

const createIidxFixtures = async ({ old }: Directories): Promise<Fixture[]> =>
    Promise.all(
        Object.entries(IIDX_SHEETS).map(async ([name, sheet]) => ({
            match: new RegExp(`docs\\.google\\.com/spreadsheets/.*[?&]gid=${sheet}(?:&|$)`),
            headers: { 'content-type': 'text/html; charset=utf-8' },
            body: await Bun.file(resolve(old, IIDX_FIXTURE_DIRECTORY, `catalog-${name}.html`)).text(),
        })),
    )

const createOldLuckEnvironment = (slot: Slot): Environment => ({
    TURSO_DATABASE_URL: createSqliteUrl(slot, 'old'),
    TURSO_AUTH_TOKEN: 'local-token',
    ALLOWED_ORIGIN: slot.origins.old,
})
const createNewLuckEnvironment = (slot: Slot) => ({
    ...createHubEnvironment(slot),
    ...addPrefix('luck', { ALLOWED_ORIGIN: slot.origins.new }),
})

const prepareLuck = async ({ slot, directories }: Preparation) => {
    const cwd = resolve(directories.old, 'apps/luck')
    const [oldPath, schemaPath] = [getSqlitePath(slot, 'old'), resolve(slot.data, 'schema.sql')]
    const schema = await run(['node_modules/.bin/drizzle-kit', 'export', '--dialect', 'turso', '--schema', './db/schema.ts'], { cwd })
    await Bun.write(schemaPath, schema)
    await run(['bun', '--no-env-file', resolve(SEED_DIRECTORY, 'luck.ts'), oldPath, schemaPath])
    await runSql(createHubLuckData(oldPath), slot.databases.hub)
}

const prepareRbms = async ({ slot, directories, ownerId }: Preparation) => {
    if (ownerId === null) throw new Error('rbms 의 자료는 hub 를 띄운 뒤에 만든다')
    await run([getHubBinary(directories.hubSource), 'rbms-courses'], { environment: { DATABASE_URL: createDatabaseUrl(slot.databases.hub) } })
    await runSql(await createRbmsData(directories.hubSource, ownerId), slot.databases.hub)
}

const createTripServerEnvironment = (slot: Slot): Environment => ({
    R2_ACCOUNT_ID: 'local-account',
    R2_ACCESS_KEY_ID: 'local-r2-id',
    R2_SECRET_ACCESS_KEY: 'local-r2-secret',
    R2_BUCKET: TRIP_BUCKET,
    R2_PUBLIC_BASE_URL: getFileUrl(slot, TRIP_BUCKET),
    APP_ENCRYPTION_KEY: ENCRYPTION_KEY,
})
const createOldTripEnvironment = (slot: Slot): Environment => ({
    ...createTripServerEnvironment(slot),
    DATABASE_URL: createAppDatabaseUrl(slot.databases.old),
    BETTER_AUTH_URL: slot.origins.old,
    BETTER_AUTH_SECRET: AUTH_SECRET,
    NEXT_PUBLIC_APP_URL: slot.origins.old,
    GITHUB_CLIENT_ID: SOCIAL_CREDENTIALS.github,
    GITHUB_CLIENT_SECRET: SOCIAL_CREDENTIALS.github,
    NAVER_CLIENT_ID: SOCIAL_CREDENTIALS.naver,
    NAVER_CLIENT_SECRET: SOCIAL_CREDENTIALS.naver,
    EMAIL_WORKER_URL: `${slot.internalHubUrl}${MAIL_PATH}`,
    EMAIL_WORKER_TOKEN: 'local-mail',
    EMAIL_FROM: 'noreply@example.test',
    AI_PROVIDER_MOCK: '1',
    CRON_SECRET,
})
const createNewTripEnvironment = (slot: Slot) => ({
    ...createHubEnvironment(slot),
    ...addPrefix('trip', { R2_PUBLIC_BASE_URL: getFileUrl(slot, TRIP_BUCKET) }),
})

const createHubTripEnvironment = (slot: Slot) => ({ ...addPrefix('trip', createTripServerEnvironment(slot)), UPSTREAM_ORIGIN: slot.internalHubUrl })

const prepareTrip = async ({ slot, directories, ownerId }: Preparation) => {
    if (ownerId === null) throw new Error('trip 의 자료는 hub 를 띄운 뒤에 만든다')
    const cwd = resolve(directories.old, 'apps/trip')
    const environment = createOldTripEnvironment(slot)
    await createDatabase(slot.databases.old)
    await run(['bun', '--no-env-file', 'scripts/migrate.ts'], { cwd, environment })
    const pictureUrl = `${getFileUrl(slot, TRIP_BUCKET)}/${TRIP_AVATAR_KEY}`
    await Promise.all([
        run(['bun', '--no-env-file', '--conditions=react-server', resolve(SEED_DIRECTORY, 'trip.ts'), pictureUrl], { cwd, environment }),
        storePicture(slot, directories, `${TRIP_BUCKET}/${TRIP_AVATAR_KEY}`),
    ])
    await copyTripToHub({ source: slot.databases.old, target: slot.databases.hub, ownerId })
}

const APP_ONLY = {
    needsServices: false,
    old: { createEnvironment: () => ({}) },
    createNewEnvironment: createHubEnvironment,
    listDatabases: () => [],
} satisfies SiteStack

const createHubStack = (createEnvironment: (slot: Slot) => Environment, hub: NonNullable<SiteStack['hub']> = {}): SiteStack => ({
    hub,
    needsServices: true,
    old: { createEnvironment },
    createNewEnvironment: createHubEnvironment,
    listDatabases: ({ databases }) => [databases.hub],
})

const createIco = (body: Buffer) => {
    const header = Buffer.alloc(ICO_HEADER_BYTES)
    header.writeUInt16LE(1, 2)
    header.writeUInt16LE(1, 4)
    header.writeUInt8(ICO_SIDE, 6)
    header.writeUInt8(ICO_SIDE, 7)
    header.writeUInt16LE(1, 10)
    header.writeUInt16LE(32, 12)
    header.writeUInt32LE(body.length, 14)
    header.writeUInt32LE(ICO_HEADER_BYTES, 18)
    return new Uint8Array(Buffer.concat([header, body]))
}

const createBitmap = async (picture: Buffer) => {
    const header = Buffer.alloc(BITMAP_HEADER_BYTES)
    header.writeUInt32LE(BITMAP_HEADER_BYTES, 0)
    header.writeInt32LE(ICO_SIDE, 4)
    header.writeInt32LE(ICO_SIDE * 2, 8)
    header.writeUInt16LE(1, 12)
    header.writeUInt16LE(32, 14)
    const [red, green, blue, alpha] = await Promise.all(
        ([0, 1, 2, 3] as const).map((channel) => sharp(picture).ensureAlpha().flip().extractChannel(channel).raw().toBuffer()),
    )
    const pixels = Array.from({ length: ICO_SIDE ** 2 }, (_, index) => [blue[index], green[index], red[index], alpha[index]]).flat()
    return Buffer.concat([header, Buffer.from(pixels), Buffer.alloc((ICO_SIDE * ICO_SIDE) / 8)])
}

const createBadgeFixtures = async (): Promise<Fixture[]> => {
    const picture = await sharp(Buffer.from(BADGE_ICON), { density: 200 }).resize(ICO_SIDE, ICO_SIDE).png().toBuffer()
    const icons = {
        'example.com/icon.svg': BADGE_ICON,
        'example.com/http.svg': BADGE_ICON,
        'example.com/no-xmlns.svg': BADGE_ICON.replace(' xmlns="http://www.w3.org/2000/svg"', ''),
        'example.com/no-viewbox.svg': BADGE_ICON.replace('viewBox="0 0 24 24"', 'width="24" height="24"'),
        'example.com/png-inside.ico': createIco(picture),
        'hono.dev/favicon.ico': createIco(await createBitmap(picture)),
    }

    return Object.entries(icons).map(([address, body]) => ({
        match: new RegExp(`/${RegExp.escape(address)}$`),
        headers: { 'content-type': address.endsWith('.svg') ? 'image/svg+xml' : 'image/x-icon' },
        body,
    }))
}

export const SITE_STACKS: Record<SiteId, SiteStack> = {
    'badge': {
        ...createHubStack(() => ({})),
        old: { createEnvironment: () => ({}), launcher: resolve(LAUNCHER_DIRECTORY, 'badge.ts') },
        createFixtures: createBadgeFixtures,
    },
    'blog': createHubStack(({ origins }) => ({ NEXT_PUBLIC_API_URL: origins.hub, SITE_URL: origins.old, IMAGE_DEV_ORIGIN: origins.hub }), {
        hasUpload: true,
    }),
    'calendar': createHubStack(({ origins, internalHubUrl }) => ({ NEXT_PUBLIC_API_URL: origins.hub, API_URL: internalHubUrl })),
    'gumyo': { ...createHubStack(() => ({}), { hasUpload: true, hasConsole: true }), old: null },
    'iidx-rank': {
        ...createHubStack(createOldIidxEnvironment, {
            hubApp: 'iidx',
            createEnvironment: (slot) => addPrefix('iidx-rank', createIidxStorageEnvironment(slot)),
        }),
        createFixtures: createIidxFixtures,
        prepare: prepareIidx,
    },
    'keyboard-studio': APP_ONLY,
    'luck': {
        ...createHubStack(createOldLuckEnvironment),
        old: { createEnvironment: createOldLuckEnvironment, launcher: resolve(LAUNCHER_DIRECTORY, 'luck.ts') },
        createNewEnvironment: createNewLuckEnvironment,
        prepare: prepareLuck,
    },
    'mail': { ...createHubStack(() => ({})), old: null },
    'portfolio': { ...APP_ONLY, old: null },
    'rbms': { ...createHubStack(() => ({}), { hubApp: 'rbms' }), old: null, prepare: prepareRbms },
    'resume': createHubStack(({ origins }) => ({ NEXT_PUBLIC_API_URL: origins.hub })),
    'rirekisyo': { ...createHubStack(() => ({})), old: null },
    'scan-cropper': APP_ONLY,
    'storage': createHubStack(({ origins }) => ({ NEXT_PUBLIC_API_BASE_URL: origins.hub, NEXT_PUBLIC_UPLOAD_SERVER_URL: origins.upload }), {
        hasUpload: true,
        signedFileUrl: SIGNED_FILE_URL,
    }),
    'trender': {
        ...createHubStack(({ databases }) => ({ DATABASE_URL: createAppDatabaseUrl(databases.old) })),
        listDatabases: ({ databases }) => [databases.hub, databases.old],
        prepare: async ({ slot, directories, ownerId }) => {
            if (ownerId === null) throw new Error('trender 의 자료는 hub 를 띄운 뒤에 만든다')
            await createOldTrenderDatabase(slot, resolve(directories.old, 'apps/trender'), ownerId)
        },
    },
    'trip': {
        hub: { hubApp: 'trip', createEnvironment: createHubTripEnvironment },
        needsServices: true,
        hasMail: true,
        old: { createEnvironment: createOldTripEnvironment },
        createNewEnvironment: createNewTripEnvironment,
        listDatabases: ({ databases }) => [databases.hub, databases.old],
        prepare: prepareTrip,
    },
}
