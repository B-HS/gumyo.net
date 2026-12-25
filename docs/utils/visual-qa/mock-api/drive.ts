import { createHash } from 'node:crypto'
import { deflateSync } from 'node:zlib'
import { z } from 'zod'
import { DRIVE_API_PATH, DRIVE_ITEMS_LIMIT, DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import type { DriveAsset, DriveFolder, DriveKind, DriveOutcome, DriveSortField } from '@entities/drive/drive.type'
import { createSuccessBody } from '@shared/api/api-envelope'
import { createScopedState, type MockApi, type MockRequest, respond, respondError } from './mock-route'

type Rgb = [number, number, number]
type ImageSeed = { width: number; height: number; from: Rgb; to: Rgb }
type UploadStatus = DriveAsset['uploadStatus']
type AssetSeed = {
    name: string
    size: number
    folderId?: string | null
    isPublic?: boolean
    status?: UploadStatus
    image?: ImageSeed
    noThumbnail?: boolean
    ago: number
}
type AssetRow = Omit<DriveAsset, 'kind' | 'publicUrl' | 'thumbnail' | 'folderPath'> & {
    fileHash: string
    lastViewedAt: string | null
    accessCount: number
    image: ImageSeed | null
    hasThumbnail: boolean
}
type DriveState = { folders: DriveFolder[]; assets: AssetRow[]; usedDelta: number; nextAssetId: number }

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const NOW = Date.now()
const GIB = 1024 ** 3
const QUOTA_TOTAL = 10 * GIB
const QUOTA_USED_RATIO = 0.62
const MAX_FILE_BYTES = 5 * GIB
const BLOCKED_EXTENSIONS = ['exe', 'bat', 'cmd', 'sh']
const USER_ID = 'mock-user'
const FIRST_ASSET_ID = 1001
const FIRST_UPLOAD_ID = 2001
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100
const THUMBNAIL_MAX = 240
const FULL_MAX = 1200
const UPLOAD_HEAD_BYTES = 4096
const SLOW_BYTES_PER_SECOND = 1024 * 1024
const MIN_SLOW_DELAY_MS = 20
const PUBLIC_HOST = 'https://files.example.com'
const ASSET_PATH = /^\/api\/drive\/assets\/(\d+)$/
const DOWNLOAD_URL_PATH = /^\/api\/drive\/assets\/(\d+)\/download-url$/
const DOWNLOAD_PATH = /^\/api\/drive\/assets\/(\d+)\/download$/
const FOLDER_PATH = /^\/api\/drive\/folders\/([^/]+)$/

export const UPLOAD_PATH = '/upload'

const { MOCK_PORT: port } = z.object({ MOCK_PORT: z.coerce.number() }).parse(process.env)
const HUB_ORIGIN = `http://hub.storage.localhost:${port}`

const iso = (ago: number) => new Date(NOW - ago).toISOString()
const now = () => new Date().toISOString()
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

const MIME_BY_EXT: Record<string, string> = {
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'webp': 'image/webp',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'pdf': 'application/pdf',
    'mp4': 'video/mp4',
    'mov': 'video/quicktime',
    'mp3': 'audio/mpeg',
    'm4a': 'audio/mp4',
    'zip': 'application/zip',
    'gz': 'application/gzip',
    '7z': 'application/x-7z-compressed',
    'md': 'text/markdown',
    'txt': 'text/plain',
    'log': 'text/plain',
    'csv': 'text/csv',
    'json': 'application/json',
    'yaml': 'application/yaml',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'key': 'application/vnd.apple.keynote',
    'ttf': 'font/ttf',
}

const mimeOf = (name: string) => MIME_BY_EXT[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream'

const kindOf = (mimeType: string): DriveKind => {
    const kind = (['image', 'video', 'audio'] as const).find((name) => mimeType.startsWith(`${name}/`))
    if (kind !== undefined) return kind
    if (/zip|gzip|7z|x-tar/.test(mimeType)) return 'archive'
    return /^text\/|pdf|openxmlformats|keynote/.test(mimeType) ? 'document' : 'other'
}

const FOLDER_SEEDS: {
    id: string
    parentId: string | null
    name: string
    ago: number
}[] = [
    { id: 'f-proj', parentId: null, name: '프로젝트', ago: 40 * DAY },
    { id: 'f-docs', parentId: null, name: '문서', ago: 38 * DAY },
    { id: 'f-design', parentId: null, name: 'Design Assets', ago: 30 * DAY },
    { id: 'f-photos', parentId: null, name: '写真アルバム', ago: 25 * DAY },
    {
        id: 'f-long',
        parentId: null,
        name: '아주 긴 폴더 이름 — Quarterly Financial Reports, Invoices and Receipts Archive 2024–2026 (scanned originals)',
        ago: 20 * DAY,
    },
    { id: 'f-empty', parentId: null, name: '빈 폴더', ago: 10 * DAY },
    {
        id: 'f-proj-2026',
        parentId: 'f-proj',
        name: '2026 리디자인',
        ago: 35 * DAY,
    },
    {
        id: 'f-proj-archive',
        parentId: 'f-proj',
        name: 'Archive 2025',
        ago: 34 * DAY,
    },
    {
        id: 'f-proj-2026-v3',
        parentId: 'f-proj-2026',
        name: '시안 v3 (최종)',
        ago: 12 * DAY,
    },
    {
        id: 'f-docs-contract',
        parentId: 'f-docs',
        name: '계약서 2026',
        ago: 30 * DAY,
    },
]

const ROOT_ASSET_SEEDS: AssetSeed[] = [
    {
        name: 'hero-banner.png',
        size: 2_412_331,
        isPublic: true,
        image: { width: 1600, height: 900, from: [44, 62, 80], to: [231, 76, 60] },
        ago: 5 * MINUTE,
    },
    {
        name: 'uploading-camera-roll.jpg',
        size: 8_120_441,
        status: 'uploading',
        ago: 9 * MINUTE,
    },
    { name: '2026 사업계획서 최종본.pdf', size: 3_801_220, ago: 30 * MINUTE },
    {
        name: '스크린샷 2026-12-14 오후 3.42.18.png',
        size: 845_002,
        image: {
            width: 1440,
            height: 900,
            from: [236, 240, 241],
            to: [52, 152, 219],
        },
        ago: 1 * HOUR,
    },
    { name: 'demo-recording.mp4', size: 1_932_735_283, ago: 2 * HOUR },
    {
        name: 'broken-upload.mov',
        size: 412_000_000,
        status: 'failed',
        ago: 3 * HOUR,
    },
    {
        name: 'IMG_20261201_093012.jpg',
        size: 4_802_113,
        image: {
            width: 900,
            height: 1350,
            from: [39, 174, 96],
            to: [241, 196, 15],
        },
        ago: 5 * HOUR,
    },
    {
        name: '회의록_12월_둘째주_디자인시스템_도입_논의_및_후속_작업_정리_최종_수정본_v12.pdf',
        size: 512_330,
        ago: 7 * HOUR,
    },
    { name: 'backup-2026-12-01.zip', size: 734_003_200, ago: 10 * HOUR },
    {
        name: 'large-dataset.csv',
        size: 268_435_456,
        status: 'preparing',
        ago: 12 * HOUR,
    },
    {
        name: 'logo-mark.webp',
        size: 38_211,
        isPublic: true,
        image: {
            width: 512,
            height: 512,
            from: [142, 68, 173],
            to: [26, 188, 156],
        },
        ago: 1 * DAY,
    },
    { name: 'README.md', size: 4_210, ago: 1 * DAY + 2 * HOUR },
    { name: 'podcast-ep12.mp3', size: 58_720_256, ago: 1 * DAY + 5 * HOUR },
    { name: 'invoice-2026-11.pdf', size: 182_004, isPublic: true, ago: 2 * DAY },
    {
        name: 'no-thumbnail-scan.png',
        size: 6_291_456,
        noThumbnail: true,
        image: {
            width: 1200,
            height: 1600,
            from: [189, 195, 199],
            to: [127, 140, 141],
        },
        ago: 2 * DAY + 3 * HOUR,
    },
    { name: '온보딩 영상.mov', size: 312_475_648, ago: 3 * DAY },
    { name: 'data-export.json', size: 1_048_576, ago: 3 * DAY + 4 * HOUR },
    {
        name: 'diagram-architecture.png',
        size: 1_204_331,
        image: {
            width: 1920,
            height: 1080,
            from: [52, 73, 94],
            to: [46, 204, 113],
        },
        ago: 4 * DAY,
    },
    { name: '기획안.docx', size: 92_160, ago: 5 * DAY },
    {
        name: 'superlongfilenamewithoutanyspacesorseparators_abcdefghijklmnopqrstuvwxyz_0123456789.txt',
        size: 12_288,
        ago: 6 * DAY,
    },
    { name: 'budget-2027.xlsx', size: 64_512, ago: 7 * DAY },
    { name: 'assets.tar.gz', size: 98_566_144, ago: 8 * DAY },
    {
        name: 'profile-photo.jpg',
        size: 302_118,
        isPublic: true,
        image: { width: 800, height: 800, from: [211, 84, 0], to: [243, 156, 18] },
        ago: 9 * DAY,
    },
    { name: 'voice-memo.m4a', size: 3_145_728, ago: 10 * DAY },
    { name: 'notes.txt', size: 2_048, ago: 11 * DAY },
    { name: 'source-code.7z', size: 15_728_640, ago: 12 * DAY },
    { name: 'presentation.key', size: 41_943_040, ago: 13 * DAY },
    { name: 'config.yaml', size: 1_536, ago: 14 * DAY },
    { name: 'font-sample.ttf', size: 251_904, ago: 15 * DAY },
    { name: 'empty.log', size: 0, ago: 16 * DAY },
]

const NESTED_ASSET_SEEDS: AssetSeed[] = [
    { name: '프로젝트 개요.md', size: 6_144, folderId: 'f-proj', ago: 39 * DAY },
    {
        name: 'brief.pdf',
        size: 1_258_291,
        folderId: 'f-proj-2026',
        ago: 34 * DAY,
    },
    {
        name: 'moodboard.jpg',
        size: 3_670_016,
        folderId: 'f-proj-2026',
        image: { width: 1600, height: 1000, from: [192, 57, 43], to: [44, 62, 80] },
        ago: 33 * DAY,
    },
    {
        name: '타임라인.xlsx',
        size: 48_128,
        folderId: 'f-proj-2026',
        ago: 32 * DAY,
    },
    {
        name: 'kickoff-meeting.mp4',
        size: 734_003_200,
        folderId: 'f-proj-2026',
        ago: 31 * DAY,
    },
    {
        name: 'mockup-home-v3.png',
        size: 2_202_009,
        folderId: 'f-proj-2026-v3',
        image: {
            width: 1440,
            height: 1024,
            from: [26, 188, 156],
            to: [41, 128, 185],
        },
        ago: 11 * DAY,
    },
    {
        name: 'mockup-storage-v3.png',
        size: 2_516_582,
        folderId: 'f-proj-2026-v3',
        image: {
            width: 1440,
            height: 1024,
            from: [155, 89, 182],
            to: [52, 73, 94],
        },
        ago: 11 * DAY + HOUR,
    },
    {
        name: 'old-spec.docx',
        size: 204_800,
        folderId: 'f-proj-archive',
        ago: 300 * DAY,
    },
    { name: '이력서_2026.pdf', size: 402_653, folderId: 'f-docs', ago: 37 * DAY },
    {
        name: '세금계산서-2026-11.pdf',
        size: 98_304,
        folderId: 'f-docs',
        ago: 36 * DAY,
    },
    {
        name: '임대차계약서.pdf',
        size: 1_887_436,
        folderId: 'f-docs-contract',
        ago: 29 * DAY,
    },
    {
        name: 'NDA_signed.pdf',
        size: 655_360,
        folderId: 'f-docs-contract',
        isPublic: true,
        ago: 28 * DAY,
    },
    { name: 'icons.svg', size: 18_432, folderId: 'f-design', ago: 29 * DAY },
    {
        name: 'brand-guide.pdf',
        size: 9_437_184,
        folderId: 'f-design',
        ago: 28 * DAY,
    },
    {
        name: 'palette.png',
        size: 61_440,
        folderId: 'f-design',
        image: {
            width: 1200,
            height: 400,
            from: [231, 76, 60],
            to: [52, 152, 219],
        },
        ago: 27 * DAY,
    },
    {
        name: '東京タワー.jpg',
        size: 5_242_880,
        folderId: 'f-photos',
        image: {
            width: 1080,
            height: 1440,
            from: [230, 126, 34],
            to: [44, 62, 80],
        },
        ago: 24 * DAY,
    },
    {
        name: '京都の紅葉.png',
        size: 7_340_032,
        folderId: 'f-photos',
        image: {
            width: 1600,
            height: 1067,
            from: [192, 57, 43],
            to: [243, 156, 18],
        },
        ago: 23 * DAY,
    },
    {
        name: 'family-trip-2026.jpg',
        size: 4_194_304,
        folderId: 'f-photos',
        isPublic: true,
        image: {
            width: 1600,
            height: 1200,
            from: [41, 128, 185],
            to: [236, 240, 241],
        },
        ago: 22 * DAY,
    },
    {
        name: 'Q3-2026-report-scanned.pdf',
        size: 15_204_352,
        folderId: 'f-long',
        ago: 19 * DAY,
    },
]

const createState = (): DriveState => ({
    folders: FOLDER_SEEDS.map(({ id, parentId, name, ago }) => ({
        id,
        userId: USER_ID,
        parentId,
        name,
        createdAt: iso(ago),
        updatedAt: iso(ago - HOUR),
    })),
    assets: [...ROOT_ASSET_SEEDS, ...NESTED_ASSET_SEEDS].map((seed, index) => ({
        id: FIRST_ASSET_ID + index,
        originalName: seed.name,
        mimeType: mimeOf(seed.name),
        sizeBytes: seed.size,
        folderId: seed.folderId ?? null,
        isPublic: seed.isPublic ?? false,
        storageTiers: 'r2',
        uploadStatus: seed.status ?? 'ready',
        createdAt: iso(seed.ago),
        updatedAt: iso(Math.max(seed.ago - 10 * MINUTE, 0)),
        lastViewedAt: null,
        accessCount: 0,
        fileHash: sha256(seed.name),
        image: seed.image ?? null,
        hasThumbnail: seed.image !== undefined && !seed.noThumbnail && (seed.status ?? 'ready') === 'ready',
    })),
    usedDelta: 0,
    nextAssetId: FIRST_UPLOAD_ID,
})

const states = createScopedState(createState)
const uploadTickets = new Map<string, { scope: string; assetId: number }>()

const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
})
const crc32 = (buffer: Buffer) => {
    let c = 0xffffffff
    for (const byte of buffer) c = (crcTable[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
}
const pngChunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const typed = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(typed))
    return Buffer.concat([length, typed, crc])
}
const makePng = (width: number, height: number, from: Rgb, to: Rgb) => {
    const stride = width * 3 + 1
    const raw = Buffer.alloc(stride * height)
    const stripeWidth = Math.max(8, Math.round(width / 16))
    for (let y = 0; y < height; y += 1) {
        raw[y * stride] = 0
        for (let x = 0; x < width; x += 1) {
            const t = (x + y) / (width + height)
            const stripe = Math.floor(x / stripeWidth) % 2 === 0 ? 1 : 0.88
            const offset = y * stride + 1 + x * 3
            for (let channel = 0; channel < 3; channel += 1)
                raw[offset + channel] = Math.round((from[channel] + (to[channel] - from[channel]) * t) * stripe)
        }
    }
    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header[8] = 8
    header[9] = 2
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        pngChunk('IHDR', header),
        pngChunk('IDAT', deflateSync(raw)),
        pngChunk('IEND', Buffer.alloc(0)),
    ])
}
const fitWithin = (width: number, height: number, max: number) => {
    const scale = Math.min(1, max / Math.max(width, height))
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    }
}

