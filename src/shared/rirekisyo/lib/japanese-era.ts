const ERAS = [
    { name: '令和', firstYear: 2019, start: new Date(2019, 4, 1) },
    { name: '平成', firstYear: 1989, start: new Date(1989, 0, 8) },
    { name: '昭和', firstYear: 1926, start: new Date(1926, 11, 25) },
    { name: '大正', firstYear: 1912, start: new Date(1912, 6, 30) },
    { name: '明治', firstYear: 1868, start: new Date(1868, 0, 25) },
] as const

const ERA_YEAR_PATTERN = /(明治|大正|昭和|平成|令和)\s*(\d+)/

const toTwoDigits = (value: string) => String(Number(value)).padStart(2, '0')

/** Writes a date as the texts that a document stores, such as `令和8`, `3` and `11`. */
export const toJapaneseEraDate = (date: Date) => {
    const year = date.getFullYear()
    const era = ERAS.find(({ start }) => date >= start)

    return {
        eraYear: era === undefined ? String(year) : `${era.name}${year - era.firstYear + 1}`,
        month: String(date.getMonth() + 1),
        day: String(date.getDate()),
    }
}

/** Reads the western year of a text such as `平成6`. Any other text gives `null`. */
export const toWesternYear = (eraYear: string) => {
    const [, name, count] = ERA_YEAR_PATTERN.exec(eraYear) ?? []
    const era = ERAS.find((item) => item.name === name)
    return era === undefined ? null : era.firstYear + Number(count) - 1
}

export const getAge = (birthday: Date, today = new Date()) => {
    const months = today.getMonth() - birthday.getMonth()
    const isBeforeBirthday = months < 0 || (months === 0 && today.getDate() < birthday.getDate())
    return today.getFullYear() - birthday.getFullYear() - (isBeforeBirthday ? 1 : 0)
}

/** Counts the age from the stored texts of a birthday, or gives `null` when they are not a date. */
export const getAgeFromEraDate = (eraYear: string, month: string, day: string, today?: Date) => {
    const year = toWesternYear(eraYear)
    if (year === null || month === '' || day === '') return null

    const birthday = new Date(year, Number(month) - 1, Number(day))
    return Number.isNaN(birthday.getTime()) ? null : getAge(birthday, today)
}

/** Turns the stored texts of a date into the value of a date input, or gives `null` without an era year. */
export const toDateInputValue = (eraYear: string, month: string, day: string) => {
    const year = toWesternYear(eraYear)
    return year === null ? null : `${year}-${toTwoDigits(month)}-${toTwoDigits(day)}`
}
