import { afterEach, mock } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

const TEST_URL = 'http://localhost:3000/'
const ASYNC_TIMEOUT_MS = 5000
const ADDRESS_ENV_NAME = /(?:_SITE_URL|HUB_API_URL|HUB_UPLOAD_URL)$/

Object.keys(process.env)
    .filter((name) => ADDRESS_ENV_NAME.test(name))
    .forEach((name) => delete process.env[name])

mock.module('server-only', () => ({}))

GlobalRegistrator.register({ url: TEST_URL, settings: { navigation: { disableChildFrameNavigation: true } } })

const { cleanup, configure } = await import('@testing-library/react')

configure({ asyncUtilTimeout: ASYNC_TIMEOUT_MS })

afterEach(cleanup)
