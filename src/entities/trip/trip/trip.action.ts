'use server'

import { getLocale } from 'next-intl/server'
import { z } from 'zod'
import { requireUser } from '@entities/trip/auth/session.server'
import { expireShare, expireTrip } from '@entities/trip/trip/expire-trip.server'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { saveBookings, saveFlights, saveInfoSections, saveLodgings, saveSidebar, saveTripBasics } from '@entities/trip/trip/trip-content.repository'
import { deleteDay, reorderDays, saveDay } from '@entities/trip/trip/trip-day.repository'
import { saveScheduleKinds } from '@entities/trip/trip/trip-kind.repository'
import { findTripIsPublic, setTripLike } from '@entities/trip/trip/trip-like.repository'
import { inviteMember, removeInvite, removeMember, updateMemberRole } from '@entities/trip/trip/trip-member.repository'
import { findTripShareSlug, updateShareSettings } from '@entities/trip/trip/trip-share.repository'
import { createTripFromTemplate, exportTripTemplate, replaceTripFromTemplate } from '@entities/trip/trip/trip-template.repository'
import { assertTripAccess } from '@entities/trip/trip/trip.access'
import { createTrip, deleteTrip } from '@entities/trip/trip/trip.repository'
import {
    type BookingListInput,
    bookingListSchema,
    dayIdListSchema,
    type DayInput,
    dayInputSchema,
    type FlightListInput,
    flightListSchema,
    type InfoSectionListInput,
    infoSectionListSchema,
    likeFlagSchema,
    type LodgingListInput,
    lodgingListSchema,
    type MemberInviteInput,
    memberInviteSchema,
    type MemberRoleInput,
    memberRoleSchema,
    type ScheduleKindsSaveInput,
    scheduleKindsSaveSchema,
    type ShareSettingsInput,
    shareSettingsSchema,
    type SidebarInput,
    sidebarSchema,
    type TripBasicsFormInput,
    tripBasicsFormSchema,
    type TripCreateInput,
    tripCreateSchema,
    tripIdSchema,
} from '@entities/trip/trip/trip.validate'
import { runAction } from '@shared/api/run-action'
import { type TripTemplateInput, tripTemplateSchema } from '@shared/trip/lib/trip-template'

const USER_ID_MAX_LENGTH = 36

const userIdSchema = z.string().min(1).max(USER_ID_MAX_LENGTH)

export const createTripAction = async (input: TripCreateInput) => {
    const user = await requireUser()
    return runAction(async () => {
        const { destinations, ...basics } = tripCreateSchema.parse(input)
        return createTrip(user.id, basics, destinations, await getLocale())
    })
}

export const createTripFromTemplateAction = async (template: TripTemplateInput) => {
    const user = await requireUser()
    return runAction(async () => createTripFromTemplate(user.id, tripTemplateSchema.parse(template)))
}

export const importTripAction = async (tripId: string, input: TripTemplateInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const replaced = await replaceTripFromTemplate(id, tripTemplateSchema.parse(input))
        await expireTrip(id)
        return replaced
    })

export const exportTripAction = async (tripId: string) => runTripAction(tripId, 'view', exportTripTemplate)

export const deleteTripAction = async (tripId: string) =>
    runTripAction(tripId, 'own', async (id) => {
        const slug = await findTripShareSlug(id)
        await deleteTrip(id)
        expireShare(slug)
        return { id }
    })

export const saveTripBasicsAction = async (tripId: string, input: TripBasicsFormInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const { destinations, ...basics } = tripBasicsFormSchema.parse(input)
        const saved = await saveTripBasics(id, basics, destinations)
        await expireTrip(id)
        return saved
    })

export const saveFlightsAction = async (tripId: string, list: FlightListInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveFlights(id, flightListSchema.parse(list))
        await expireTrip(id)
        return saved
    })

export const saveLodgingsAction = async (tripId: string, list: LodgingListInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveLodgings(id, lodgingListSchema.parse(list))
        await expireTrip(id)
        return saved
    })

export const saveSidebarAction = async (tripId: string, input: SidebarInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveSidebar(id, sidebarSchema.parse(input))
        await expireTrip(id)
        return saved
    })

export const saveBookingsAction = async (tripId: string, list: BookingListInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveBookings(id, bookingListSchema.parse(list))
        await expireTrip(id)
        return saved
    })

export const saveInfoSectionsAction = async (tripId: string, list: InfoSectionListInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveInfoSections(id, infoSectionListSchema.parse(list))
        await expireTrip(id)
        return saved
    })

export const saveScheduleKindsAction = async (tripId: string, input: ScheduleKindsSaveInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const { kinds, replacements } = scheduleKindsSaveSchema.parse(input)
        const saved = await saveScheduleKinds(id, kinds, replacements)
        await expireTrip(id)
        return saved
    })

export const saveDayAction = async (tripId: string, day: DayInput) =>
    runTripAction(tripId, 'edit', async (id) => {
        const saved = await saveDay(id, dayInputSchema.parse(day))
        await expireTrip(id)
        return saved
    })

export const deleteDayAction = async (tripId: string, dayId: string) =>
    runTripAction(tripId, 'edit', async (id) => {
        const targetDayId = tripIdSchema.parse(dayId)
        await deleteDay(id, targetDayId)
        await expireTrip(id)
        return { id: targetDayId }
    })

export const reorderDaysAction = async (tripId: string, dayIds: string[]) =>
    runTripAction(tripId, 'edit', async (id) => {
        await reorderDays(id, dayIdListSchema.parse(dayIds))
        await expireTrip(id)
        return { id }
    })

export const updateShareSettingsAction = async (tripId: string, input: ShareSettingsInput) =>
    runTripAction(tripId, 'own', async (id) => {
        const values = shareSettingsSchema.parse(input)
        const previousSlug = await findTripShareSlug(id)
        const settings = await updateShareSettings(id, values)
        expireShare(settings.slug)
        if (previousSlug !== settings.slug) expireShare(previousSlug)
        return settings
    })

export const toggleTripLikeAction = async (tripId: string, liked: boolean) => {
    const user = await requireUser()
    return runAction(async () => {
        const id = tripIdSchema.parse(tripId)
        const flag = likeFlagSchema.parse(liked)
        if ((await findTripIsPublic(id)) !== true) await assertTripAccess(id, user.id, 'view')
        const state = await setTripLike(id, user.id, flag)
        await expireTrip(id)
        return state
    })
}

export const inviteMemberAction = async (tripId: string, input: MemberInviteInput) =>
    runTripAction(tripId, 'own', async (id, userId) => {
        const { email, role } = memberInviteSchema.parse(input)
        return inviteMember(id, email, role, userId)
    })

export const updateMemberRoleAction = async (tripId: string, userId: string, role: MemberRoleInput) =>
    runTripAction(tripId, 'own', async (id) => {
        await updateMemberRole(id, userIdSchema.parse(userId), memberRoleSchema.parse(role))
        return { id }
    })

export const removeMemberAction = async (tripId: string, userId: string) =>
    runTripAction(tripId, 'own', async (id) => {
        await removeMember(id, userIdSchema.parse(userId))
        return { id }
    })

export const removeInviteAction = async (tripId: string, inviteId: string) =>
    runTripAction(tripId, 'own', async (id) => {
        await removeInvite(id, tripIdSchema.parse(inviteId))
        return { id }
    })
