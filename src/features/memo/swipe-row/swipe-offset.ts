export const SWIPE_ACTION_WIDTH_PX = 56

const OPEN_THRESHOLD_RATIO = 0.4
const DIRECTION_LOCK_PX = 8

export const isHorizontalSwipe = (deltaX: number, deltaY: number) => Math.abs(deltaX) > DIRECTION_LOCK_PX && Math.abs(deltaX) > Math.abs(deltaY)

export const clampSwipeOffset = (offset: number, width: number) => Math.min(0, Math.max(-width, offset))

/** Whether the actions stay open after a swipe that ended at `offset`. A small move against the current state is enough to change it. */
export const shouldOpenSwipe = (offset: number, width: number, wasOpen: boolean) =>
    Math.abs(offset) / width > (wasOpen ? 1 - OPEN_THRESHOLD_RATIO : OPEN_THRESHOLD_RATIO)
