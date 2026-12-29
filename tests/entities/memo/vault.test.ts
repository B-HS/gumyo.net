import { describe, expect, test } from 'bun:test'
import { createVault } from '@entities/memo/vault/create-vault'
import { sealContent, unsealContent } from '@entities/memo/vault/sealed-content'
import { createDerivation, createKey, createRecoveryCode, readRecoveryCode, seal, unseal } from '@entities/memo/vault/vault-crypto'
import type { VaultKey } from '@entities/memo/vault/vault.schema'
import { createFakeVaultApi } from '@tests/support/fake-vault-api'

const PASSWORD = '긴 비밀번호 하나'
const NEXT_PASSWORD = '더 긴 비밀번호 둘'
const PAGE_USAGES = ['encrypt', 'decrypt'] as const
const MIN_ITERATIONS = 600_000

const setUp = () => {
    const fake = createFakeVaultApi()
    const device: { keys: readonly VaultKey[] | null } = { keys: null }
    const createTab = () =>
        createVault({
            api: fake.api,
            readStored: async () => device.keys,
            writeStored: async (keys) => {
                device.keys = keys
            },
            onChange: () => undefined,
        })
    return { ...fake, device, createTab }
}

const setUpWithVault = async (hint = '') => {
    const setting = setUp()
    const vault = setting.createTab()
    const { recoveryCode, commit } = await vault.create(PASSWORD, hint)
    await commit()
    return { ...setting, vault, recoveryCode }
}

describe('암호화', () => {
    test('같은 열쇠와 같은 메모로만 풀린다', async () => {
        const key = await createKey(PAGE_USAGES)
        const other = await createKey(PAGE_USAGES)
        const sealed = await seal(key, new TextEncoder().encode('비밀'), 'plan')

        expect(new TextDecoder().decode(await unseal(key, sealed, 'plan'))).toBe('비밀')
        expect(unseal(other, sealed, 'plan')).rejects.toThrow()
        expect(unseal(key, sealed, 'diary')).rejects.toThrow()
        expect(unseal(key, sealed.with(20, (sealed[20] ?? 0) ^ 1), 'plan')).rejects.toThrow()
    })

    test('같은 글도 매번 다르게 적힌다', async () => {
        const key = await createKey(PAGE_USAGES)
        const text = new TextEncoder().encode('비밀')
        expect(await seal(key, text, 'plan')).not.toEqual(await seal(key, text, 'plan'))
    })

    test('글과 함께 첨부의 이름을 넣고 그대로 꺼낸다', async () => {
        const key = await createKey(PAGE_USAGES)
        const info = { kind: 'image' as const, name: '여권.png', mimeType: 'image/png', sizeBytes: 9, width: 3, height: 2, durationMs: null }
        const content = { schemaVersion: 1, files: { photo: info }, update: new Uint8Array([1, 2, 3]) }
        const sealed = await sealContent(key, 'plan', content)

        expect(Buffer.from(sealed).includes('여권')).toBe(false)
        expect(await unsealContent(key, 'plan', sealed)).toEqual(content)
    })

    test('비밀번호의 계산은 hub 가 받는 횟수보다 적지 않다', async () => {
        const { algorithm, iterations } = await createDerivation()
        expect(algorithm).toBe('PBKDF2-SHA256')
        expect(iterations).toBeGreaterThanOrEqual(MIN_ITERATIONS)
    })
})

describe('복구 키', () => {
    test('여덟 묶음이고 매번 다르다', () => {
        expect(createRecoveryCode()).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/)
        expect(createRecoveryCode()).not.toBe(createRecoveryCode())
    })

    test('소문자, 빈칸, 헷갈리는 글자로 적어도 읽는다', () => {
        expect(readRecoveryCode(' ab0o 1il1 0000-0000 00000000 00000000 ')).toBe('AB00-1111-0000-0000-0000-0000-0000-0000')
    })

    test.each(['', '0000', '0000-0000-0000-0000-0000-0000-0000-000U'])('복구 키가 아닌 것은 읽지 않는다: %s', (text) => {
        expect(readRecoveryCode(text)).toBeNull()
    })
})

