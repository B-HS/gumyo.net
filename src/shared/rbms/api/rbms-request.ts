import { hasLocale } from 'next-intl'
import { clientFetch, type HubRequest } from '@shared/api/client-fetch'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import type { HubQuery } from '@shared/api/hub-url'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createSearch } from '@shared/lib/search-params'
import { RBMS_LANGUAGE_HEADER } from '@shared/rbms/constants/site'

const API_ROOT = '/api'

const toText = (value: HubQuery[string]) => (value === undefined ? undefined : String(value))

const createApiPath = (path: string, query: HubQuery = {}) =>
    `${API_ROOT}${path}${createSearch(Object.fromEntries(Object.entries(query).map(([name, value]) => [name, toText(value)])))}`

const getPageLocale = () => {
    const [, segment] = window.location.pathname.split('/')
    return hasLocale(LOCALES, segment) ? segment : SITES.rbms.defaultLocale
}

const createPageInit = (init: ApiRequestInit = {}): ApiRequestInit => {
    const headers = new Headers(init.headers)
    headers.set(RBMS_LANGUAGE_HEADER, getPageLocale())
    return { ...init, headers }
}

/** Reads one path of the R-BMS API from the browser, such as `/fe/courses`. Query options take it as the default and get a function of `rbms-server-request.ts` where the server fills the first screen. */
export const fetchRbms: HubRequest = (path, schema, query) => clientFetch(createApiPath(path, query), schema, createPageInit())

/** Sends a change to the R-BMS API from the browser. `schema` checks the whole body: `z.void()` for an answer without one. */
export const sendRbms = <Schema extends Parameters<typeof clientFetch>[1]>(path: string, schema: Schema, init: ApiRequestInit) =>
    clientFetch(createApiPath(path), schema, createPageInit(init))
