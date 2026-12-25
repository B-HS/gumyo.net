import type { PublicTrip } from '@entities/trip/trip/trip.type'
import type { JsonLdNode } from '@shared/lib/seo/serialize-json-ld'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

type Flight = PublicTrip['flights'][number]
type Lodging = PublicTrip['lodgings'][number]
type TripDates = Pick<PublicTrip, 'startDate' | 'endDate'>

const CLOCK_TIME_PATTERN = /^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/
const SHORT_TIME_PART_COUNT = 2
const HOUR_LENGTH = 2

const toDateTime = (date: string, time: string) => {
    if (!CLOCK_TIME_PATTERN.test(time)) return null
    const [hour = '', ...rest] = time.split(':')
    const parts = [hour.padStart(HOUR_LENGTH, '0'), ...rest]
    return `${date}T${(parts.length === SHORT_TIME_PART_COUNT ? [...parts, '00'] : parts).join(':')}`
}

const createFlightNode = (flight: Flight, { startDate, endDate }: TripDates, tripUrl: string): JsonLdNode => {
    const date = flight.direction === 'inbound' ? endDate : startDate
    const departureTime = toDateTime(date, flight.departTime)
    const arrivalTime = toDateTime(date, flight.arriveTime)

    return {
        '@type': 'Flight',
        '@id': `${tripUrl}#flight-${flight.id}`,
        ...(flight.flightNumber ? { flightNumber: flight.flightNumber } : {}),
        ...(flight.label ? { name: flight.label } : {}),
        'departureAirport': { '@type': 'Airport', 'identifier': flight.departCode },
        'arrivalAirport': { '@type': 'Airport', 'identifier': flight.arriveCode },
        ...(departureTime ? { departureTime } : {}),
        ...(arrivalTime ? { arrivalTime } : {}),
    }
}

const createLodgingNode = (lodging: Lodging, tripUrl: string): JsonLdNode => ({
    '@type': 'LodgingBusiness',
    '@id': `${tripUrl}#lodging-${lodging.id}`,
    'name': lodging.name,
    ...(lodging.nameLocal ? { alternateName: lodging.nameLocal } : {}),
    ...(lodging.address ? { address: { '@type': 'PostalAddress', 'streetAddress': lodging.address } } : {}),
    ...(lodging.url && isSafeLinkUrl(lodging.url) ? { url: lodging.url } : {}),
})

const createItinerary = ({ destinations, days }: Pick<PublicTrip, 'destinations' | 'days'>) => {
    const items = [
        ...destinations.map(({ city, countryCode }) => ({ '@type': 'Place', 'name': city ?? countryCode })),
        ...days.map(({ title, overview, date }) => ({
            '@type': 'TouristAttraction',
            'name': title,
            ...(overview ? { description: overview } : {}),
            ...(date ? { additionalProperty: { '@type': 'PropertyValue', 'name': 'date', 'value': date } } : {}),
        })),
    ]

    return {
        '@type': 'ItemList',
        'numberOfItems': items.length,
        'itemListElement': items.map((item, index) => ({ '@type': 'ListItem', 'position': index + 1, item })),
    }
}

export const createTripJsonLd = (trip: PublicTrip, url: string): JsonLdNode[] => {
    const { title, destination, periodNote, startDate, endDate, flights, lodgings } = trip
    const outbound = flights.find(({ direction }) => direction === 'outbound') ?? flights[0]
    const inbound = flights.findLast(({ direction }) => direction === 'inbound') ?? flights.at(-1)
    const departureTime = outbound ? toDateTime(startDate, outbound.departTime) : null
    const arrivalTime = inbound ? toDateTime(endDate, inbound.arriveTime) : null

    return [
        {
            '@type': 'TouristTrip',
            '@id': url,
            'name': title,
            url,
            'description': periodNote ?? destination,
            ...(departureTime ? { departureTime } : {}),
            ...(arrivalTime ? { arrivalTime } : {}),
            'touristType': 'Travel itinerary',
            'itinerary': createItinerary(trip),
        },
        ...flights.map((flight) => createFlightNode(flight, trip, url)),
        ...lodgings.map((lodging) => createLodgingNode(lodging, url)),
    ]
}
