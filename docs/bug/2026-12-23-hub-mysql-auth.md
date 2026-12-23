# Rust hub 가 MySQL 에 접속하지 못한다

기록일: 2026-12-23. 상태: 미해결. 코드는 b-hub `rust-migration` 에 있고, 그 레포의 `docs/PROCESS.md` 0단계에도 같은 항목이 있다.

## 증상

새로 띄운 MySQL 9.7.4 에 hub 를 연결하면 DB 를 읽는 요청이 모두 500 이 된다. 로그에는 `RSA auth backend disabled; enable feature mysql-rsa ... or use TLS` 가 남는다. `/api/health` 는 DB 를 확인하지 않아 그동안에도 200 이다.

## 원인

- MySQL 9 의 기본 인증은 `caching_sha2_password` 다. 서버에 그 계정의 인증 캐시가 없으면 TLS 나 RSA 로 비밀번호를 보내야 한다.
- hub 의 sqlx 0.9.1 은 TLS 와 `mysql-rsa` 기능 없이 빌드된다(`Cargo.toml`). 주소에 `ssl-mode=REQUIRED` 를 붙여도 TLS 가 빌드에 없어서 실패한다.
- 다른 프로그램이 같은 계정으로 한 번 로그인하면 캐시가 생겨 hub 도 접속된다. 그래서 원본 hub 와 같은 계정을 쓰면 시험할 때는 드러나지 않을 수 있다.

## 캐시가 사라지는 경우

- MySQL 재시작
- `FLUSH PRIVILEGES`
- 계정 생성, 비밀번호 변경(같은 비밀번호로 바꿔도 사라진다)

hub 만 다시 시작할 때는 사라지지 않는다.

## 해결

아직 고치지 않았다. 방법은 둘 중 하나이고 결정은 사용자가 한다.

1. sqlx 에 TLS 기능(예: `tls-rustls-ring-webpki`)을 켠다. sqlx 문서가 권하는 방법이다. 같은 sqlx 만 쓰는 작은 프로그램에서는 주소를 바꾸지 않아도 접속됐다.
2. sqlx 에 `mysql-rsa` 를 켠다. 내부 네트워크에서 평문 접속을 유지할 때 쓴다. hub 를 이 기능으로 빌드해 새 계정과 `FLUSH PRIVILEGES` 직후의 접속을 확인했다. 원본 hub 의 `mysql2` 도 같은 방식으로 접속한다.

고친 뒤 확인할 것:

- [ ] 새 계정으로 첫 접속
- [ ] `FLUSH PRIVILEGES` 직후의 접속
- [ ] 상태 확인에 DB 접속 포함
- [ ] 운영 DB 계정의 인증 방식 확인
- [ ] `docs/utils/local-hub/stack.ts` 의 `mysqladmin ping` 삭제

## 로컬에서의 우회

`docs/utils/local-hub/stack.ts` 는 hub 를 띄우기 전에 `mysqladmin ping` 으로 같은 계정에 로그인해 캐시를 채운다.
