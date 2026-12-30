import { z } from 'zod'
import { memoValueSchema } from '@entities/memo/database/value.schema'

export const OPTION_COLORS = ['gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'] as const
export const STATUS_GROUPS = ['todo', 'in_progress', 'complete'] as const
export const PROPERTY_TYPES = [
    'title',
    'text',
    'number',
    'select',
    'multi_select',
    'status',
    'date',
    'person',
    'files',
    'checkbox',
    'url',
    'email',
    'phone',
    'place',
    'relation',
    'rollup',
    'formula',
    'unique_id',
    'created_time',
    'created_by',
    'edited_time',
    'edited_by',
    'button',
    'verification',
] as const
export const NUMBER_UNITS = ['plain', 'with_commas', 'percent', 'won', 'dollar', 'euro', 'yen', 'yuan', 'pound'] as const
export const NUMBER_SHAPES = ['number', 'bar', 'ring'] as const
export const DAY_FORMATS = ['full', 'short', 'year_month_day', 'month_day_year', 'day_month_year', 'relative'] as const
export const TIME_FORMATS = ['twelve_hours', 'twenty_four_hours', 'hidden'] as const
export const VIEW_TYPES = ['table', 'board', 'list', 'gallery', 'calendar', 'timeline', 'chart', 'map', 'feed', 'form', 'dashboard'] as const
/** The views that show the rows of a source. */
export const SOURCE_VIEW_TYPES = VIEW_TYPES.filter((type) => type !== 'dashboard')
export const GROUP_WAYS = ['value', 'status_group', 'letter', 'week', 'month', 'year'] as const
export const SCALES = ['hours', 'day', 'week', 'two_weeks', 'month', 'quarter', 'year'] as const
export const CARD_PICTURES = ['none', 'cover', 'content', 'property'] as const
export const CARD_SIZES = ['small', 'medium', 'large'] as const
export const CALCULATION_FUNCTIONS = [
    'count',
    'count_values',
    'count_unique',
    'count_empty',
    'count_not_empty',
    'percent_empty',
    'percent_not_empty',
    'sum',
    'average',
    'median',
    'min',
    'max',
    'range',
    'earliest',
    'latest',
    'date_range',
    'checked',
    'unchecked',
    'percent_checked',
    'count_per_group',
    'percent_per_group',
] as const
export const CHART_TYPES = ['column', 'bar', 'line', 'donut', 'number'] as const
export const CHART_STACKS = ['normal', 'percent', 'side_by_side'] as const
export const CHART_SORTS = ['group', 'ascending', 'descending'] as const
/** How high a chart or a map is, or a row of a dashboard. */
export const VIEW_HEIGHTS = ['small', 'medium', 'large'] as const
/** Who can answer a form: whoever has its address, whoever has an account, or those who may see the database anyway. */
export const FORM_AUDIENCES = ['anyone', 'signed_in', 'members'] as const
/** What those who are signed in may do with their answer afterwards. */
export const RESPONDENT_ROLES = ['viewer', 'commenter', 'editor'] as const
/** What a rollup can make of the rows that a relation leads to. Counting for each group is only for views. */
export const ROLLUP_FUNCTIONS = ['show_original', 'show_unique', ...CALCULATION_FUNCTIONS] as const
/** How the page of a row shows a property. */
export const VISIBILITIES = ['shown', 'hidden_when_empty', 'hidden'] as const

/** What a property has as soon as a row is made of a template. */
export const TEMPLATE_FILLINGS = ['today', 'now', 'me'] as const

const numberFormatSchema = z.looseObject({
    unit: z.enum(NUMBER_UNITS).catch('plain'),
    decimals: z.number().nullish().catch(null),
    shape: z.enum(NUMBER_SHAPES).catch('number'),
    /** What a full bar or ring stands for. */
    full: z.number().nullish().catch(null),
    color: z.enum(OPTION_COLORS).nullish().catch(null),
})

const dateFormatSchema = z.looseObject({ day: z.enum(DAY_FORMATS).catch('full'), time: z.enum(TIME_FORMATS).catch('twelve_hours') })

/** How many properties can stand below the title. */
export const MAX_PINNED = 4
/** Where the other properties of a row are when it is open as a page. */
export const PROPERTY_PLACES = ['top', 'side'] as const

const pageLayoutSchema = z.object({
    pinned: z.array(z.string()).max(MAX_PINNED).readonly().catch([]),
    place: z.enum(PROPERTY_PLACES).catch('top'),
})

/** `relationId` leads from a row to its sprint. The others belong to the source of the sprints. */
const sprintsSchema = z.object({ relationId: z.string(), dateId: z.string(), statusId: z.string() })

