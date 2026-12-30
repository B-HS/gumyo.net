/** Room under a scroll area for its sideways bar, so that the bar covers nothing. Goes on the parent of a `Scrollbar`. Fingers get no room, since the bar then shows only during a scroll. */
export const SCROLLBAR_SPACE_CLASS =
    'pointer-fine:not-print:[&:has(>[data-slot=scrollbar]_[data-slot=virtual-scroll-track-x][data-scrollable=true],>[contenteditable=false]>[data-slot=scrollbar]_[data-slot=virtual-scroll-track-x][data-scrollable=true])]:pb-2.5'
