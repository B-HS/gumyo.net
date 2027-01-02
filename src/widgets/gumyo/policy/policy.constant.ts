type PolicySection = { title: string; text: string; items?: readonly string[] }
type PolicyDocument = { id: string; title: string; updatedOn: string; sections: readonly PolicySection[] }

export const POLICY_BAR_TITLE = '개인정보처리방침과 이용약관'

export const POLICY_PAGE_TITLE = '개인정보처리방침과 서비스 이용약관'

const PRIVACY_UPDATED_ON = '2027-01-02'
const TERMS_UPDATED_ON = '2026-12-28'

export const POLICY_DOCUMENTS = [
    {
        id: 'privacy',
        title: '개인정보처리방침',
        updatedOn: PRIVACY_UPDATED_ON,
        sections: [
            {
                title: '1. 적용 범위',
                text: 'gumyo.net과 그 하위 주소에서 제공하는 서비스, 그리고 같은 계정으로 로그인하는 R-BMS에 적용합니다. 따로 방침을 둔 서비스(Trip, IIDX Rank)에는 그 방침을 먼저 적용합니다.',
            },
            {
                title: '2. 수집하는 정보',
                text: '아래 동작을 할 때 해당하는 정보를 저장합니다. 로그인하지 않고 볼 때는 접속 기록과 방문 통계만 남습니다.',
                items: [
                    '로그인: Google 또는 GitHub가 전달하는 이메일 주소, 이름, 프로필 이미지 주소, 그 서비스의 계정 식별자',
                    '접속: 요청한 주소, IP 주소, 브라우저 정보(user agent), 응답 상태와 시각',
                    '방문 통계(blog, keyboard, luck, resume, trend): 본 페이지의 주소와 제목, 들어온 경로, 브라우저와 기기의 종류, 대략의 지역',
                    '이용: 이용자가 올리거나 작성한 파일, 일정, 이력서, 댓글, 북마크와 읽은 기록, AI 대화, R-BMS의 플레이 기록',
                    '메일 연결: 연결한 메일 계정의 주소와 접속 정보, 그 계정의 메일과 첨부 파일. 접속 정보는 암호화해 저장합니다.',
                    '외부 계정 연결: Google, AI 제공자를 연결할 때 받은 토큰이나 이용자가 입력한 API 키',
                ],
            },
            {
                title: '3. 이용 목적',
                text: '수집한 정보는 다음 목적에만 씁니다. 광고에는 쓰지 않습니다.',
                items: [
                    '본인 확인과 로그인 상태 유지',
                    '메일, 파일, 달력처럼 이용자가 쓰는 기능의 제공',
                    '장애와 부정 이용의 확인',
                    '방문 수와 많이 보는 페이지의 파악',
                ],
            },
            {
                title: '4. Google 계정에서 받은 정보',
                text: 'Gmail을 연결하면 그 권한을 메일을 보여 주고, 보내고, 정리하는 데만 씁니다. Google Drive 권한은 이 서비스가 만든 파일에만 미칩니다. Google에서 받은 정보를 광고에 쓰거나 판매하지 않습니다.',
            },
            {
                title: '5. 외부 서비스',
                text: '운영에 아래 서비스를 이용하며, 역할에 필요한 정보가 전달되거나 저장됩니다.',
                items: [
                    'Amazon Web Services: 서울에 있는 서버와 데이터베이스',
                    'Cloudflare: 파일 저장과 데이터베이스 백업',
                    'Google Drive: 올린 파일의 보관',
                    'Google, GitHub: 로그인',
                    'Google Analytics: blog, keyboard, luck, resume, trend의 방문 통계',
                    '이용자가 연결한 AI 제공자: AI 기능을 쓸 때 입력한 내용과 함께 보내기로 고른 메일이나 파일',
                ],
            },
            {
                title: '6. 제3자 제공',
                text: '개인정보를 판매하지 않습니다. 위 외부 서비스가 역할을 수행하는 데 필요한 경우와 법령에 따른 의무가 있는 경우 외에는 제3자에게 제공하지 않습니다.',
            },
            {
                title: '7. 보관 기간과 삭제',
                text: '이용자가 저장한 정보는 이용자가 지우거나 삭제를 요청할 때까지 보관합니다.',
                items: [
                    '파일, 일정, 이력서와 메일 계정, 외부 연결, 키는 화면에서 직접 지울 수 있습니다.',
                    '계정을 삭제하는 화면은 없습니다. 문의처로 요청하면 계정과 그에 딸린 정보를 지체 없이 삭제합니다.',
                    '접속 기록은 90일, 오류 기록은 길게는 180일 뒤 자동으로 지웁니다.',
                    '지운 정보도 백업에는 30일까지 남을 수 있습니다.',
                ],
            },
            {
                title: '8. 쿠키',
                text: '로그인 상태를 유지하고 테마처럼 고른 화면 설정을 기억하는 데 쿠키와 브라우저 저장소를 씁니다. 방문 통계를 모으는 사이트(blog, keyboard, luck, resume, trend)에서는 Google Analytics의 쿠키도 저장됩니다. 광고용 쿠키는 쓰지 않습니다.',
            },
            { title: '9. 이용자의 권리', text: '이용자는 언제든지 자신의 개인정보에 대해 열람, 수정, 삭제를 요청할 수 있습니다.' },
            { title: '10. 방침의 변경', text: '내용이 바뀌면 이 페이지를 고치고 날짜를 새로 적습니다.' },
            { title: '11. 문의처', text: '개인정보 관련 문의: hs@gumyo.net' },
        ],
    },
    {
        id: 'terms',
        title: '서비스 이용약관',
        updatedOn: TERMS_UPDATED_ON,
        sections: [
            { title: '1. 목적', text: '본 약관은 gumyo.net(이하 "서비스")이 제공하는 서비스의 이용 조건 및 절차에 관한 사항을 규정합니다.' },
            {
                title: '2. 서비스의 제공',
                text: '서비스는 Google 또는 GitHub 로그인을 바탕으로 기능을 제공하며, 서비스의 내용은 운영자의 판단에 따라 변경될 수 있습니다.',
            },
            {
                title: '3. 외부 계정의 연결',
                text: '이용자는 자신이 쓸 권한이 있는 메일 계정과 외부 서비스만 연결해야 합니다. 연결은 언제든지 화면에서 끊을 수 있으며, 외부 서비스의 이용에는 그 서비스의 약관이 적용됩니다.',
            },
            {
                title: '4. 이용자의 의무',
                text: '이용자는 다음 행위를 해서는 안 됩니다.',
                items: ['타인의 정보를 도용하는 행위', '서비스의 정상적인 운영을 방해하는 행위', '관련 법령에 위반되는 행위'],
            },
            { title: '5. 서비스의 중단', text: '운영자는 시스템 점검, 장비 교체, 기타 불가피한 사유로 서비스를 일시적으로 중단할 수 있습니다.' },
            { title: '6. 면책 조항', text: '운영자는 천재지변, 기타 불가항력적 사유로 인한 서비스 중단에 대해 책임을 지지 않습니다.' },
            { title: '7. 약관의 변경', text: '본 약관은 관련 법령의 변경이나 서비스 정책에 따라 변경될 수 있으며, 변경 시 서비스 내 공지합니다.' },
            { title: '8. 문의처', text: '서비스 이용 관련 문의: hs@gumyo.net' },
        ],
    },
] as const satisfies readonly PolicyDocument[]
