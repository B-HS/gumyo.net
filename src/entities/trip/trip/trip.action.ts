'use server'

import { getLocale } from 'next-intl/server'
import { expireSharePages, expireSharePagesIf } from '@entities/trip/trip/expire-share-pages.server'
import { createTripPath, runTripAction } from '@entities/trip/trip/run-trip-action'
import {
    exportedTripSchema,
    inviteResultSchema,
    savedBookingsSchema,
    savedDaySchema,
    savedInfoSectionsSchema,
    savedListSchema,
    savedRowSchema,
    savedShareSchema,
    tripLikeSchema,
} from '@entities/trip/trip/trip.schema'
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
import { createPathIdSchema } from '@shared/api/api-envelope'
import { type TripTemplateInput, tripTemplateSchema } from '@shared/trip/lib/trip-template'

const USER_ID_MAX_LENGTH = 36

const userIdSchema = createPathIdSchema(USER_ID_MAX_LENGTH)

export const createTripAction = async (input: TripCreateInput) =>
    runTripAction({
        createRequest: async () => ({ method: 'POST', path: '/trips', body: { ...tripCreateSchema.parse(input), locale: await getLocale() } }),
        schema: savedRowSchema,
    })

export const createTripFromTemplateAction = async (template: TripTemplateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: '/trips/from-template', body: tripTemplateSchema.parse(template) }),
        schema: savedRowSchema,
    })

/** Every save below takes `isPublic`, whether the trip was public when it was read. Leave it out when that is not known. */
export const importTripAction = async (tripId: string, input: TripTemplateInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'content'), body: tripTemplateSchema.parse(input) }),
        schema: savedRowSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const exportTripAction = async (tripId: string) =>
    runTripAction({ createRequest: () => ({ method: 'GET', path: createTripPath(tripId, 'template') }), schema: exportedTripSchema })

export const deleteTripAction = async (tripId: string, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createTripPath(tripId) }),
        schema: savedRowSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveTripBasicsAction = async (tripId: string, input: TripBasicsFormInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'basics'), body: tripBasicsFormSchema.parse(input) }),
        schema: savedListSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveFlightsAction = async (tripId: string, list: FlightListInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'flights'), body: flightListSchema.parse(list) }),
        schema: savedListSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveLodgingsAction = async (tripId: string, list: LodgingListInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'lodgings'), body: lodgingListSchema.parse(list) }),
        schema: savedListSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveSidebarAction = async (tripId: string, input: SidebarInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'sidebar'), body: sidebarSchema.parse(input) }),
        schema: savedListSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveBookingsAction = async (tripId: string, list: BookingListInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'bookings'), body: bookingListSchema.parse(list) }),
        schema: savedBookingsSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveInfoSectionsAction = async (tripId: string, list: InfoSectionListInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'info-sections'), body: infoSectionListSchema.parse(list) }),
        schema: savedInfoSectionsSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveScheduleKindsAction = async (tripId: string, input: ScheduleKindsSaveInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'schedule-kinds'), body: scheduleKindsSaveSchema.parse(input) }),
        schema: savedListSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const saveDayAction = async (tripId: string, day: DayInput, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'days'), body: dayInputSchema.parse(day) }),
        schema: savedDaySchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const deleteDayAction = async (tripId: string, dayId: string, isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createTripPath(tripId, 'days', tripIdSchema.parse(dayId)) }),
        schema: savedRowSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const reorderDaysAction = async (tripId: string, dayIds: string[], isPublic = true) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'day-order'), body: { dayIds: dayIdListSchema.parse(dayIds) } }),
        schema: savedRowSchema,
        onSaved: expireSharePagesIf(isPublic),
    })

export const updateShareSettingsAction = async (tripId: string, input: ShareSettingsInput) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'share'), body: shareSettingsSchema.parse(input) }),
        schema: savedShareSchema,
        onSaved: expireSharePages,
    })

export const toggleTripLikeAction = async (tripId: string, liked: boolean) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: createTripPath(tripId, 'like'), body: { liked: likeFlagSchema.parse(liked) } }),
        schema: tripLikeSchema,
        onSaved: expireSharePages,
    })

export const inviteMemberAction = async (tripId: string, input: MemberInviteInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: createTripPath(tripId, 'members'), body: memberInviteSchema.parse(input) }),
        schema: inviteResultSchema,
    })

export const updateMemberRoleAction = async (tripId: string, userId: string, role: MemberRoleInput) =>
    runTripAction({
        createRequest: () => ({
            method: 'PATCH',
            path: createTripPath(tripId, 'members', userIdSchema.parse(userId)),
            body: { role: memberRoleSchema.parse(role) },
        }),
        schema: savedRowSchema,
    })

export const removeMemberAction = async (tripId: string, userId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createTripPath(tripId, 'members', userIdSchema.parse(userId)) }),
        schema: savedRowSchema,
    })

export const removeInviteAction = async (tripId: string, inviteId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createTripPath(tripId, 'invites', tripIdSchema.parse(inviteId)) }),
        schema: savedRowSchema,
    })
