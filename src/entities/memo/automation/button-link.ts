import { BUTTON_PATH } from '@shared/memo/constants/site'

export const createButtonHref = (automationId: string) => `${BUTTON_PATH}${automationId}`

export const isButtonLink = (href: string) => href.startsWith(BUTTON_PATH)

/** A button in a text is a link, so that other apps can show it too. */
export const readButtonId = (href: string) => (isButtonLink(href) ? href.slice(BUTTON_PATH.length) : null)
