const ENDPOINT = 'https://push.example.com/one'

type Shown = { data: unknown; close: () => void }

const define = (target: object, name: string, value: unknown) => Object.defineProperty(target, name, { value, configurable: true, writable: true })

/** Plays the part of the browser that shows notifications. `answer` is what the user says when they are asked. */
export const setUpFakePush = ({
    permission = 'default',
    answer = 'granted',
}: { permission?: NotificationPermission; answer?: NotificationPermission } = {}) => {
    const state: { subscription: object | null; key: Uint8Array | null; shown: Shown[]; asked: number } = {
        subscription: null,
        key: null,
        shown: [],
        asked: 0,
    }
    const pushManager = {
        getSubscription: async () => state.subscription,
        subscribe: async ({ applicationServerKey }: { applicationServerKey: Uint8Array }) => {
            state.key = applicationServerKey
            state.subscription = {
                options: { applicationServerKey: applicationServerKey.buffer },
                toJSON: () => ({ endpoint: ENDPOINT }),
                unsubscribe: async () => {
                    state.subscription = null
                    return true
                },
            }
            return state.subscription
        },
    }
    const registration = { pushManager, getNotifications: async () => state.shown }
    const target = new EventTarget()
    const serviceWorker = Object.assign(target, {
        ready: Promise.resolve(registration),
        register: async () => registration,
        getRegistration: async () => registration,
    })
    const notification = {
        permission,
        requestPermission: async () => {
            state.asked += 1
            notification.permission = answer
            return answer
        },
    }

    define(navigator, 'serviceWorker', serviceWorker)
    define(window, 'PushManager', class {})
    define(window, 'Notification', notification)
    define(globalThis, 'Notification', notification)

    return {
        state,
        show: (data: unknown) => {
            const shown = { data, close: () => void (state.shown = state.shown.filter((other) => other !== shown)) }
            state.shown.push(shown)
        },
        /** The service worker says something to the page. */
        tell: (data: unknown) => target.dispatchEvent(new MessageEvent('message', { data })),
        restore: () => {
            Reflect.deleteProperty(navigator, 'serviceWorker')
            Reflect.deleteProperty(window, 'PushManager')
            Reflect.deleteProperty(window, 'Notification')
            Reflect.deleteProperty(globalThis, 'Notification')
        },
    }
}
