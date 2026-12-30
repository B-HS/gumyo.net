/** Finds the table of a row that is about to leave, for `useFocusHandoff`. */
export const findRowTable = (leaving: HTMLElement) => {
    const table = leaving.closest<HTMLElement>('[data-slot=resource-table]')

    return () => table
}
