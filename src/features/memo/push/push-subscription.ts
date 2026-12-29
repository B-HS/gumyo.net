import { z } from 'zod'
import { deviceApi } from '@entities/memo/device/device.api'
import { isApiError } from '@shared/api/api-error'
import { readStoredValue, removeStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { toDateOnly } from '@shared/lib/date-only'
import { SERVICE_WORKER_PATH } from '@shared/memo/constants/offline'
import { fromBase64, toBase64Url } from '@shared/memo/lib/base64'
import { getBrowserName } from '@shared/memo/lib/get-browser-name'
import { forgetPushConfig } from '@shared/memo/lib/push-config'

/** `off` is also for a browser that was never asked. */
export type PushStatus = 'unsupported' | 'denied' | 'off' | 'on'

const DEVICE_ID_KEY = 'memo-device-id'
/** The day on which the hub last heard of this browser. */
const NOTED_KEY = 'memo-device-noted'
const ID_TAKEN_CODE = 'MEMO_ID_TAKEN'
const NOT_FOUND_CODE = 'MEMO_DEVICE_NOT_FOUND'

/** What the service worker keeps with what it shows. */
const shownSchema = z.object({ notificationId: z.number().nullish().catch(null) })

const isSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const findSubscription = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null

const renewDeviceId = () => {
    const id = crypto.randomUUID()
    writeStoredValue(DEVICE_ID_KEY, id)
    return id
}

export const getDeviceId = () => readStoredValue(DEVICE_ID_KEY)

export const readPushStatus = async (): Promise<PushStatus> => {
    if (!isSupported()) return 'unsupported'
    if (Notification.permission === 'denied') return 'denied'
    if (Notification.permission === 'default') return 'off'
    return (await findSubscription()) === null || getDeviceId() === null ? 'off' : 'on'
}

/** Whether the browser can ask the user, which it does once. */
export const canAskForPush = () => isSupported() && Notification.permission === 'default'

const decodeKey = (key: string) => fromBase64(key.replaceAll('-', '+').replaceAll('_', '/'))

const hasKey = ({ options }: PushSubscription, key: string) =>
    options.applicationServerKey !== null && toBase64Url(new Uint8Array(options.applicationServerKey)) === key

const noteDevice = async (subscription: PushSubscription) => {
    const state = { name: getBrowserName(navigator.userAgent), subscription: subscription.toJSON() }
    try {
        await deviceApi.note(getDeviceId() ?? renewDeviceId(), state)
    } catch (error) {
        if (!isApiError(error) || error.code !== ID_TAKEN_CODE) throw error
        await deviceApi.note(renewDeviceId(), state)
    }
    writeStoredValue(NOTED_KEY, toDateOnly(new Date()))
}

/** Subscribes with the key that the hub has now, and tells the hub. Resolves to `false` when the hub sends nothing to browsers. */
const subscribe = async () => {
    const { webPushKey } = await deviceApi.list()
    if (webPushKey === null) return false

    await navigator.serviceWorker.register(SERVICE_WORKER_PATH, { scope: '/' })
    const { pushManager } = await navigator.serviceWorker.ready
    const former = await pushManager.getSubscription()
    const isUsable = former !== null && hasKey(former, webPushKey)
    if (former !== null && !isUsable) await former.unsubscribe()
    const subscription = isUsable ? former : await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(webPushKey) })
    await noteDevice(subscription)
    return true
}

/** Asks the user first. It has to begin with a press, or browsers do not ask. */
export const startPush = async (): Promise<PushStatus> => {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'
    return (await subscribe()) ? 'on' : 'unsupported'
}

export const stopPush = async () => {
    await (await findSubscription())?.unsubscribe()
    const id = getDeviceId()
    removeStoredValue(NOTED_KEY)
    if (id === null) return
    removeStoredValue(DEVICE_ID_KEY)
    try {
        await deviceApi.remove(id)
    } catch (error) {
        if (!isApiError(error) || error.code !== NOT_FOUND_CODE) throw error
    }
}

/** Tells the hub once a day that this browser is still there, and subscribes again when the key has changed. */
export const keepPushAlive = async () => {
    if ((await readPushStatus()) !== 'on' || readStoredValue(NOTED_KEY) === toDateOnly(new Date())) return
    await subscribe()
}

/** Leaves nothing behind for the next user of this browser. The hub notices by itself that nobody is there anymore. */
export const forgetPush = async () => {
    if (!isSupported()) return
    removeStoredValue(DEVICE_ID_KEY)
    removeStoredValue(NOTED_KEY)
    await Promise.all([forgetPushConfig(), findSubscription().then((subscription) => subscription?.unsubscribe())])
}

/** Takes away what is still shown of notifications that were read elsewhere. */
export const closeShownNotifications = async (isRead: (notificationId: number) => boolean) => {
    if (!isSupported()) return
    const shown = (await (await navigator.serviceWorker.getRegistration())?.getNotifications()) ?? []
    shown.forEach((notification) => {
        const { data } = shownSchema.safeParse(notification.data)
        if (data?.notificationId != null && isRead(data.notificationId)) notification.close()
    })
}
