const HIGHEST_RANGE = { max: 45, label: '41–45', markerClassName: 'bg-success' }

const NUMBER_RANGES = [
    { max: 10, label: '1–10', markerClassName: 'bg-warning' },
    { max: 20, label: '11–20', markerClassName: 'bg-info' },
    { max: 30, label: '21–30', markerClassName: 'bg-destructive' },
    { max: 40, label: '31–40', markerClassName: 'bg-muted-foreground' },
]

export const getNumberRange = (number: number) => NUMBER_RANGES.find(({ max }) => number <= max) ?? HIGHEST_RANGE
