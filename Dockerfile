# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# 다이제스트는 여러 CPU 를 묶은 목록의 값이다. 태그를 바꿀 때 docker buildx imagetools inspect <이미지> 로 확인해 함께 바꾼다
FROM oven/bun:1.4.5-slim@sha256:b780593f3e10918cbdaec3d5a08d52224b9198069a65eb47812085c2ec007643 AS bun
FROM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS node

FROM node AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun

COPY package.json bun.lock bunfig.toml ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

COPY . .

# 브라우저 코드와 next.config.ts 의 그림 허용 주소에 들어가는 공개 값이다. 비밀 값을 ARG 로 받지 않는다
ARG NEXT_PUBLIC_HUB_API_URL
ARG NEXT_PUBLIC_HUB_UPLOAD_URL
ARG NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL
ARG TRIP_R2_PUBLIC_BASE_URL
ARG NEXT_DEPLOYMENT_ID
ENV NEXT_PUBLIC_HUB_API_URL=$NEXT_PUBLIC_HUB_API_URL \
    NEXT_PUBLIC_HUB_UPLOAD_URL=$NEXT_PUBLIC_HUB_UPLOAD_URL \
    NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL=$NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL \
    TRIP_R2_PUBLIC_BASE_URL=$TRIP_R2_PUBLIC_BASE_URL \
    NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID

# BuildKit 은 secret 의 값이 바뀌어도 캐시를 다시 쓴다. 키의 SHA-256 앞 12자리를 받아 키가 바뀌면 다시 빌드하게 한다
ARG SERVER_ACTIONS_FINGERPRINT

# 키를 쓰는 일과 지우는 일을 RUN 하나에 둔다. 나누면 중간 레이어와 빌드 캐시에 키가 남는다
RUN --mount=type=secret,id=server_actions_key,env=NEXT_SERVER_ACTIONS_ENCRYPTION_KEY \
    bun run build \
    && bun scripts/strip-build-key.ts \
    && mv .next/standalone /release \
    && mv .next/static /release/.next/static \
    && mv public /release/public \
    && rm -r .next

FROM node AS runner
WORKDIR /app
# HOSTNAME 은 도커가 컨테이너 이름으로 채우므로 덮어쓴다
# KEEP_ALIVE_TIMEOUT 은 nginx 의 upstream keepalive_timeout(60초)보다 길어야 502 가 나지 않는다
# MALLOC_ARENA_MAX 와 MALLOC_MMAP_THRESHOLD_ 는 OG 이미지와 sharp 가 쓴 메모리를 glibc 가 돌려주지 않고 쌓아 두는 것을 줄인다
# UV_THREADPOOL_SIZE 는 한꺼번에 줄이는 그림의 수다. 12MP AVIF 한 장이 수백 MiB 를 쓴다. 파일 읽기와 DNS 조회도 이 스레드를 쓴다
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    TZ=UTC \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    KEEP_ALIVE_TIMEOUT=65000 \
    MALLOC_ARENA_MAX=2 \
    MALLOC_MMAP_THRESHOLD_=131072 \
    UV_THREADPOOL_SIZE=2

COPY --from=builder /release ./
RUN install -d -o node -g node .next/cache/images

# 이미지를 만든 키를 알아볼 값이다. 서버가 뜰 때 받은 키와 다르면 모든 요청이 500 이 된다
ARG SERVER_ACTIONS_FINGERPRINT
ENV SERVER_ACTIONS_FINGERPRINT=$SERVER_ACTIONS_FINGERPRINT

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
