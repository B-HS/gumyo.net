import { LOGIN_PATH, SESSION_END_CHANNEL } from '@shared/mail/constants/site'
import { clearSessionData } from '@shared/mail/lib/clear-session-data'

const PAGE_ID = crypto.getRandomValues(new Uint32Array(2)).join('-')

/** Whether this page sent the signal itself. A channel also reaches the other channels of the page that sent it. */
export const isOwnSessionEndSignal = ({ data }: MessageEvent) => data === PAGE_ID

const notifyOtherTabs = () => {
    const channel = new BroadcastChannel(SESSION_END_CHANNEL)
    channel.postMessage(PAGE_ID)
    channel.close()
}

export const endSession = async (locale: string) => {
    await clearSessionData()
    notifyOtherTabs()
    window.location.replace(`/${locale}${LOGIN_PATH}`)
}
