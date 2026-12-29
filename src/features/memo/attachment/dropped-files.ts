const HTML = 'text/html'

/** Text that was copied from a table or a document also comes as a picture of it. The text counts then. */
const hasText = (html: string) => new DOMParser().parseFromString(html, HTML).body.textContent.trim() !== ''

/** The files that were pasted or dropped, or none when what counts is the text beside them. */
export const readTransferredFiles = (transfer: DataTransfer | null) => {
    const files = [...(transfer?.files ?? [])]
    const html = transfer?.getData(HTML) ?? ''
    return html !== '' && hasText(html) ? [] : files
}
