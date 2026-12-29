import { PUSH_CACHE_NAME, PUSH_CONFIG_PATH } from '@shared/memo/constants/offline'

/** `kinds` says what has happened, by the kind of the notification. */
export type PushTexts = Readonly<{
    app: string
    nameless: string
    complete: string
    snooze: string
    failed: string
    kinds: Readonly<Record<string, string>>
}>

type PushConfig = { hubUrl: string; texts: PushTexts }

/** Leaves for the service worker where the hub is and how the user is spoken to. A worker cannot read either by itself. */
export const keepPushConfig = async (config: PushConfig) => {
    await (await caches.open(PUSH_CACHE_NAME)).put(PUSH_CONFIG_PATH, Response.json(config))
}

export const forgetPushConfig = async () => {
    if (!('caches' in window)) return
    await caches.delete(PUSH_CACHE_NAME)
}
