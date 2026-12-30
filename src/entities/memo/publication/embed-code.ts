const HEIGHT_PX = 600
const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }

const escapeAttribute = (text: string) => text.replaceAll(/[&"<>]/g, (sign) => ESCAPES[sign] ?? sign)

/** What somebody puts into the HTML of their own site to show a published memo there. */
export const createEmbedCode = (address: string, title: string) =>
    `<iframe src="${escapeAttribute(address)}" title="${escapeAttribute(title)}" width="100%" height="${HEIGHT_PX}" loading="lazy" style="border: 0"></iframe>`