const pngCache = new Map<string, Buffer>()
const GRAY_IMAGE: ImageSeed = { width: 800, height: 600, from: [120, 120, 120], to: [200, 200, 200] }

const drawImage = (asset: AssetRow, maxSize: number) => {
    const image = asset.image ?? GRAY_IMAGE
    const { width, height } = fitWithin(image.width, image.height, maxSize)
    const key = [width, height, image.from, image.to].join(':')
    const drawn = pngCache.get(key) ?? makePng(width, height, image.from, image.to)
    pngCache.set(key, drawn)
    return drawn
}

const toDataUri = (image: Buffer) => `data:image/png;base64,${image.toString('base64')}`

const readAsset = (asset: AssetRow): DriveAsset => {
    const { id, originalName, mimeType, sizeBytes, folderId, isPublic, storageTiers, uploadStatus, createdAt, updatedAt } = asset
    return {
        id,
        originalName,
        mimeType,
        kind: kindOf(mimeType),
        sizeBytes,
        folderId,
        isPublic,
        publicUrl: isPublic ? `${PUBLIC_HOST}/${id}/${encodeURIComponent(originalName)}` : null,
        storageTiers,
        uploadStatus,
        thumbnail: asset.hasThumbnail ? toDataUri(drawImage(asset, THUMBNAIL_MAX)) : null,
        createdAt,
        updatedAt,
    }
}

