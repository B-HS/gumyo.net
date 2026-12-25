export const AIRPORTS = {
    ICN: { name: '인천', city: '서울', lat: 37.4602, lng: 126.4407 },
    GMP: { name: '김포', city: '서울', lat: 37.5583, lng: 126.7906 },
    PUS: { name: '김해', city: '부산', lat: 35.1795, lng: 128.9382 },
    CJU: { name: '제주', city: '제주', lat: 33.5113, lng: 126.493 },
    KIX: { name: '칸사이', city: '오사카', lat: 34.4347, lng: 135.2441 },
    ITM: { name: '이타미', city: '오사카', lat: 34.7855, lng: 135.4381 },
    NRT: { name: '나리타', city: '도쿄', lat: 35.772, lng: 140.3929 },
    HND: { name: '하네다', city: '도쿄', lat: 35.5494, lng: 139.7798 },
    FUK: { name: '후쿠오카', city: '후쿠오카', lat: 33.5859, lng: 130.451 },
    CTS: { name: '신치토세', city: '삿포로', lat: 42.7752, lng: 141.6923 },
    NGO: { name: '주부', city: '나고야', lat: 34.8584, lng: 136.8054 },
    OKA: { name: '나하', city: '오키나와', lat: 26.1958, lng: 127.6459 },
    TPE: { name: '타오위안', city: '타이베이', lat: 25.0797, lng: 121.2342 },
    HKG: { name: '홍콩', city: '홍콩', lat: 22.308, lng: 113.9185 },
    SIN: { name: '창이', city: '싱가포르', lat: 1.3644, lng: 103.9915 },
    BKK: { name: '수완나품', city: '방콕', lat: 13.69, lng: 100.7501 },
    DAD: { name: '다낭', city: '다낭', lat: 16.0439, lng: 108.1994 },
    SGN: { name: '떤선녓', city: '호찌민', lat: 10.8188, lng: 106.652 },
    HAN: { name: '노이바이', city: '하노이', lat: 21.2212, lng: 105.8072 },
    MNL: { name: '니노이 아키노', city: '마닐라', lat: 14.5086, lng: 121.0198 },
    CEB: { name: '막탄세부', city: '세부', lat: 10.3075, lng: 123.9794 },
    DPS: { name: '응우라라이', city: '발리', lat: -8.7482, lng: 115.1672 },
    KUL: { name: '쿠알라룸푸르', city: '쿠알라룸푸르', lat: 2.7456, lng: 101.7099 },
    PEK: { name: '서우두', city: '베이징', lat: 40.0799, lng: 116.6031 },
    PVG: { name: '푸둥', city: '상하이', lat: 31.1443, lng: 121.8083 },
    SYD: { name: '시드니', city: '시드니', lat: -33.9399, lng: 151.1753 },
    MEL: { name: '멜버른', city: '멜버른', lat: -37.669, lng: 144.841 },
    LAX: { name: '로스앤젤레스', city: '로스앤젤레스', lat: 33.9416, lng: -118.4085 },
    SFO: { name: '샌프란시스코', city: '샌프란시스코', lat: 37.6213, lng: -122.379 },
    SEA: { name: '시애틀', city: '시애틀', lat: 47.4502, lng: -122.3088 },
    JFK: { name: '존 F. 케네디', city: '뉴욕', lat: 40.6413, lng: -73.7781 },
    YVR: { name: '밴쿠버', city: '밴쿠버', lat: 49.1967, lng: -123.1815 },
    HNL: { name: '호놀룰루', city: '하와이', lat: 21.3187, lng: -157.9224 },
    GUM: { name: '괌', city: '괌', lat: 13.4834, lng: 144.796 },
    LHR: { name: '히스로', city: '런던', lat: 51.47, lng: -0.4543 },
    CDG: { name: '샤를 드골', city: '파리', lat: 49.0097, lng: 2.5479 },
    FRA: { name: '프랑크푸르트', city: '프랑크푸르트', lat: 50.0379, lng: 8.5622 },
    AMS: { name: '스히폴', city: '암스테르담', lat: 52.3105, lng: 4.7683 },
    FCO: { name: '피우미치노', city: '로마', lat: 41.8003, lng: 12.2389 },
    BCN: { name: '엘프라트', city: '바르셀로나', lat: 41.2974, lng: 2.0833 },
    IST: { name: '이스탄불', city: '이스탄불', lat: 41.2753, lng: 28.7519 },
    DXB: { name: '두바이', city: '두바이', lat: 25.2532, lng: 55.3657 },
    DOH: { name: '하마드', city: '도하', lat: 25.2731, lng: 51.6081 },
} as const

export type AirportCode = keyof typeof AIRPORTS

export const isAirportCode = (code: string): code is AirportCode => Object.hasOwn(AIRPORTS, code)

export const AIRPORT_CODES = Object.keys(AIRPORTS).filter(isAirportCode)

export const asAirportCode = (code: string | null) => (code !== null && isAirportCode(code) ? code : null)
