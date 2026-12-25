import { CONSOLE_SECTIONS, type ConsoleSection } from '@shared/gumyo/constants/site'
import { createLoginHref } from '@shared/lib/login-path'

/** Builds the address of the login screen of `section` that returns to `nextPath` after signing in. */
export const createConsoleLoginHref = (section: ConsoleSection, nextPath: string) => {
    const { loginPath, rootPath } = CONSOLE_SECTIONS[section]
    return createLoginHref(nextPath, { loginPath, homePath: rootPath })
}