const toDetail = (asset: AssetRow) => ({
    ...readAsset(asset),
    fileHash: asset.fileHash,
    accessCount: asset.accessCount,
    lastViewedAt: asset.lastViewedAt,
    url:
        kindOf(asset.mimeType) === 'image' && asset.uploadStatus === 'ready'
            ? toDataUri(drawImage(asset, FULL_MAX))
            : `/api/drive/assets/${asset.id}/download`,
})

const listDescendantIds = (folders: readonly DriveFolder[], folderId: string): string[] => [
    folderId,
    ...folders.filter(({ parentId }) => parentId === folderId).flatMap(({ id }) => listDescendantIds(folders, id)),
]

const readFolderPath = (folders: readonly DriveFolder[], folderId: string | null): { id: string; name: string }[] => {
    const folder = folders.find(({ id }) => id === folderId)
    return folder === undefined ? [] : [...readFolderPath(folders, folder.parentId), { id: folder.id, name: folder.name }]
}

const hasSiblingNamed = (state: DriveState, { id, parentId, name }: Pick<DriveFolder, 'parentId' | 'name'> & { id?: string }) =>
    state.folders.some((folder) => folder.id !== id && folder.parentId === parentId && folder.name === name)

const removeFolder = (state: DriveState, folderId: string) => {
    const removedIds = new Set(listDescendantIds(state.folders, folderId))
    const isRemoved = ({ folderId: parentId }: AssetRow) => parentId !== null && removedIds.has(parentId)
    state.usedDelta -= state.assets.filter(isRemoved).reduce((sum, { sizeBytes }) => sum + sizeBytes, 0)
    state.assets = state.assets.filter((asset) => !isRemoved(asset))
    state.folders = state.folders.filter(({ id }) => !removedIds.has(id))
}

