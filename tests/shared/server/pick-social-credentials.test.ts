import { describe, expect, test } from 'bun:test'
import { pickSocialCredentials } from '@shared/server/pick-social-credentials'

const GITHUB = { clientId: 'github-id', clientSecret: 'github-secret' }
const NAVER = { clientId: 'naver-id', clientSecret: 'naver-secret' }

describe('pickSocialCredentials', () => {
    test('아이디와 비밀 값이 모두 있는 제공자만 고른다', () => {
        expect(pickSocialCredentials({})).toEqual({})
        expect(pickSocialCredentials({ github: { clientId: 'id' }, naver: { clientSecret: 'secret' } })).toEqual({})
        expect(pickSocialCredentials({ github: { clientId: 'id', clientSecret: '' }, naver: NAVER })).toEqual({ naver: NAVER })
    })

    test('제공자를 따로 켠다', () => {
        expect(pickSocialCredentials({ github: GITHUB, naver: {} })).toEqual({ github: GITHUB })
        expect(pickSocialCredentials({ github: {}, naver: NAVER })).toEqual({ naver: NAVER })
    })

    test('넘긴 순서와 관계없이 github, naver 순서다', () => {
        expect(Object.keys(pickSocialCredentials({ naver: NAVER, github: GITHUB }))).toEqual(['github', 'naver'])
    })
})
