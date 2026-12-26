import { z } from 'zod'

export const FOLDER_LIMIT = {
    FOLDERS_PER_USER: 50,
    ITEMS_PER_FOLDER: 2000,
    ITEMS_PER_USER: 20000,
    ITEMS_PER_REQUEST: 500,
    NAME_MAX: 64,
    DESCRIPTION_MAX: 255,
    TEXT_COPY_MAX: 200,
    NOTE_MAX: 100,
} as const

export const FOLDER_ERROR_CODE = {
    NOT_FOUND: 'IR_FOLDER_NOT_FOUND',
    NAME_TAKEN: 'IR_FOLDER_NAME_TAKEN',
    LIMIT_EXCEEDED: 'IR_FOLDER_LIMIT_EXCEEDED',
    CONFLICT: 'IR_FOLDER_CONFLICT',
} as const

const FOLDER_FORM_ERROR = {
    CONTROL_CHARACTER: 'controlCharacter',
    NAME_TOO_LONG: 'nameTooLong',
    NAME_REQUIRED: 'nameRequired',
    DESCRIPTION_TOO_LONG: 'descriptionTooLong',
    NOTE_TOO_LONG: 'noteTooLong',
} as const

const CONTROL_CHARACTER = /[\x00-\x1f\x7f]/
const MD5_PATTERN = /^[0-9a-f]{32}$/
const SHA256_PATTERN = /^[0-9a-f]{64}$/
const FOLDER_ID_PATTERN = /^uf_[0-9a-f]{30}$/

export const folderSummarySchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    is_public: z.boolean(),
    position: z.number().int(),
    item_count: z.number().int(),
    updated_at: z.number().int(),
})

const folderItemSchema = z.object({
    md5: z.string(),
    sha256: z.string(),
    title: z.string(),
    artist: z.string(),
    note: z.string(),
    download_url: z.string().optional(),
})

export const folderDetailSchema = folderSummarySchema.extend({ items: z.array(folderItemSchema) })

export const folderItemChangeSchema = z.object({
    added: z.number().int(),
    removed: z.number().int(),
    skipped: z.number().int(),
    item_count: z.number().int(),
    updated_at: z.number().int(),
})

const createSingleLineSchema = (maxLength: number, tooLongError: FolderFormError) =>
    z
        .string()
        .transform((value) => value.normalize('NFC').trim())
        .refine((value) => !CONTROL_CHARACTER.test(value), FOLDER_FORM_ERROR.CONTROL_CHARACTER)
        .refine((value) => value.length <= maxLength, tooLongError)

/** The rules of the server for a name and a description. The message of an issue is a `FolderFormError`, which the form puts into words. */
export const folderMetaFormSchema = z.object({
    name: createSingleLineSchema(FOLDER_LIMIT.NAME_MAX, FOLDER_FORM_ERROR.NAME_TOO_LONG).refine(
        (value) => value !== '',
        FOLDER_FORM_ERROR.NAME_REQUIRED,
    ),
    description: createSingleLineSchema(FOLDER_LIMIT.DESCRIPTION_MAX, FOLDER_FORM_ERROR.DESCRIPTION_TOO_LONG),
})

export const folderNoteFormSchema = createSingleLineSchema(FOLDER_LIMIT.NOTE_MAX, FOLDER_FORM_ERROR.NOTE_TOO_LONG)

export type FolderSummary = z.infer<typeof folderSummarySchema>
export type FolderItem = z.infer<typeof folderItemSchema>
export type FolderDetail = z.infer<typeof folderDetailSchema>
export type FolderItemInput = Pick<FolderItem, 'md5'> & Partial<Omit<FolderItem, 'md5'>>
export type FolderMetaInput = z.infer<typeof folderMetaFormSchema>
type FolderFormError = (typeof FOLDER_FORM_ERROR)[keyof typeof FOLDER_FORM_ERROR]

export const isFolderFormError = (value: string): value is FolderFormError => Object.values<string>(FOLDER_FORM_ERROR).includes(value)

export const isFolderId = (value: string) => FOLDER_ID_PATTERN.test(value)

export const isFolderMd5 = (value: string) => MD5_PATTERN.test(value)

const clipText = (value = '', maxLength: number = FOLDER_LIMIT.TEXT_COPY_MAX) => [...value].slice(0, maxLength).join('')

/** Cuts a text that nobody typed to the limit of a description. The server counts Unicode characters, not UTF-16 units. */
export const clipFolderDescription = (value: string) => clipText(value, FOLDER_LIMIT.DESCRIPTION_MAX)

/** Builds the request for a chart that is not in the folder yet. An invalid sha256 is left out, and copied text is cut to the limit of the server. */
export const toNewFolderItem = ({ md5, sha256, title, artist, note = '' }: FolderItemInput): FolderItemInput => ({
    md5,
    ...(sha256 !== undefined && SHA256_PATTERN.test(sha256) ? { sha256 } : {}),
    title: clipText(title),
    artist: clipText(artist),
    note,
})