const removeAsset = (state: DriveState, asset: AssetRow) => {
    state.usedDelta -= asset.sizeBytes
    state.assets = state.assets.filter((item) => item !== asset)
}

const readQuota = (state: DriveState, percent: number | null) => {
    const used =
        percent === null ? Math.max(0, Math.round(QUOTA_TOTAL * QUOTA_USED_RATIO) + state.usedDelta) : Math.round((QUOTA_TOTAL * percent) / 100)
    return {
        used,
        total: QUOTA_TOTAL,
        remaining: Math.max(0, QUOTA_TOTAL - used),
        limits: { maxFileBytes: MAX_FILE_BYTES, blockedExtensions: BLOCKED_EXTENSIONS },
    }
}

const folderInputSchema = z.object({ name: z.string().trim().min(1), parentId: z.string().nullable().default(null) })
const folderChangesSchema = z.object({ name: z.string().trim().min(1).optional(), parentId: z.string().nullable().optional() })
const assetChangesSchema = z.object({
    originalName: z.string().trim().min(1).optional(),
    isPublic: z.boolean().optional(),
    folderId: z.string().nullable().optional(),
})
const uploadInputSchema = z.object({
    originalName: z.string().min(1),
    mimeType: z.string(),
    sizeBytes: z.number(),
    folderId: z.string().nullable(),
    fileHash: z.string(),
})
const listQuerySchema = z.object({
    folderId: z.string().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
    sort: z.enum(['created', 'updated', 'name', 'size']).default('created'),
    order: z.enum(['asc', 'desc']).default('desc'),
    kind: z.string().optional(),
    thumbnail: z.string().optional(),
})
const selectionSchema = z.object({ assetIds: z.array(z.number()).default([]), folderIds: z.array(z.string()).default([]) })
const moveSchema = selectionSchema.extend({ targetFolderId: z.string().nullable() })
const visibilitySchema = z.object({ assetIds: z.array(z.number()), isPublic: z.boolean() })