describe('메모의 열쇠', () => {
    test('복구 키를 저장하기 전에는 아무것도 보내지 않는다', async () => {
        const { createTab, keys } = setUp()
        const vault = createTab()
        const { commit } = await vault.create(PASSWORD, '')
        expect(keys.size).toBe(0)
        expect(vault.canLock()).toBe(false)

        await commit()
        expect(keys.size).toBe(1)
        expect(vault.canLock()).toBe(true)
    })

    test('hub 와 기기에는 비밀번호도 복구 키도 없다', async () => {
        const { keys, device, recoveryCode } = await setUpWithVault('강아지')
        const kept = JSON.stringify([[...keys.values()], device.keys])
        expect(kept).toContain('강아지')
        expect(kept).not.toContain(PASSWORD)
        expect(kept).not.toContain(recoveryCode)
        expect(kept).not.toContain(recoveryCode.replaceAll('-', ''))
    })

    test('다른 탭은 비밀번호로도, 복구 키로도 열고, 틀리면 열지 않는다', async () => {
        const { createTab, recoveryCode } = await setUpWithVault()
        const vault = createTab()
        await vault.load()

        expect(await vault.open('틀린 비밀번호 하나')).toBe(false)
        expect(await vault.recover('0000-0000-0000-0000-0000-0000-0000-0000')).toBe(false)
        expect(vault.getState().openIds.size).toBe(0)
        expect(await vault.recover(recoveryCode.toLowerCase())).toBe(true)
        vault.close()
        expect(vault.getState().openIds.size).toBe(0)
        expect(await vault.open(PASSWORD)).toBe(true)
        expect(vault.getState().openIds.size).toBe(1)
    })

    test('인터넷이 없어도 기기에 있는 것으로 연다', async () => {
        const { createTab, hub } = await setUpWithVault()
        hub.isOffline = true
        const vault = createTab()
        expect(vault.load()).rejects.toThrow('NETWORK')
        await Bun.sleep(1)
        expect(await vault.open(PASSWORD)).toBe(true)
    })

    test('비밀번호를 바꿔도 전에 잠근 메모가 열리고, 복구 키는 그대로다', async () => {
        const { vault, createTab, recoveryCode } = await setUpWithVault()
        const page = await vault.createPageKey('plan')
        const sealed = await seal(page!.key, new TextEncoder().encode('비밀'), 'plan')

        expect(await vault.changePassword({ password: '틀린 비밀번호 하나' }, NEXT_PASSWORD, '')).toBe(false)
        expect(await vault.changePassword({ password: PASSWORD }, NEXT_PASSWORD, '새 힌트')).toBe(true)

        const other = createTab()
        await other.load()
        expect(await other.open(PASSWORD)).toBe(false)
        expect(await other.open(NEXT_PASSWORD)).toBe(true)
        const key = await other.openPageKey(page!.encryption, 'plan')
        expect(new TextDecoder().decode(await unseal(key, sealed, 'plan'))).toBe('비밀')
        expect(other.getState().keys?.[0]).toMatchObject({ hint: '새 힌트', revision: 2 })
        expect(await other.changePassword({ recoveryCode }, PASSWORD, '')).toBe(true)
    })

    test('재설정하면 앞의 메모는 옛 비밀번호로만 열리고, 둘 다 열리면 새 열쇠로 옮긴다', async () => {
        const { vault, createTab } = await setUpWithVault()
        const page = await vault.createPageKey('plan')
        await (await vault.reset(NEXT_PASSWORD, '')).commit()

        const other = createTab()
        await other.load()
        const [current, former] = other.getState().keys ?? []
        expect(await other.open(NEXT_PASSWORD)).toBe(true)
        expect(other.isOpen(former!.id)).toBe(false)
        expect(await other.renewEncryption(page!.encryption, 'plan')).toEqual(page!.encryption)

        expect(await other.open(PASSWORD)).toBe(true)
        const renewed = await other.renewEncryption(page!.encryption, 'plan')
        expect(renewed.keyId).toBe(current!.id)
        const sealed = await seal(page!.key, new TextEncoder().encode('비밀'), 'plan')
        expect(await unseal(await other.openPageKey(renewed, 'plan'), sealed, 'plan')).toHaveLength(6)
    })
})
