/** Whether the hub takes an address. It alone knows whether that leads into its own network. */
export const isWebhookAddress = (value: string) => {
    if (!URL.canParse(value)) return false
    const { protocol, username, password } = new URL(value)
    return protocol === 'https:' && username === '' && password === ''
}
