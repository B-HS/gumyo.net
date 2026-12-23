const STORAGE_KEY = 'theme'
const TOGGLE_SELECTOR = '[data-theme-toggle]'
const THEMES = ['dark', 'light'] as const

type Theme = (typeof THEMES)[number]

const isTheme = (value: string | null | undefined): value is Theme => THEMES.some((theme) => theme === value)

const readStoredTheme = () => {
    try {
        return localStorage.getItem(STORAGE_KEY)
    } catch {
        return null
    }
}

const storeTheme = (theme: Theme) => {
    try {
        localStorage.setItem(STORAGE_KEY, theme)
    } catch {
        return
    }
}

const getSystemTheme = (): Theme => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')

const storedTheme = readStoredTheme()
document.documentElement.dataset.theme = isTheme(storedTheme) ? storedTheme : getSystemTheme()

document.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element) || !target.closest(TOGGLE_SELECTOR)) return
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = nextTheme
    storeTheme(nextTheme)
})
