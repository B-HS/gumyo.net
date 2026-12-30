import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

/** One row of `SortableRows`. `rowProps` go to the element of the row, and `handleProps` to its `SortableHandle`. */
export const useSortableRow = (id: string, roleDescription?: string) => {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id,
        attributes: roleDescription === undefined ? undefined : { roleDescription },
    })

    return {
        isDragging,
        rowProps: { ref: setNodeRef, style: { transform: CSS.Translate.toString(transform), transition } },
        handleProps: { ref: setActivatorNodeRef, ...attributes, ...listeners },
    }
}
