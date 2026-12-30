/** Waits for a request and tells whether it was carried out. Use it where the failure has already been shown, such as by a toast of the mutation. */
export const hasSucceeded = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}
