export const REPORT_KIND_OPTIONS = [
    { value: 'daily', label: '일일' },
    { value: 'weekly', label: '주간' },
] as const

export type ReportKind = (typeof REPORT_KIND_OPTIONS)[number]['value']

export const DEFAULT_REPORT_KIND: ReportKind = 'daily'

export const isReportKind = (value: string): value is ReportKind => REPORT_KIND_OPTIONS.some((option) => option.value === value)
