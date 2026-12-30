import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import { MAILBOX_ACCOUNT_LIMIT } from '@entities/mailbox/mailbox-connection.schema'
import { MAIL_PROVIDER_LABEL } from '@features/gumyo/mail-account/mail-provider.constant'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'

/** Texts of the forms that connect a mail account. */
export const MAIL_ACCOUNT_FORM_LABELS: MailAccountFormLabels = {
    service: '메일 서비스',
    provider: MAIL_PROVIDER_LABEL,
    unavailable: (names) => `아직 설정되지 않아 연결할 수 없습니다: ${names}`,
    field: {
        email: '이메일',
        displayName: '표시 이름',
        username: '사용자 이름',
        password: '비밀번호',
        host: '주소',
        port: '포트',
        tls: 'TLS 로 연결',
    },
    server: { imap: '받는 서버(IMAP)', smtp: '보내는 서버(SMTP)' },
    optional: '선택',
    usernameHint: '비우면 이메일을 씁니다.',
    passwordHint: '메일 설정에서 IMAP 사용을 켜야 합니다. 2단계 인증을 쓰면 앱 비밀번호를 입력하세요.',
    tlsOffHint: '비밀번호가 암호화되지 않은 채 전송될 수 있습니다.',
    showPassword: '비밀번호 보기',
    hidePassword: '비밀번호 숨기기',
    test: '연결 확인',
    testing: '확인하는 중',
    testHint: '연결을 확인한 뒤 저장할 수 있습니다.',
    result: { title: '연결 확인 결과', imap: '받기', smtp: '보내기', success: '성공', failure: '실패' },
    submit: '연결',
    submitting: '연결하는 중',
    cancel: '취소',
    invalid: {
        email: '이메일 주소를 입력하세요.',
        password: '비밀번호를 입력하세요.',
        host: '서버 주소를 입력하세요.',
        port: `포트는 1부터 ${MAILBOX_ACCOUNT_LIMIT.PORT}까지의 숫자입니다.`,
        tooLong: (max) => `${max}자까지 쓸 수 있습니다.`,
    },
    refused: {
        email: '쓸 수 없는 이메일입니다.',
        displayName: '쓸 수 없는 이름입니다.',
        username: '쓸 수 없는 사용자 이름입니다.',
        password: '쓸 수 없는 비밀번호입니다.',
        host: '연결할 수 없는 주소입니다.',
        port: '쓸 수 없는 포트입니다.',
    },
    alreadyConnected: MAIL_ERROR_MESSAGE.MAIL_ACCOUNT_ALREADY_EXISTS,
    testFailed: '연결을 확인하지 못했습니다.',
    saveFailed: '메일 계정을 연결하지 못했습니다.',
}
