import type { ActionType, AutomationAction, AutomationTrigger, GivenValue, GivenValues } from '@entities/memo/automation/automation.schema'
import type { MemoProperty, MemoRowFilter, PropertyType } from '@entities/memo/database/database.schema'
import { isWritten } from '@entities/memo/database/row-value'

const ROW_ACTIONS: readonly ActionType[] = ['set_values', 'archive']
const COMMON_ACTIONS: readonly ActionType[] = ['add_row', 'edit_rows', 'add_page', 'notify', 'webhook']
const PRESS_ACTIONS: readonly ActionType[] = ['confirm', 'open']

/** `isOfRows` is for the button that every row of a source has, and for what waits for changes of rows. */
export type AutomationKind = { trigger: AutomationTrigger['type']; isOfRows: boolean }

/** Whether something has happened to one row, which the actions can then read and change. */
export const hasRow = ({ trigger, isOfRows }: AutomationKind) => isOfRows && trigger !== 'time'

/** What can be done, the most common first. */
export const listActionTypes = (kind: AutomationKind): readonly ActionType[] => [
    ...(hasRow(kind) ? ROW_ACTIONS : []),
    ...COMMON_ACTIONS,
    ...(kind.trigger === 'button' ? PRESS_ACTIONS : []),
    /** Only a button in a text knows where that text is. */
    ...(kind.trigger === 'button' && !kind.isOfRows ? (['insert'] as const) : []),
]

const NO_FILTER: MemoRowFilter = { match: 'all', conditions: [] }

export const createAction = (type: ActionType, sourceId: string | null): AutomationAction => {
    switch (type) {
        case 'set_values':
            return { type, values: {} }
        case 'add_row':
            return { type, sourceId: sourceId ?? '', title: '', values: {} }
        case 'edit_rows':
            return { type, sourceId: sourceId ?? '', filter: NO_FILTER, values: {} }
        case 'add_page':
            return { type, title: '', markdown: '' }
        case 'notify':
            return { type, to: ['owner'], text: '' }
        case 'webhook':
            return { type, webhookId: '' }
        case 'confirm':
            return { type, text: '' }
        case 'open':
            return { type, address: '' }
        case 'insert':
            return { type, markdown: '', place: 'below' }
        case 'archive':
            return { type }
    }
}

const isGiven = (values: GivenValues) => Object.keys(values).length > 0

/** Whether everything is there that the hub needs. */
export const isActionReady = (action: AutomationAction) => {
    switch (action.type) {
        case 'set_values':
            return isGiven(action.values) || (action.title ?? '').trim() !== ''
        case 'add_row':
            return action.sourceId !== ''
        case 'edit_rows':
            return action.sourceId !== '' && isGiven(action.values)
        case 'notify':
            return action.to.length > 0 && action.text.trim() !== ''
        case 'webhook':
            return action.webhookId !== ''
        case 'confirm':
            return action.text.trim() !== ''
        case 'open':
            return action.address.trim() !== ''
        case 'insert':
            return action.markdown.trim() !== ''
        default:
            return true
    }
}

export const isTriggerReady = (trigger: AutomationTrigger) => trigger.type !== 'rows' || trigger.on.length > 0

/** The properties that an action can write into. */
export const listGivenProperties = (properties: readonly MemoProperty[]) =>
    properties.filter((property) => property.type !== 'title' && property.type !== 'files' && property.type !== 'verification' && isWritten(property))

/** Where the value of a property comes from. */
export const GIVEN_WAYS = ['fixed', 'today', 'now', 'actor', 'row', 'formula', 'empty'] as const

export type GivenWay = (typeof GIVEN_WAYS)[number]

const TAKEN_WAYS: Partial<Record<PropertyType, readonly GivenWay[]>> = { date: ['today', 'now'], person: ['actor'], relation: ['row'] }

/** The ways that fit a property. Without a row there is nothing for a formula to read. */
export const listGivenWays = ({ type }: MemoProperty, kind: AutomationKind): readonly GivenWay[] => {
    const taken = (TAKEN_WAYS[type] ?? []).filter((way) => (way === 'row' ? hasRow(kind) : way !== 'actor' || kind.trigger !== 'time'))
    return ['fixed', ...taken, ...(hasRow(kind) ? (['formula'] as const) : []), 'empty']
}

export const readGivenWay = (given: GivenValue): GivenWay => {
    if (given === null) return 'empty'
    if ('take' in given) return given.take
    return 'formula' in given && typeof given.formula === 'string' ? 'formula' : 'fixed'
}

/** What a property gets first. `undefined` means that the user has to say it. */
export const createFixedValue = ({ type, options }: MemoProperty, today: string): GivenValue => {
    switch (type) {
        case 'checkbox':
            return { checkbox: true }
        case 'number':
            return { number: 0 }
        case 'date':
            return { date: { from: today, to: null, timeZone: null } }
        case 'status':
            return options[0] === undefined ? null : { status: options[0].id }
        case 'select':
            return options[0] === undefined ? null : { select: options[0].id }
        case 'multi_select':
            return { multi_select: [] }
        case 'person':
            return { person: [] }
        case 'relation':
            return { relation: [] }
        case 'url':
            return { url: '' }
        case 'email':
            return { email: '' }
        case 'phone':
            return { phone: '' }
        default:
            return { text: '' }
    }
}

export const createGiven = (way: GivenWay, property: MemoProperty, today: string): GivenValue => {
    if (way === 'empty') return null
    if (way === 'formula') return { formula: '' }
    return way === 'fixed' ? createFixedValue(property, today) : { take: way }
}

const isNothing = (given: GivenValue) => {
    if (given === null || 'take' in given) return false
    return Object.values(given).every((value) => value === '' || (Array.isArray(value) && value.length === 0))
}

/** The hub takes no empty text or list. It means the same as nothing. */
export const cleanValues = (values: GivenValues): GivenValues =>
    Object.fromEntries(Object.entries(values).map(([id, given]) => [id, isNothing(given) ? null : given]))