const COMPARE: Record<DriveSortField, (left: AssetRow, right: AssetRow) => number> = {
    created: (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt),
    updated: (left, right) => Date.parse(left.updatedAt) - Date.parse(right.updatedAt),
    name: (left, right) => left.originalName.localeCompare(right.originalName, 'ko'),
    size: (left, right) => left.sizeBytes - right.sizeBytes,
}

const respondInvalid = () => respondError(400, 'VALIDATION_ERROR')

const listFolders = ({ query, switches }: MockRequest, { folders, assets }: DriveState) => {
    if (switches.empty.includes('folders')) return respond([])
    if (query.get('scope') !== 'all') return respond(folders.filter(({ parentId }) => parentId === (query.get('parentId') || null)))

    return respond(
        folders
            .toSorted((left, right) => left.name.localeCompare(right.name, 'ko'))
            .map((folder) => {
                const files = assets.filter(({ folderId }) => folderId === folder.id)
                return { ...folder, assetCount: files.length, sizeBytes: files.reduce((sum, { sizeBytes }) => sum + sizeBytes, 0) }
            }),
    )
}

const createFolder = ({ body }: MockRequest, state: DriveState) => {
    const { data: input } = folderInputSchema.safeParse(body)
    if (input === undefined) return respondInvalid()
    if (input.parentId !== null && !state.folders.some(({ id }) => id === input.parentId)) return respondError(404, 'DRIVE_FOLDER_NOT_FOUND')
    if (hasSiblingNamed(state, input)) return respondError(409, 'DRIVE_FOLDER_NAME_DUPLICATE')

    const folder = { ...input, id: `f-${crypto.randomUUID().slice(0, 8)}`, userId: USER_ID, createdAt: now(), updatedAt: now() }
    state.folders.push(folder)
    return respond(folder)
}

