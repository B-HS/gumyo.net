import { LOGIN_PATH, SESSION_END_CHANNEL } from '@shared/mail/constants/site'
import { clearSessionData } from '@shared/mail/lib/clear-session-data'

const notifyOtherTabs = () => {
    const channel = new BroadcastChannel(SESSION_END_CHANNEL)
    channel.postMessage(null)
    channel.close()
}

export const endSession = async (locale: string) => {
    await clearSessionData()
    notifyOtherTabs()
    window.location.replace(`/${locale}${LOGIN_PATH}`)
}