/** A change replaces all of it, so what the app does not know is kept. */
const propertyConfigSchema = z.looseObject({
    number: numberFormatSchema.optional().catch(undefined),
    date: dateFormatSchema.optional().catch(undefined),
    /** What stands before the numbers, as in `TASK-12`. */
    prefix: z.string().optional().catch(undefined),
    isSingle: z.boolean().optional().catch(undefined),
    default: memoValueSchema.optional().catch(undefined),
    relation: z.looseObject({ sourceId: z.string() }).optional().catch(undefined),
    rollup: z
        .looseObject({ relationId: z.string(), propertyId: z.string(), function: z.enum(ROLLUP_FUNCTIONS) })
        .optional()
        .catch(undefined),
    /** What a press of the button does. */
    automationId: z.string().optional().catch(undefined),
    /** Names properties by their ids. */
    formula: z.looseObject({ expression: z.string() }).optional().catch(undefined),
})

const optionSchema = z.object({
    id: z.string(),
    name: z.string(),
    color: z.enum(OPTION_COLORS).nullable().catch(null),
    /** Only options of a status have this. */
    group: z.enum(STATUS_GROUPS).nullable().catch(null),
    position: z.string(),
})

const propertySchema = z.object({
    id: z.string(),
    name: z.string(),
    type: z.enum(PROPERTY_TYPES),
    config: propertyConfigSchema,
    description: z.string().nullable(),
    position: z.string(),
    /** The relation of another source that this one shows from the other side. */
    mirrorOf: z.string().nullable().default(null),
    /** Only the app sets this, for a property that it shows as the type of what it comes to. Nobody writes into it. */
    madeBy: z.enum(['rollup', 'formula']).optional(),
    /** Deleted ones can be brought back for a while. */
    deletedAt: z.string().nullable(),
    options: z.array(optionSchema).readonly(),
})

/** Properties of a type that the app does not know are left out. */
const propertiesSchema = z
    .array(propertySchema.nullable().catch(null))
    .transform((properties): readonly MemoProperty[] => properties.filter((property) => property !== null))

/** What the hub does with the rows that wait for one whose dates have changed. */
export const SHIFTS = ['never', 'when_overlapping', 'keep_gaps'] as const

/** `relationId` leads to the rows that have to be done before. */
const dependenciesSchema = z.object({
    relationId: z.string(),
    dateId: z.string(),
    shift: z.enum(SHIFTS).default('never'),
    skipsWeekends: z.boolean().default(false),
})

/** What makes the rows of a source tasks. With `personId` only the rows that name the user are theirs. */
const tasksSchema = z.object({ statusId: z.string(), dateId: z.string().nullish(), personId: z.string().nullish() })

/** A change replaces all of it, so what the app does not know is kept. */
const sourceSettingsSchema = z.looseObject({
    layout: z.record(z.string(), z.enum(VISIBILITIES).catch('shown')).catch({}),
    /** What the button for new rows begins with. */
    defaultTemplateId: z.string().optional().catch(undefined),
    /** What templates leave open until somebody makes a row of them, by template and property. */
    templates: z
        .record(z.string(), z.record(z.string(), z.enum(TEMPLATE_FILLINGS)))
        .optional()
        .catch(undefined),
    /** The relation that leads from a row to the one that it is a part of. */
    parentId: z.string().nullish().catch(undefined),
    dependencies: dependenciesSchema.nullish().catch(undefined),
    tasks: tasksSchema.nullish().catch(undefined),
    page: pageLayoutSchema.nullish().catch(undefined),
    sprints: sprintsSchema.nullish().catch(undefined),
})

export const memoSourceSchema = z.object({
    id: z.string(),
    databaseId: z.string(),
    title: z.string(),
    position: z.string(),
    settings: sourceSettingsSchema,
    /** Its rows are in the trash as well, and come back with it. */
    trashedAt: z.string().nullable(),
    properties: propertiesSchema,
})

const directionSchema = z.enum(['asc', 'desc']).default('asc')

/** Something that every page has, or a property. */
const rowSortSchema = z.union([
    z.object({ propertyId: z.string(), direction: directionSchema }),
    z.object({ field: z.enum(['editedAt', 'createdAt', 'title']), direction: directionSchema }),
])

export const memoRowFilterSchema = z.object({ match: z.enum(['all', 'any']).default('all'), conditions: z.array(z.unknown()).readonly() })

const shownPropertySchema = z.looseObject({
    propertyId: z.string(),
    isVisible: z.boolean().default(true),
    width: z.number().optional(),
    isWrapped: z.boolean().optional(),
})

const groupKeySchema = z.union([z.string(), z.number(), z.boolean(), z.null()])

