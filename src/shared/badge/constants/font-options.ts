type LocalFont = {
    name: string
    weights: readonly number[]
}

export const FONT_WEIGHTS: readonly number[] = [100, 200, 300, 400, 500, 600, 700, 800, 900]

export const LOCAL_FONTS: readonly LocalFont[] = [
    { name: 'Inter', weights: FONT_WEIGHTS },
    { name: 'Noto Sans KR', weights: FONT_WEIGHTS },
    { name: 'JetBrains Mono', weights: [100, 200, 300, 400, 500, 600, 700, 800] },
    { name: 'Pretendard', weights: FONT_WEIGHTS },
]
