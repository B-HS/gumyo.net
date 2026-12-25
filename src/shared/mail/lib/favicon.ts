export const getFaviconUrl = (email: string) => {
    const domain = email.split('@')[1]
    if (!domain) return null
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
}