const answerFolder = ({ method, body }: MockRequest, state: DriveState, folderId: string) => {
    const folder = state.folders.find(({ id }) => id === folderId)
    if (folder === undefined) return respondError(404, 'DRIVE_FOLDER_NOT_FOUND')
    if (method === 'GET') return respond({ ...folder, breadcrumb: readFolderPath(state.folders, folderId) })
    if (method === 'DELETE') {
        removeFolder(state, folderId)
        return respond({ id: folderId })
    }

    const { data: changes } = folderChangesSchema.safeParse(body)
    if (changes === undefined) return respondInvalid()
    const next = { ...folder, ...changes }
    if (next.parentId !== null && listDescendantIds(state.folders, folderId).includes(next.parentId))
        return respondError(400, 'DRIVE_FOLDER_CIRCULAR_REF')
    if (hasSiblingNamed(state, next)) return respondError(409, 'DRIVE_FOLDER_NAME_DUPLICATE')
    return respond(Object.assign(folder, next, { updatedAt: now() }))
}

const listAssets = ({ query, switches }: MockRequest, state: DriveState) => {
    const { data: input } = listQuerySchema.safeParse(Object.fromEntries(query))
    if (input === undefined) return respondInvalid()

    const { page, limit, sort, order, kind, folderId, thumbnail } = input
    const isInFolder = (asset: AssetRow) => folderId === undefined || asset.folderId === (folderId === DRIVE_ROOT_FOLDER_ID ? null : folderId)
    const rows = switches.empty.includes('assets')
        ? []
        : state.assets.filter((asset) => isInFolder(asset) && (kind === undefined || kindOf(asset.mimeType) === kind))
    const sorted = rows.toSorted((left, right) => COMPARE[sort](left, right) * (order === 'asc' ? 1 : -1))
    const data = sorted
        .slice((page - 1) * limit, page * limit)
        .map((asset) => (thumbnail === 'false' ? { ...readAsset(asset), thumbnail: null } : readAsset(asset)))
    return Response.json({ ...createSuccessBody(data), pagination: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) } })
}

const prepareUpload = ({ body, switches }: MockRequest, state: DriveState) => {
    const { data: input } = uploadInputSchema.safeParse(body)
    if (input === undefined) return respondInvalid()
    if (/dup/i.test(input.originalName)) return respondError(409, 'DRIVE_DUPLICATE_FILE')
    if (input.sizeBytes > readQuota(state, switches.quotaPercent).remaining) return respondError(413, 'DRIVE_QUOTA_EXCEEDED')

    const asset: AssetRow = {
        ...input,
        id: state.nextAssetId,
        isPublic: false,
        storageTiers: 'r2',
        uploadStatus: 'uploading',
        createdAt: now(),
        updatedAt: now(),
        lastViewedAt: null,
        accessCount: 0,
        fileHash: input.fileHash || sha256(input.originalName),
        image: null,
        hasThumbnail: false,
    }
    state.nextAssetId += 1
    state.assets.push(asset)
    const uploadToken = `mock-ticket-${crypto.randomUUID()}`
    uploadTickets.set(uploadToken, { scope: switches.scope, assetId: asset.id })
    return respond({ assetId: asset.id, s3Key: `users/${USER_ID}/${asset.id}`, uploadToken })
}

