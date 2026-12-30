/** How much of the first unit of its kind one of it is. A temperature also begins elsewhere. */
export type Unit = { kind: string; factor: number; offset?: number; label: string }

export type CurrencyCode = string

/** Each kind with its units: the names that people write, the first of them as the answer shows it, and the size. */
const UNITS_BY_KIND: Readonly<Record<string, readonly (readonly [names: string, factor: number, offset?: number])[]>> = {
    length: [
        ['m meter meters metre metres 미터 メートル', 1],
        ['km kilometer kilometers kilometre kilometres 킬로미터 キロ', 1000],
        ['cm centimeter centimeters 센티미터 센티 センチ', 0.01],
        ['mm millimeter millimeters 밀리미터 ミリ', 0.001],
        ['in inch inches 인치 インチ', 0.0254],
        ['ft foot feet 피트 フィート', 0.3048],
        ['yd yard yards 야드 ヤード', 0.9144],
        ['mi mile miles 마일 マイル', 1609.344],
    ],
    mass: [
        ['g gram grams 그램 グラム', 1],
        ['kg kilogram kilograms 킬로그램 킬로 キログラム', 1000],
        ['mg milligram milligrams 밀리그램 ミリグラム', 0.001],
        ['t ton tons tonne tonnes 톤 トン', 1_000_000],
        ['oz ounce ounces 온스 オンス', 28.349523125],
        ['lb lbs pound pounds 파운드 ポンド', 453.59237],
        ['근', 600],
    ],
    volume: [
        ['L l liter liters litre litres 리터 リットル', 1],
        ['mL ml milliliter milliliters 밀리리터 ミリリットル', 0.001],
        ['cup cups 컵 カップ', 0.2365882365],
        ['tbsp tablespoon tablespoons 큰술 大さじ', 0.01478676478125],
        ['tsp teaspoon teaspoons 작은술 小さじ', 0.00492892159375],
        ['gal gallon gallons 갤런 ガロン', 3.785411784],
    ],
    area: [
        ['m² m2 sqm 제곱미터 平方メートル', 1],
        ['km² km2 제곱킬로미터', 1_000_000],
        ['ha hectare hectares 헥타르 ヘクタール', 10_000],
        ['평 坪', 400 / 121],
        ['ft² ft2 sqft', 0.09290304],
        ['acre acres 에이커 エーカー', 4046.8564224],
    ],
    temperature: [
        ['°C celsius 섭씨 摂氏', 1, 0],
        ['°F fahrenheit 화씨 華氏', 5 / 9, 32],
        ['K kelvin 켈빈 ケルビン', 1, 273.15],
    ],
    time: [
        ['s sec second seconds 초 秒', 1],
        ['min minute minutes 분 分', 60],
        ['h hr hour hours 시간 時間', 3600],
        ['day days 일 日', 86_400],
        ['week weeks 주 週', 604_800],
    ],
    speed: [
        ['km/h kph 시속', 1],
        ['m/s 초속', 3.6],
        ['mph', 1.609344],
        ['knot knots kn 노트 ノット', 1.852],
    ],
    data: [
        ['MB megabyte megabytes 메가바이트 메가', 1_000_000],
        ['B byte bytes 바이트', 1],
        ['KB kB kilobyte kilobytes 킬로바이트', 1000],
        ['GB gigabyte gigabytes 기가바이트 기가', 1_000_000_000],
        ['TB terabyte terabytes 테라바이트 테라', 1_000_000_000_000],
        ['KiB', 1024],
        ['MiB', 1_048_576],
        ['GiB', 1_073_741_824],
        ['TiB', 1_099_511_627_776],
    ],
}

const UNIT_ENTRIES = Object.entries(UNITS_BY_KIND).flatMap(([kind, units]) =>
    units.flatMap(([names, factor, offset]) => {
        const all = names.split(' ')
        return all.map((name): readonly [string, Unit] => [name, { kind, factor, offset, label: all[0] ?? name }])
    }),
)

/** `MB` and `mb` differ, so the name is first looked for as it is written. */
const UNITS = new Map(UNIT_ENTRIES)
const UNITS_IN_ANY_CASE = new Map(UNIT_ENTRIES.toReversed().map(([name, unit]) => [name.toLowerCase(), unit]))

/** The names that people have for money beside its code. */
const CURRENCY_NAMES: Readonly<Record<string, CurrencyCode>> = {
    '$': 'USD',
    '달러': 'USD',
    '불': 'USD',
    'dollar': 'USD',
    'dollars': 'USD',
    'ドル': 'USD',
    '₩': 'KRW',
    '원': 'KRW',
    'won': 'KRW',
    'ウォン': 'KRW',
    '¥': 'JPY',
    '엔': 'JPY',
    'yen': 'JPY',
    '円': 'JPY',
    '€': 'EUR',
    '유로': 'EUR',
    'euro': 'EUR',
    'euros': 'EUR',
    'ユーロ': 'EUR',
    '£': 'GBP',
    '위안': 'CNY',
    'yuan': 'CNY',
    '元': 'CNY',
}
const CURRENCY_CODE = /^[a-z]{3}$/i
/** Those that people write in memos. Another word of three letters is more likely a name than money. */
const CURRENCY_CODES: readonly CurrencyCode[] =
    'USD KRW JPY EUR GBP CNY AUD BRL CAD CHF CZK DKK HKD HUF IDR ILS INR ISK MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY TWD VND ZAR'.split(' ')

export const findUnit = (name: string): Unit | null => UNITS.get(name) ?? UNITS_IN_ANY_CASE.get(name.toLowerCase()) ?? null

export const findCurrency = (name: string): CurrencyCode | null => {
    const named = CURRENCY_NAMES[name.toLowerCase()]
    if (named !== undefined) return named
    const code = name.toUpperCase()
    return CURRENCY_CODE.test(name) && CURRENCY_CODES.includes(code) ? code : null
}

/** `null` where one is a length and the other a weight. */
export const convertUnit = (value: number, from: Unit, to: Unit) => {
    if (from.kind !== to.kind) return null
    if (from.offset === undefined || to.offset === undefined) return (value * from.factor) / to.factor
    return ((value - from.offset) * from.factor) / to.factor + to.offset
}
