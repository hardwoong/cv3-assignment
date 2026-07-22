# 라방바 데이터랩 방송 랭킹

[라방바 데이터랩](https://live.ecomm-data.com/assignment)의 방송 랭킹 테이블을 재현한 웹 페이지입니다.
유형 토글(라방 / 홈쇼핑)로 목록을 전환하고, 유형별 상위 10개 방송을 테이블로 보여줍니다.

- **백엔드**: Node.js + Express + TypeScript, Prisma, MySQL
- **프론트엔드**: React + TypeScript + Vite + Tailwind CSS
- **데이터 수집**: Node 내장 `fetch` + `cheerio`

```
.
├─ server/   # Express + Prisma (데이터 수집 · API)
└─ client/   # Vite + React (테이블 UI)
```

> 참고: 과제 안내의 예시 구조는 `web/` 이지만, 초기 템플릿 폴더명(`client/`)을 그대로 사용했습니다.

---

## 1. 사전 요구사항

- **Node.js 20.12 이상** (환경변수 로딩에 Node 내장 `process.loadEnvFile()` 사용, 권장: 22 LTS)
- **MySQL 8 이상** (로컬에 실행 중이어야 합니다)

먼저 데이터베이스를 하나 만들어 둡니다.

```bash
mysql -u root -p -e "CREATE DATABASE cv3 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

---

## 2. 환경변수 설정 (`server/.env`)

`server/.env.example` 를 복사해서 `server/.env` 를 만들고 값을 채웁니다.

```bash
cp server/.env.example server/.env
```

```env
# 필수: MySQL 연결 문자열
DATABASE_URL="mysql://root:비밀번호@localhost:3306/cv3"

# 선택: 서버 포트 (기본 4000)
PORT=4000

# 선택: 라방바 로그인 세션 쿠키 (얻는 방법은 아래 §5)
# 없으면 지표가 마스킹되어 '🔒 로그인' 으로 표시됩니다.
# SESSION_COOKIE="..."
```

- `DATABASE_URL` 만 있으면 실행됩니다.
- 쿠키는 코드에 하드코딩하지 않고 환경변수로만 주입합니다. (`.env` 는 커밋되지 않습니다)
- `SESSION_COOKIE` 넣는 법은 **§5. 마스킹 동작**을 보세요.

---

## 3. 실행 (복붙 순서대로)

터미널 두 개를 사용합니다.

### 터미널 A — 서버

```bash
cd server
npm install
npx prisma migrate deploy   # 스키마 마이그레이션 적용
npm run seed                # 카테고리 마스터(270여 개) 주입
npm run dev                 # http://localhost:4000
```

### 터미널 B — 클라이언트

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

브라우저에서 **http://localhost:5173** 을 엽니다.
클라이언트의 `/api` 요청은 Vite dev 프록시가 `http://localhost:4000` 으로 전달합니다.

> 마이그레이션을 처음부터 새로 만들고 싶다면 `npx prisma migrate dev` 를 사용해도 됩니다.

---

## 4. 데이터를 확보하는 방식과 그 이유

별도 API 가 제공되지 않아, 원본 페이지에서 직접 데이터를 가져옵니다.

1. 원본(`/assignment`)은 **Next.js SSR** 페이지입니다. HTML 안의
   `<script id="__NEXT_DATA__">` 에서 `buildId` 를 파싱합니다.
   (`buildId` 는 배포마다 바뀌므로 하드코딩하지 않습니다.)
2. 그 `buildId` 로 Next.js 데이터 엔드포인트를 호출해 목록 JSON 을 받습니다.
   - `.../_next/data/{buildId}/assignment.json?type=lb` (라방)
   - `.../_next/data/{buildId}/assignment.json?type=hs` (홈쇼핑)
3. 라방(lb)과 홈쇼핑(hs)은 **필드명·스키마가 완전히 다르므로** 유형별
   정규화 함수로 공통 형태로 변환한 뒤 하나의 테이블/API 로 처리합니다.
4. 라방은 채널 **표시명**(예: `네이버쇼핑LIVE`)이 JSON 에 없어서, SSR HTML 을
   `cheerio` 로 파싱해 `objectID` 기준으로 매칭해 채웁니다.

**헤드리스 브라우저(Puppeteer 등)를 쓰지 않은 이유**: 서버가 완성된 HTML/JSON 을
내려주므로 브라우저 렌더링이 필요 없습니다. `fetch` + `cheerio` 로 충분합니다.

**응답을 파일로 저장해두지 않는 이유**: 채점 실행 시점의 값이 원본과 일치해야
하므로, 요청 때마다 원본을 다시 받습니다.

### 수집 타이밍 — 크론/배치가 아니라 요청 시점 TTL 캐시

`GET /api/broadcasts` 요청이 오면, 마지막 수집이 **60초** 이내면 DB 값을 그대로
쓰고, 오래됐으면 다시 수집해서 upsert 합니다. 별도 배치/크론을 두지 않은 이유는,
채점자가 **실행하는 그 순간**의 값이 원본과 일치해야 하기 때문입니다. 배치는 수집
시점과 조회 시점이 어긋날 수 있습니다.

---

## 5. 마스킹 동작

원본은 비로그인 상태에서 지표(조회수/판매량/매출액)를 `null` 로 내려줍니다.

| 상태 | 화면 표시 |
|---|---|
| 쿠키 없음 / 만료 / 미로그인 (`mask=true`) | `🔒 로그인` |
| 로그인됨 + 원본이 값을 줌 | 숫자 (만/억 포맷) |
| 로그인해도 원본이 안 줌 (홈쇼핑 시청률 등) | `-` |

`server/.env` 의 `SESSION_COOKIE` 에 **로그인 상태의 Cookie 헤더 전체**를 넣으면
지표 숫자를 받을 수 있습니다.

### 5-1. `SESSION_COOKIE` 얻는 방법

1. 브라우저에서 [과제 원본](https://live.ecomm-data.com/assignment)에 접속해 **로그인**합니다.
2. 개발자 도구를 엽니다 (`F12` / macOS `Cmd+Option+I`).
3. **Network(네트워크)** 탭을 선택한 뒤, 페이지를 한 번 새로고침합니다.
4. 요청 목록에서 이름(Name)이 **`assignment`** 인 문서 요청을 클릭합니다.
   (`https://live.ecomm-data.com/assignment`)
5. **Headers → Request Headers** 에서 **`Cookie`** 항목을 찾습니다.
6. Cookie **값 전체**를 복사합니다.  
   (`sales2=...; sales2.sig=...; _ga=...` 처럼 세미콜론으로 이어진 한 줄)
7. `server/.env` 에 따옴표로 감싸 붙입니다.

```env
SESSION_COOKIE="_fwb=...; _ga=...; sales2=...; sales2.sig=...; ..."
```

8. **서버를 재시작**합니다. (`.env` 는 프로세스 시작 시 한 번만 읽습니다)

> Application(애플리케이션) 탭에서 `sales2` 하나만 복사하면 안 됩니다.  
> 반드시 Network 탭 **Request Headers의 Cookie 전체**를 쓰세요.

### 5-2. 숫자가 안 나올 때 확인할 것

- **로그인 여부**: 비로그인 쿠키면 계속 마스킹됩니다. 원본 사이트에서 로그인된 상태로 다시 복사하세요.
- **복사 범위**: `sales2` / `sales2.sig` 만이 아니라 Cookie 헤더 **전체**가 필요합니다.
- **붙여넣기 형식**: `.env` 값은 큰따옴표(`"..."`)로 감싸고, 줄바꿈·앞뒤 공백이 들어가지 않게 한 줄로 유지하세요.  
  (긴 쿠키를 복사하다 중간에 줄바꿈이 들어가면 인증이 깨질 수 있습니다.)
- **서버 재시작**: `.env` 수정 후 `npm run dev` 를 다시 켜야 반영됩니다.
- **TTL 캐시**: 마지막 수집이 60초 이내면 DB 값을 재사용합니다. 쿠키를 바꾼 직후에는 잠시 기다리거나 서버를 재시작한 뒤 API를 다시 호출하세요.
- **쿠키 만료**: 세션이 만료되면 다시 로그인하고 Cookie를 갱신해야 합니다.

---


## 6. 알려진 한계

- **분류 오태깅**: 원본 데이터에 분류가 잘못 태깅된 항목이 있습니다(예: 특정
  가전이 다른 분류로). 요구사항에 따라 임의로 교정하지 않고 **원본 값을 그대로**
  반영합니다.
- **카테고리 마스터 개수**: 제공된 `categories.util.ts` 기준으로 상위 12개 +
  하위 239개(총 251개)를 seed 합니다. 현재 원본 목록에 등장하는 분류는 모두
  커버되며, 마스터에 없는 `cid` 가 오면 FK 보호를 위해 분류를 `-` 로 처리합니다.
- **채널 표시명 폴백**: 라방 채널명은 SSR HTML 에서 가져오지만, 혹시 얻지 못하면
  최소 매핑(`PLATFORM_MAP`)으로, 그것도 없으면 원본 `platform_id` 를 그대로
  노출합니다.

---

## 7. API

### `GET /api/broadcasts?type=live|homeshopping`

```jsonc
{
  "type": "live",
  "items": [
    {
      "rankNo": 1,
      "sourceId": "…",
      "title": "…",
      "platformName": "네이버쇼핑LIVE",
      "category": "생활/건강",
      "startedAt": "2026-07-20T10:58:00.000Z", // ISO(UTC), 프론트에서 KST 포맷
      "endedAt": null,
      "viewCount": null,   // mask면 '🔒 로그인', 원본 미제공이면 '-'
      "salesCount": null,
      "salesAmount": null,
      "productCount": 10
    }
  ]
}
```

- 정렬: 원본 배열 순서(매출액 내림차순)를 그대로 `rankNo` 로 사용합니다.
- 잘못된 `type` → `400`, 업스트림 수집 실패 → `502`.
