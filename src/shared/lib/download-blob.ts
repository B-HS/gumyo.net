const URL_REVOKE_DELAY_MS = 1000

export const downloadUrl = (url: string, fileName: string) => {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
}

export const downloadBlob = (blob: Blob, fileName: string) => {
    const objectUrl = URL.createObjectURL(blob)
    downloadUrl(objectUrl, fileName)
    setTimeout(() => URL.revokeObjectURL(objectUrl), URL_REVOKE_DELAY_MS)
}
