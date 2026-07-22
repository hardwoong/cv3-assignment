/**
 * 크롤러/수집 관련 운영 상수.
 *
 * config/  = 환경·인프라·운영 수치 (env, crawler)
 * constants/ = 도메인 매핑 (broadcastType, platform)
 */
export const BASE_URL = 'https://live.ecomm-data.com';

// 업스트림 요청 User-Agent. 반드시 "모바일" UA 여야 한다.
// 원본 서버는 모바일 클라이언트에만 지표(조회수/판매량/매출액)를 마스킹 해제해 내려준다.
// 데스크톱 UA 로 요청하면 로그인 쿠키가 있어도 mask=true 로 값이 가려진다.
// (HTML 페이지는 UA 와 무관하게 동일하게 내려오므로, 모바일 UA 로 통일해도 채널명 DOM 파싱에 영향 없음)
export const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36';

// 업스트림 요청 타임아웃 (ms).
export const REQUEST_TIMEOUT_MS = 10_000;

// 요청 실패 시 재시도 횟수와 기본 대기 시간(ms). 지수 백오프까지는 불필요.
export const MAX_RETRIES = 2;
export const RETRY_DELAY_MS = 300;

// 수집 TTL (ms). 마지막 수집이 이 시간보다 오래됐으면 다시 수집한다.
export const COLLECT_TTL_MS = 60_000;

// 유형별로 테이블에 노출할 최대 방송 수.
export const MAX_ROWS = 10;
