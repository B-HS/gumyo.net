export const SUBMENU_TRIGGER_CLASS =
    'relative flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none outline-none select-none focus:bg-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[state=open]:bg-muted data-[state=open]:text-foreground [&_svg]:block [&_svg]:size-3.5 [&_svg]:shrink-0'

export const SUBMENU_CONTENT_CLASS =
    'z-50 rounded-none border border-border bg-popover p-1 text-xs text-popover-foreground shadow-lg outline-none data-[state=closed]:animate-sp-overlay-out data-[state=open]:animate-sp-overlay-in'

/** Keeps the submenu away from the edge of the screen. */
export const SUBMENU_COLLISION_PADDING_PX = 8

/** Lines the first item up with the item that opens the submenu. */
export const SUBMENU_ALIGN_OFFSET_PX = -5
