import { BasicsTab } from '@widgets/trip/trip-editor/basics-tab'
import { BookingsTab } from '@widgets/trip/trip-editor/bookings-tab'
import { DaysTab } from '@widgets/trip/trip-editor/days-tab'
import { InfoTab } from '@widgets/trip/trip-editor/info-tab'
import { KindsTab } from '@widgets/trip/trip-editor/kinds-tab'
import { ShareTab } from '@widgets/trip/trip-editor/share-tab'
import { SidebarTab } from '@widgets/trip/trip-editor/sidebar-tab'
import { TravelTab } from '@widgets/trip/trip-editor/travel-tab'
import type { TripEditorTab } from '@widgets/trip/trip-editor/trip-editor.type'

export const TRIP_EDITOR_TABS = [
    { id: 'basics', labelKey: 'tabs.basics', render: BasicsTab },
    { id: 'sidebar', labelKey: 'tabs.sidebar', render: SidebarTab },
    { id: 'travel', labelKey: 'tabs.travel', render: TravelTab },
    { id: 'kinds', labelKey: 'tabs.kinds', render: KindsTab },
    { id: 'days', labelKey: 'tabs.days', render: DaysTab },
    { id: 'bookings', labelKey: 'tabs.bookings', render: BookingsTab },
    { id: 'info', labelKey: 'tabs.info', render: InfoTab },
    { id: 'share', labelKey: 'tabs.share', render: ShareTab },
] as const satisfies readonly TripEditorTab[]
