# 운영 전환 뒤의 결정

작성: 2026-12-27. 사용자가 정한 것만 적는다.

- **뉴스 수집은 hub 의 정기 작업이 한다.** 서버의 cron 이 한 시간마다 부른다. 2026-12-25 에 정한 "수집은 밖에서 하고 webhook 으로 보낸다"(U4)를 대신한다. 이유: 서버에 cron 과 hub 가 이미 있고, hub 가 바로 저장하면 비밀 값과 워크플로를 따로 관리하지 않아도 된다. 코드는 hub 의 `src/trender/collect` 다.
- 이 레포의 `.github/workflows/trender-collect.yml` 과 `scripts/trender` 는 쓰지 않는다. `TRENDER_COLLECT_ENABLED` 를 켜면 두 곳이 함께 모으므로 켜지 않는다. hub 의 수집이 며칠 문제없으면 지운다.
- 옛 운영 환경은 지웠다. 옛 앱으로 되돌리지 않는다.
- R-BMS 의 운영 확인은 사용자가 따로 한다.