const groupingSchema = z.looseObject({
    propertyId: z.string(),
    by: z.enum(GROUP_WAYS).default('value'),
    /** How many numbers go into one group. */
    size: z.number().positive().optional().catch(undefined),
    direction: directionSchema,
    /** Leaves out the options that no row has. */
    hidesEmpty: z.boolean().optional().catch(undefined),
    hidden: z.array(groupKeySchema).readonly().optional().catch(undefined),
})

const calculationSchema = z.object({ propertyId: z.string(), function: z.enum(CALCULATION_FUNCTIONS) })

const colorRuleSchema = z.looseObject({
    filter: memoRowFilterSchema,
    color: z.enum(OPTION_COLORS),
    /** Colors only this property. */
    propertyId: z.string().nullish(),
})

const cardSchema = z.looseObject({
    picture: z.enum(CARD_PICTURES).catch('none').default('none'),
    /** The property with the files, if that is where the picture comes from. */
    propertyId: z.string().nullish(),
    size: z.enum(CARD_SIZES).catch('medium').default('medium'),
    /** Shows the whole picture instead of filling the card with it. */
    isFitted: z.boolean().default(false),
    /** Whether the columns of a board have the colors of their options. */
    hasColoredColumns: z.boolean().default(false),
})

/** What a chart shows beside its values, such as a goal. */
const referenceLineSchema = z.object({
    value: z.number(),
    label: z.string().default(''),
    color: z.enum(OPTION_COLORS).nullish().catch(null),
})

/** The groups of the view are the bars, the points or the slices, and the groups inside of them are the colors. */
export const chartSchema = z.looseObject({
    type: z.enum(CHART_TYPES).catch('column').default('column'),
    /** How high something is. Without this it is the number of rows. */
    value: calculationSchema.nullish().catch(null),
    stack: z.enum(CHART_STACKS).catch('normal').default('normal'),
    sort: z.enum(CHART_SORTS).catch('group').default('group'),
    height: z.enum(VIEW_HEIGHTS).catch('medium').default('medium'),
    /** Whether every group also has what came before it. */
    isCumulative: z.boolean().default(false),
    isSmooth: z.boolean().default(false),
    isFilled: z.boolean().default(false),
    hidesZero: z.boolean().default(false),
    hasLegend: z.boolean().default(true),
    hasLabels: z.boolean().default(false),
    hasGrid: z.boolean().default(true),
    color: z.enum(OPTION_COLORS).nullish().catch(null),
    groupLabel: z.string().default(''),
    valueLabel: z.string().default(''),
    min: z.number().nullish().catch(null),
    max: z.number().nullish().catch(null),
    lines: z.array(referenceLineSchema).readonly().catch([]).default([]),
    caption: z.string().default(''),
})

/** Where the rows of a view are. */
const mapSchema = z.object({ propertyId: z.string(), height: z.enum(VIEW_HEIGHTS).catch('medium').default('medium') })

/** Several views at once. Each of them belongs to the dashboard and names it as its block. */
const dashboardSchema = z.object({
    rows: z
        .array(
            z.object({
                height: z.enum(VIEW_HEIGHTS).catch('medium').default('medium'),
                widgets: z.array(z.object({ viewId: z.string(), width: z.number().int().positive() })).readonly(),
            }),
        )
        .readonly()
        .default([]),
    /** What has to be true in every view of a source. */
    filters: z
        .array(z.object({ sourceId: z.string(), filter: memoRowFilterSchema }))
        .readonly()
        .default([]),
})

/** How a question of a form looks, and when it is there. */
export const questionShapeSchema = z.object({
    isRequired: z.boolean().default(false),
    isLong: z.boolean().default(false),
    isDropdown: z.boolean().default(false),
    maxChoices: z.number().int().positive().nullish(),
    /** One of these answers to a question before: the ids of options, or `true` and `false`. */
    shownIf: z.object({ propertyId: z.string(), anyOf: z.array(z.string()).readonly() }).nullish(),
})

/** Without a text of its own a question has the name of its property. */
const formQuestionSchema = questionShapeSchema.extend({ propertyId: z.string(), text: z.string().optional(), description: z.string().optional() })

/** Asks somebody else for a row. */
export const formSchema = z.looseObject({
    isOpen: z.boolean().default(false),
    closesAt: z.string().nullish(),
    audience: z.enum(FORM_AUDIENCES).catch('anyone').default('anyone'),
    title: z.string().default(''),
    description: z.string().default(''),
    questions: z.array(formQuestionSchema).readonly().default([]),
    submitLabel: z.string().default(''),
    doneTitle: z.string().default(''),
    doneText: z.string().default(''),
    isAnonymous: z.boolean().default(false),
    /** Without this they do not see it again. */
    respondentRole: z.enum(RESPONDENT_ROLES).nullish(),
})

