import { listNearControls } from '@shared/ui/list-near-controls'

/**
 * Makes the argument of `useFocusHandoff` for a control that goes away together with its row. The focus moves to the nearest one that is left.
 * @param selector - the same control in the other rows
 * @param getFallback - where to go when none is left. It gets the leaving element
 */
export const findNearControl = (selector: string, getFallback?: (leaving: HTMLElement) => HTMLElement | null) => (leaving: HTMLElement) => {
    const control = leaving.matches(selector) ? leaving : leaving.querySelector<HTMLElement>(selector)
    const nearControls = control ? listNearControls(control, selector) : []
    const fallback = getFallback?.(leaving)

    return () => nearControls.find(({ isConnected }) => isConnected) ?? fallback
}
