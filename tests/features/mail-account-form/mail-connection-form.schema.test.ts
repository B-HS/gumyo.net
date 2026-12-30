import { expect, test } from 'bun:test'
import { MAIL_ACCOUNT_FORM_LABELS } from '@features/gumyo/mail-account/mail-account-form-labels.constant'
import {
    type MailConnectionFormValues,
    createMailConnectionFormSchema,
    toMailServerValues,
    toNewMailAccount,
} from '@features/mail-account-form/mail-connection-form.schema'

const SERVERS = { imap: { host: null, port: 993, tls: true }, smtp: { host: null, port: 587, tls: true } }
const VALUES: MailConnectionFormValues = {
    provider: 'naver',
    email: 'user@example.com',
    displayName: '',
    username: '',
    password: 'test-password',
    ...toMailServerValues(SERVERS),
}
const HOSTS = { imapHost: 'imap.example.com', smtpHost: 'smtp.example.com' }

const listInvalidNames = (changes: Partial<MailConnectionFormValues>) => {
    const { error } = createMailConnectionFormSchema(MAIL_ACCOUNT_FORM_LABELS.invalid).safeParse({ ...VALUES, ...changes })
    return (error?.issues ?? []).map(({ path }) => path.join('.')).toSorted()
}

test('제공자마다 필요한 칸만 요구한다', () => {
    expect(listInvalidNames({})).toEqual([])
    expect(listInvalidNames({ provider: 'daum', imapPort: '없음' })).toEqual([])
    expect(listInvalidNames({ provider: 'imap' })).toEqual(['imapHost', 'smtpHost'])
    expect(listInvalidNames({ provider: 'imap', ...HOSTS })).toEqual([])
})

test('빈 칸과 틀린 서버를 한 번에 알린다', () => {
    expect(listInvalidNames({ provider: 'imap', email: '주소 아님', password: '' })).toEqual(['email', 'imapHost', 'password', 'smtpHost'])
})

test.each(['', '0', '65536', '99.5', '-1'])('포트 %p 는 쓸 수 없다', (port) => {
    expect(listInvalidNames({ provider: 'imap', ...HOSTS, imapPort: port })).toEqual(['imapPort'])
})

test('길이의 끝까지 쓸 수 있고 한 글자를 넘으면 거절한다', () => {
    expect(listInvalidNames({ provider: 'imap', ...HOSTS, smtpPort: '65535', password: 'a'.repeat(256), displayName: 'a'.repeat(100) })).toEqual([])
    expect(listInvalidNames({ password: 'a'.repeat(257), displayName: 'a'.repeat(101) })).toEqual(['displayName', 'password'])
})

test('비운 칸은 보내지 않고 서버는 직접 입력할 때만 보낸다', () => {
    expect(JSON.parse(JSON.stringify(toNewMailAccount({ ...VALUES, ...HOSTS })))).toEqual({
        provider: 'naver',
        email: VALUES.email,
        credentials: { password: VALUES.password },
    })
    expect(toNewMailAccount({ ...VALUES, ...HOSTS, provider: 'imap', smtpTls: false })).toMatchObject({
        ...HOSTS,
        imapPort: 993,
        imapTls: true,
        smtpPort: 587,
        smtpTls: false,
    })
})
