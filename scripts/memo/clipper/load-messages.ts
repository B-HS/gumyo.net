import { z } from 'zod'
import { pickClipperLocale } from '@features/memo/clipper/pick-clipper-locale'
import { getExtensionBrowser } from '@shared/memo/lib/extension-browser'

const catalogSchema = z.object({ memo: z.object({ clipper: z.looseObject({ saveSelection: z.string(), savePage: z.string() }) }) })
const messagesSchema = z.object({ ko: catalogSchema, en: catalogSchema, ja: catalogSchema })

/** Reads the words of the clipper in the language of the browser. */
export const loadMessages = async () => {
    const { i18n, runtime } = getExtensionBrowser()
    const locale = pickClipperLocale(i18n.getUILanguage())
    const catalogs = messagesSchema.parse(await (await fetch(runtime.getURL('messages.json'))).json())
    return { locale, messages: catalogs[locale] }
}
