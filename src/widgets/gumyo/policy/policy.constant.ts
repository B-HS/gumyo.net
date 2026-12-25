type PolicySection = { title: string; text: string; items?: readonly string[] }
type PolicyDocument = { id: string; title: string; updatedOn: string; sections: readonly PolicySection[] }

export const POLICY_BAR_TITLE = '개인정보처리방침과 이용약관'

export const POLICY_PAGE_TITLE = '개인정보처리방침과 서비스 이용약관'

export const POLICY_DOCUMENTS = [
    {
        id: 'privacy',
        title: '개인정보처리방침',
        updatedOn: '2026-03-10',
        sections: [
            {
                title: '1. 개인정보의 수집 및 이용 목적',
                text: '본 서비스는 다음의 목적을 위해 개인정보를 수집 및 이용합니다.',
                items: ['서비스 제공 및 운영', 'Google OAuth를 통한 사용자 인증', '서비스 개선 및 맞춤형 기능 제공'],
            },
            {
                title: '2. 수집하는 개인정보 항목',
                text: 'Google OAuth를 통해 다음 정보를 수집합니다.',
                items: ['이메일 주소', '프로필 이름', '프로필 이미지 URL'],
            },
            { title: '3. 개인정보의 보유 및 이용 기간', text: '수집된 개인정보는 서비스 이용 기간 동안 보유하며, 회원 탈퇴 시 즉시 파기합니다.' },
            { title: '4. 개인정보의 제3자 제공', text: '본 서비스는 사용자의 동의 없이 개인정보를 제3자에게 제공하지 않습니다.' },
            { title: '5. 개인정보의 파기', text: '개인정보의 수집 및 이용 목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다.' },
            { title: '6. 이용자의 권리', text: '이용자는 언제든지 자신의 개인정보에 대해 열람, 수정, 삭제를 요청할 수 있습니다.' },
            { title: '7. 문의처', text: '개인정보 관련 문의: hs@gumyo.net' },
        ],
    },
    {
        id: 'terms',
        title: '서비스 이용약관',
        updatedOn: '2026-03-10',
        sections: [
            { title: '1. 목적', text: '본 약관은 gumyo.net(이하 "서비스")이 제공하는 서비스의 이용 조건 및 절차에 관한 사항을 규정합니다.' },
            {
                title: '2. 서비스의 제공',
                text: '서비스는 Google OAuth를 통한 인증 기반의 기능을 제공하며, 서비스의 내용은 운영자의 판단에 따라 변경될 수 있습니다.',
            },
            {
                title: '3. 이용자의 의무',
                text: '이용자는 다음 행위를 해서는 안 됩니다.',
                items: ['타인의 정보를 도용하는 행위', '서비스의 정상적인 운영을 방해하는 행위', '관련 법령에 위반되는 행위'],
            },
            { title: '4. 서비스의 중단', text: '운영자는 시스템 점검, 장비 교체, 기타 불가피한 사유로 서비스를 일시적으로 중단할 수 있습니다.' },
            { title: '5. 면책 조항', text: '운영자는 천재지변, 기타 불가항력적 사유로 인한 서비스 중단에 대해 책임을 지지 않습니다.' },
            { title: '6. 약관의 변경', text: '본 약관은 관련 법령의 변경이나 서비스 정책에 따라 변경될 수 있으며, 변경 시 서비스 내 공지합니다.' },
            { title: '7. 문의처', text: '서비스 이용 관련 문의: hs@gumyo.net' },
        ],
    },
] as const satisfies readonly PolicyDocument[]
