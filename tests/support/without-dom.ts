import { GlobalRegistrator } from '@happy-dom/global-registrator'

export const withoutDom = () => GlobalRegistrator.unregister()
