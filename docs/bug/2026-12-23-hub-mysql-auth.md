# Rust hub 가 MySQL 에 접속하지 못한다

기록일: 2026-12-23. 상태: 해결. b-hub `rust-migration` 의 sqlx 에 `mysql-rsa` 를 추가했다.

## 증상

새로 띄운 MySQL 9 에 hub 를 연결하면 DB 를 읽는 요청이 모두 500 이 된다. 로그에는 `RSA auth backend disabled; enable feature mysql-rsa ... or use TLS` 가 남는다. `/api/health` 는 DB 를 확인하지 않아 그동안에도 200 이다.

## 원인

- MySQL 9 의 기본 인증은 `caching_sha2_password` 다. 서버에 그 계정의 인증 캐시가 없으면 TLS 나 RSA 로 비밀번호를 보내야 한다.
- hub 의 sqlx 0.9.1 은 TLS 와 `mysql-rsa` 기능 없이 빌드됐다(`Cargo.toml`). 주소에 `ssl-mode=REQUIRED` 를 붙여도 TLS 가 빌드에 없어서 실패한다.
- 다른 프로그램이 같은 계정으로 한 번 로그인하면 캐시가 생겨 hub 도 접속된다. 그래서 원본 hub 와 같은 계정을 쓰면 시험할 때는 드러나지 않을 수 있다.

## 캐시가 사라지는 경우

- MySQL 재시작
- `FLUSH PRIVILEGES`
- 계정 생성, 비밀번호 변경(같은 비밀번호로 바꿔도 사라진다)

hub 만 다시 시작할 때는 사라지지 않는다.

## 해결

sqlx 에 `mysql-rsa` 를 켰다(사용자 결정). 비밀번호를 보낼 때만 암호화하고 쿼리에는 비용이 없다. 원본 hub 의 `mysql2` 도 같은 방식으로 접속한다. TLS 는 모든 통신을 암호화하지만 hub 와 DB 사이에는 필요하지 않아 쓰지 않는다.

- [x] 새 계정으로 첫 접속
- [x] `FLUSH PRIVILEGES` 직후의 접속
- [x] `docs/utils/local-hub/stack.ts` 의 `mysqladmin ping` 삭제
- [x] b-hub 의 비교 도구가 시작할 때마다 인증 캐시를 비우게 해 같은 문제를 검사

남은 두 항목은 hub 쪽의 할 일이다.

- [ ] 상태 확인에 DB 접속 포함
- [ ] 운영 DB 계정의 인증 방식 확인
