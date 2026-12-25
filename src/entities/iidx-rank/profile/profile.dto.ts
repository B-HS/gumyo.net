import { z } from 'zod'
import { ChartSchema } from '@entities/iidx-rank/catalog/catalog.dto'
import { RecordSchema } from '@entities/iidx-rank/checker/checker.dto'
import { ImportPlayerSchema, ImportStatusSchema, NotesRadarSchema } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { FileKeySchema } from '@entities/iidx-rank/file/file.dto'
import { HandleSchema, UserSummarySchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { countSchema, paginationSchema } from '@shared/api/api-envelope'

export const PROFILE_NAME_MIN_LENGTH = 1
export const PROFILE_NAME_MAX_LENGTH = 40
export const PROFILE_BIO_MAX_LENGTH = 300
export const USER_LIST_PAGE_SIZE = 20
export const HANDLE_TAKEN_ERROR_CODE = 'HANDLE_TAKEN'

export const ProfileNameSchema = z.string().trim().min(PROFILE_NAME_MIN_LENGTH).max(PROFILE_NAME_MAX_LENGTH)
export const ProfileBioSchema = z.string().trim().max(PROFILE_BIO_MAX_LENGTH)

export const MyProfileSchema = z.object({
    userId: z.uuid(),
    handle: HandleSchema,
    name: z.string(),
    bio: z.string(),
    avatarKey: FileKeySchema.nullable(),
    avatarUrl: UserSummarySchema.shape.avatarUrl,
    isPublic: z.boolean(),
})
export type MyProfile = z.infer<typeof MyProfileSchema>

export const ProfileUpdateInputSchema = z.strictObject({
    name: ProfileNameSchema,
    handle: HandleSchema,
    bio: ProfileBioSchema,
    isPublic: z.boolean(),
    avatarKey: FileKeySchema.nullable(),
})
export type ProfileUpdateInput = z.infer<typeof ProfileUpdateInputSchema>

export const ProfileEamusementSchema = z.object({
    djName: ImportPlayerSchema.shape.djName,
    danRank: ImportPlayerSchema.shape.danRank,
    notesRadar: NotesRadarSchema.nullable(),
    syncedAt: ImportStatusSchema.shape.importedAt,
})
export type ProfileEamusement = z.infer<typeof ProfileEamusementSchema>

export const ProfileSchema = UserSummarySchema.extend({
    bio: z.string(),
    followerCount: countSchema,
    followingCount: countSchema,
    playedCount: countSchema,
    isOwner: z.boolean(),
    isFollowing: z.boolean(),
    eamusement: ProfileEamusementSchema.nullable(),
})
export type Profile = z.infer<typeof ProfileSchema>

export const ProfileRecordSchema = z.object({
    chartId: ChartSchema.shape.id,
    title: ChartSchema.shape.title,
    difficulty: ChartSchema.shape.difficulty,
    version: ChartSchema.shape.version,
    lamp: RecordSchema.shape.lamp,
    scoreGrade: RecordSchema.shape.scoreGrade.removeDefault(),
    updatedAt: RecordSchema.shape.updatedAt,
})
export type ProfileRecord = z.infer<typeof ProfileRecordSchema>

export const ProfileRecordsSchema = z.object({ records: z.array(ProfileRecordSchema) })
export type ProfileRecords = z.infer<typeof ProfileRecordsSchema>

export const ListedUserSchema = UserSummarySchema.omit({ isPublic: true }).extend({ updatedAt: z.iso.datetime() })
export type ListedUser = z.infer<typeof ListedUserSchema>

export const UserListSchema = z.object({ users: z.array(ListedUserSchema).max(USER_LIST_PAGE_SIZE), pagination: paginationSchema })
export type UserList = z.infer<typeof UserListSchema>
