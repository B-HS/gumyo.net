/**
 * Opens the place of a level and puts its `#` in the address. A plain `#` link would leave an entry in the history that Next does not know,
 * and the filter would no longer follow the back button.
 */
export const jumpToLevel = (anchorId: string) => {
    const hash = `#${anchorId}`
    const section = document.getElementById(anchorId)

    window.history[window.location.hash === hash ? 'replaceState' : 'pushState'](null, '', hash)
    section?.scrollIntoView({ block: 'start' })
    section?.focus({ preventScroll: true })
}
