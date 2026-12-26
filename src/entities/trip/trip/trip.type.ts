import type { z } from 'zod'
import type {
    publicTripCardPageSchema,
    publicTripSchema,
    savedDaySchema,
    savedRowSchema,
    tripDetailSchema,
    tripLikeSchema,
    tripMembersSchema,
    tripSummaryListSchema,
} from '@entities/trip/trip/trip.schema'
import type { MemberRole } from '@shared/trip/constants/trip'

export type PublicTrip = z.output<typeof publicTripSchema>
export type TripDetail = z.output<typeof tripDetailSchema>
export type TripSummary = z.output<typeof tripSummaryListSchema>[number]
export type TripLikeState = z.output<typeof tripLikeSchema>
export type TripMembersView = z.output<typeof tripMembersSchema>
export type TripMemberView = TripMembersView['members'][number]
export type PublicTripCardPage = z.output<typeof publicTripCardPageSchema>
export type PublicTripCard = PublicTripCardPage['items'][number]
export type SavedRow = z.output<typeof savedRowSchema>
export type SavedDay = z.output<typeof savedDaySchema>

export type TripDestinationView = TripSummary['destinations'][number]
export type TripFlight = PublicTrip['flights'][number]
export type TripLodging = PublicTrip['lodgings'][number]
export type TripSidebarLink = PublicTrip['sidebarLinks'][number]
export type TripScheduleKind = PublicTrip['scheduleKinds'][number]
export type TripDayDetail = PublicTrip['days'][number]
export type TripDay = Omit<TripDayDetail, 'facts' | 'routes' | 'scheduleItems' | 'notes'>
export type TripScheduleItem = TripDayDetail['scheduleItems'][number]
export type TripBookingDetail = PublicTrip['bookings'][number]
export type TripBookingAttachment = TripBookingDetail['attachments'][number]
export type TripInfoSectionDetail = PublicTrip['infoSections'][number]
export type TripInfoBlock = TripInfoSectionDetail['blocks'][number]

export type AssignableRole = Exclude<MemberRole, 'owner'>
