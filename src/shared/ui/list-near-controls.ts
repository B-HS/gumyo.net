/** Lists the other controls of the `ul` around `control`: the ones after it first, then the ones before it, from near to far. */
export const listNearControls = (control: HTMLElement, selector: string) => {
    const controls = [...(control.closest('ul')?.querySelectorAll<HTMLElement>(selector) ?? [])]
    const index = controls.indexOf(control)

    return [...controls.slice(index + 1), ...controls.slice(0, Math.max(index, 0)).toReversed()]
}