const answerAsset = ({ method, body, query }: MockRequest, state: DriveState, asset: AssetRow) => {
    if (method === 'DELETE') {
        removeAsset(state, asset)
        return respond({ id: asset.id })
    }
    if (method === 'GET') {
        if (query.get('track') !== 'false') Object.assign(asset, { lastViewedAt: now(), accessCount: asset.accessCount + 1 })
        return respond(toDetail(asset))
    }

    const { data: changes } = assetChangesSchema.safeParse(body)
    if (changes === undefined) return respondInvalid()
    return respond(readAsset(Object.assign(asset, changes, { updatedAt: now() })))
}

const answerDownload = (asset: AssetRow) => {
    const isImage = kindOf(asset.mimeType) === 'image'
    const content = isImage ? new Uint8Array(drawImage(asset, FULL_MAX)) : `mock content of ${asset.originalName}\n`
    return new Response(content, {
        headers: {
            'Content-Type': isImage ? 'image/png' : 'application/octet-stream',
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(asset.originalName)}`,
            'Cache-Control': 'no-store',
        },
    })
}

/** Handles the items one by one, as the hub does. A name with `locked` fails, so a partly failed request can be shown. */
const runForItems = (
    { assetIds, folderIds }: z.output<typeof selectionSchema>,
    state: DriveState,
    run: { asset: (asset: AssetRow) => string | null; folder: (folder: DriveFolder) => string | null },
) => {
    if (assetIds.length + folderIds.length > DRIVE_ITEMS_LIMIT) return respondInvalid()

    const folderResults = folderIds.map((id) => {
        const folder = state.folders.find((item) => item.id === id)
        if (folder === undefined) return { kind: 'folder' as const, id, code: 'DRIVE_FOLDER_NOT_FOUND' }
        return { kind: 'folder' as const, id, code: /locked/i.test(folder.name) ? 'INTERNAL_ERROR' : run.folder(folder) }
    })
    const assetResults = assetIds.map((id) => {
        const asset = state.assets.find((item) => item.id === id)
        if (asset === undefined) return { kind: 'asset' as const, id, code: 'DRIVE_ASSET_NOT_FOUND' }
        return { kind: 'asset' as const, id, code: /locked/i.test(asset.originalName) ? 'INTERNAL_ERROR' : run.asset(asset) }
    })
    const results = [...folderResults, ...assetResults]
    const outcome: DriveOutcome = {
        done: results.flatMap(({ code, ...item }) => (code === null ? [item] : [])),
        failed: results.flatMap(({ code, ...item }) => (code === null ? [] : [{ ...item, code }])),
    }
    return respond(outcome)
}

const deleteItems = ({ body }: MockRequest, state: DriveState) => {
    const { data: selection } = selectionSchema.safeParse(body)
    if (selection === undefined) return respondInvalid()
    return runForItems(selection, state, {
        asset: (asset) => {
            removeAsset(state, asset)
            return null
        },
        folder: ({ id }) => {
            removeFolder(state, id)
            return null
        },
    })
}

const moveItems = ({ body }: MockRequest, state: DriveState) => {
    const { data: input } = moveSchema.safeParse(body)
    if (input === undefined) return respondInvalid()

    const { targetFolderId } = input
    return runForItems(input, state, {
        asset: (asset) => {
            asset.folderId = targetFolderId
            return null
        },
        folder: (folder) => {
            if (targetFolderId !== null && listDescendantIds(state.folders, folder.id).includes(targetFolderId)) return 'DRIVE_FOLDER_CIRCULAR_REF'
            if (hasSiblingNamed(state, { ...folder, parentId: targetFolderId })) return 'DRIVE_FOLDER_NAME_DUPLICATE'
            folder.parentId = targetFolderId
            return null
        },
    })
}

const setVisibility = ({ body }: MockRequest, state: DriveState) => {
    const { data: input } = visibilitySchema.safeParse(body)
    if (input === undefined) return respondInvalid()
    return runForItems({ assetIds: input.assetIds, folderIds: [] }, state, {
        asset: (asset) => {
            asset.isPublic = input.isPublic
            return null
        },
        folder: () => null,
    })
}

const answerDrive = (request: MockRequest, state: DriveState) => {
    const { method, path, switches } = request
    if (path === DRIVE_API_PATH.QUOTA) return respond(readQuota(state, switches.quotaPercent))
    if (path === DRIVE_API_PATH.FOLDERS) return method === 'POST' ? createFolder(request, state) : listFolders(request, state)
    if (path === DRIVE_API_PATH.ASSETS) return listAssets(request, state)
    if (path === DRIVE_API_PATH.ASSET_PREPARE) return prepareUpload(request, state)
    if (path === DRIVE_API_PATH.ITEMS_DELETE) return deleteItems(request, state)
    if (path === DRIVE_API_PATH.ITEMS_MOVE) return moveItems(request, state)
    if (path === DRIVE_API_PATH.ITEMS_VISIBILITY) return setVisibility(request, state)

    const folderId = FOLDER_PATH.exec(path)?.[1]
    if (folderId !== undefined) return answerFolder(request, state, decodeURIComponent(folderId))

    const assetId = [ASSET_PATH, DOWNLOAD_URL_PATH, DOWNLOAD_PATH].map((pattern) => pattern.exec(path)?.[1]).find((id) => id !== undefined)
    const asset = state.assets.find(({ id }) => id === Number(assetId))
    if (asset === undefined) return respondError(404, 'DRIVE_ASSET_NOT_FOUND')
    if (DOWNLOAD_PATH.test(path)) return answerDownload(asset)
    if (DOWNLOAD_URL_PATH.test(path))
        return respond({ url: `${HUB_ORIGIN}/api/drive/assets/${asset.id}/download`, name: asset.originalName, expiresAt: null })
    return answerAsset(request, state, asset)
}

/** Reads the sent file. One whose name has `slow` is read at 1 MiB a second, so its progress can be seen. */
const readUpload = async (request: Request) => {
    const chunks: Uint8Array[] = []
    let isSlow: boolean | null = null
    let size = 0
    const reader = request.body?.getReader()
    while (reader !== undefined) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        size += value.length
        const head = isSlow === null ? new TextDecoder().decode(Buffer.concat(chunks).subarray(0, UPLOAD_HEAD_BYTES)) : ''
        if (isSlow === null && (/filename="/i.test(head) || size >= UPLOAD_HEAD_BYTES)) isSlow = /filename="[^"]*slow/i.test(head)
        if (isSlow) await Bun.sleep(Math.max(MIN_SLOW_DELAY_MS, (value.length / SLOW_BYTES_PER_SECOND) * 1000))
    }
    return new Response(Buffer.concat(chunks), { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } }).formData()
}

const refuseUpload = (status: number, error: string) => Response.json({ success: false, error }, { status })

/**
 * Stands in for the upload server. The request has no cookies, so the ticket tells whose drive it is. A file whose name has `fail` is refused.
 */
export const answerUpload = async (request: Request) => {
    const token = (await readUpload(request)).get('uploadToken')
    const ticket = typeof token === 'string' ? uploadTickets.get(token) : undefined
    if (ticket === undefined) return { scope: null, response: refuseUpload(400, 'invalid upload token') }

    const { scope, assetId } = ticket
    const state = states.get(scope)
    const asset = state.assets.find(({ id }) => id === assetId)
    if (asset === undefined) return { scope, response: refuseUpload(404, 'asset not found') }
    if (/fail/i.test(asset.originalName)) {
        asset.uploadStatus = 'failed'
        return { scope, response: refuseUpload(500, 'mock upload failure') }
    }

    const isImage = kindOf(asset.mimeType) === 'image'
    Object.assign(asset, { uploadStatus: 'ready', updatedAt: now(), image: isImage ? GRAY_IMAGE : null, hasThumbnail: isImage })
    state.usedDelta += asset.sizeBytes
    return { scope, response: Response.json({ success: true }) }
}

export const driveApi: MockApi = {
    routeNames: [
        [/^\/api\/drive\/quota$/, 'quota'],
        [/^\/api\/drive\/folders$/, 'folders'],
        [/^\/api\/drive\/folders\//, 'folder'],
        [/^\/api\/drive\/assets$/, 'assets'],
        [/^\/api\/drive\/assets\/prepare$/, 'prepare'],
        [DOWNLOAD_URL_PATH, 'download-url'],
        [DOWNLOAD_PATH, 'download'],
        [ASSET_PATH, 'asset'],
        [/^\/api\/drive\/items\/delete$/, 'items-delete'],
        [/^\/api\/drive\/items\/move$/, 'items-move'],
        [/^\/api\/drive\/items\/visibility$/, 'items-visibility'],
    ],
    answer: (request) => (request.path.startsWith('/api/drive/') ? answerDrive(request, states.get(request.switches.scope)) : null),
    reset: states.reset,
}