/** A change replaces all of it, so what the app does not know is kept. */
const viewConfigSchema = z.looseObject({
    filter: memoRowFilterSchema.optional().catch(undefined),
    sorts: z.array(rowSortSchema).readonly().optional().catch(undefined),
    /** In their order. Those that are missing here come after them and are hidden, unless none is here. */
    properties: z.array(shownPropertySchema).readonly().optional().catch(undefined),
    group: groupingSchema.optional().catch(undefined),
    /** The groups inside of the groups. */
    subgroup: groupingSchema.optional().catch(undefined),
    calculations: z.array(calculationSchema).readonly().optional().catch(undefined),
    /** The first one that a row fits decides. */
    colors: z.array(colorRuleSchema).readonly().optional().catch(undefined),
    /** Where calendars and timelines put a row. */
    datePropertyId: z.string().optional().catch(undefined),
    /** Where a bar ends, if the dates have no end of their own. */
    endPropertyId: z.string().optional().catch(undefined),
    scale: z.enum(SCALES).optional().catch(undefined),
    hasTable: z.boolean().optional().catch(undefined),
    card: cardSchema.optional().catch(undefined),
    chart: chartSchema.optional().catch(undefined),
    map: mapSchema.optional().catch(undefined),
    dashboard: dashboardSchema.optional().catch(undefined),
    form: formSchema.optional().catch(undefined),
})

/** What the user has chosen only for themselves. It takes the place of what the view says. */
const viewPreferenceSchema = z.object({
    filter: memoRowFilterSchema.optional().catch(undefined),
    sorts: z.array(rowSortSchema).readonly().optional().catch(undefined),
})

export const memoViewSchema = z.object({
    id: z.string(),
    /** The database, or the page with the view in its text. */
    pageId: z.string(),
    sourceId: z.string().nullable(),
    blockId: z.string().nullable(),
    name: z.string(),
    type: z.enum(VIEW_TYPES).catch('table'),
    config: viewConfigSchema,
    position: z.string(),
    preference: viewPreferenceSchema.nullish().transform((preference) => preference ?? null),
})

export type MemoOption = z.output<typeof optionSchema>
export type MemoProperty = z.output<typeof propertySchema>
export type MemoPropertyConfig = z.output<typeof propertyConfigSchema>
export type MemoNumberFormat = z.output<typeof numberFormatSchema>
export type MemoDateFormat = z.output<typeof dateFormatSchema>
export type MemoSource = z.output<typeof memoSourceSchema>
export type MemoView = z.output<typeof memoViewSchema>
export type MemoViewConfig = z.output<typeof viewConfigSchema>
export type MemoViewPreference = NonNullable<MemoView['preference']>
export type ShownProperty = z.output<typeof shownPropertySchema>
export type MemoRowSort = z.output<typeof rowSortSchema>
export type MemoRowFilter = z.output<typeof memoRowFilterSchema>
export type SortDirection = z.output<typeof directionSchema>
export type MemoGrouping = z.output<typeof groupingSchema>
export type MemoGroupKey = z.output<typeof groupKeySchema>
export type MemoGroupWay = (typeof GROUP_WAYS)[number]
export type MemoCalculation = z.output<typeof calculationSchema>
export type CalculationFunction = (typeof CALCULATION_FUNCTIONS)[number]
export type RollupFunction = (typeof ROLLUP_FUNCTIONS)[number]
export type MemoColorRule = z.output<typeof colorRuleSchema>
export type MemoCard = z.output<typeof cardSchema>
export type MemoChart = z.output<typeof chartSchema>
export type MemoDashboard = z.output<typeof dashboardSchema>
export type MemoForm = z.output<typeof formSchema>
export type FormQuestion = z.output<typeof formQuestionSchema>
export type FormAudience = (typeof FORM_AUDIENCES)[number]
export type RespondentRole = (typeof RESPONDENT_ROLES)[number]
export type ChartLine = z.output<typeof referenceLineSchema>
export type ChartType = (typeof CHART_TYPES)[number]
export type MemoScale = (typeof SCALES)[number]
export type OptionColor = (typeof OPTION_COLORS)[number]
export type StatusGroup = (typeof STATUS_GROUPS)[number]
export type PropertyType = (typeof PROPERTY_TYPES)[number]
export type SourceDependencies = z.output<typeof dependenciesSchema>
export type SourceTasks = z.output<typeof tasksSchema>
export type SourcePageLayout = z.output<typeof pageLayoutSchema>
export type SourceSprints = z.output<typeof sprintsSchema>
export type PropertyPlace = (typeof PROPERTY_PLACES)[number]
export type TemplateFilling = (typeof TEMPLATE_FILLINGS)[number]
export type PropertyVisibility = (typeof VISIBILITIES)[number]
export type SourceViewType = (typeof SOURCE_VIEW_TYPES)[number]
export type ViewType = (typeof VIEW_TYPES)[number]
