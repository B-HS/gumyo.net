import { toast } from 'sonner'

export const copyText = async (text: string, messages: { success: string; error: string }) => {
    try {
        await navigator.clipboard.writeText(text)
    } catch {
        toast.error(messages.error)
        return false
    }

    toast.success(messages.success)
    return true
}
