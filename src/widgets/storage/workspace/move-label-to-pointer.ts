import type { Modifier } from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'

const POINTER_GAP_PX = 12

/** Keeps the label of a drag next to the pointer. Without it the label follows the top left corner of the card, which can be far away. */
export const moveLabelToPointer: Modifier = ({ activatorEvent, draggingNodeRect, transform }) => {
    const pointer = activatorEvent && getEventCoordinates(activatorEvent)
    if (!pointer || !draggingNodeRect) return transform

    return {
        ...transform,
        x: transform.x + pointer.x - draggingNodeRect.left + POINTER_GAP_PX,
        y: transform.y + pointer.y - draggingNodeRect.top + POINTER_GAP_PX,
    }
}
