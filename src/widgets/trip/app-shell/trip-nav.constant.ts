import { Compass, House, List, MessagesSquare, Plus } from 'lucide-react'
import { DEFAULT_BOARDS } from '@shared/trip/constants/community'
import { BOARDS_PATH, EXPLORE_PATH, HOME_PATH, NEW_TRIP_PATH, TRIPS_PATH } from '@shared/trip/constants/route'

export const TRIP_NAV_ITEMS = [
    { href: HOME_PATH, labelKey: 'common.nav.home', icon: House },
    { href: EXPLORE_PATH, labelKey: 'common.nav.explore', icon: Compass, shouldMatchPrefix: true },
    {
        href: BOARDS_PATH,
        labelKey: 'common.nav.boards',
        icon: MessagesSquare,
        shouldMatchPrefix: true,
        children: DEFAULT_BOARDS.map(({ key, kind }) => ({
            href: `${BOARDS_PATH}/${key}`,
            labelKey: `community.boardKind.${kind}` as const,
            shouldMatchPrefix: true,
        })),
    },
    { href: TRIPS_PATH, labelKey: 'common.nav.trips', icon: List },
    { href: NEW_TRIP_PATH, labelKey: 'common.nav.newTrip', icon: Plus },
] as const
