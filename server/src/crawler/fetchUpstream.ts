import {
  BASE_URL,
  USER_AGENT,
  REQUEST_TIMEOUT_MS,
  MAX_RETRIES,
  RETRY_DELAY_MS,
} from '../config/crawler';
import { SESSION_COOKIE } from '../config/env';

// 원본 응답에서 사용하는 유형 코드. lb = 라방, hs = 홈쇼핑.
export type UpstreamType = 'lb' | 'hs';

/** _next/data JSON 응답의 pageProps 구조. list 항목 타입은 유형별로 다르다. */
export interface RawPageProps<T = unknown> {
  type: string;
  list: T[];
  mask: boolean;
}

/**
 * 업스트림 요청 공통 헤더.
 * User-Agent 는 반드시 모바일이어야 지표 마스킹이 풀린다(constants.USER_AGENT 참고).
 * 쿠키가 있으면 로그인 상태로 요청해 지표(조회수/판매량/매출액)를 받는다.
 */
function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': USER_AGENT,
    Accept: 'application/json, text/html',
    'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
  };
  if (SESSION_COOKIE) {
    headers.Cookie = SESSION_COOKIE;
  }
  return headers;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 업스트림 요청 + 짧은 재시도.
 * 타임아웃은 AbortSignal.timeout 으로 매 시도마다 건다.
 */
async function fetchWithRetry(url: string): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`upstream responded ${response.status} for ${url}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      // 마지막 시도가 아니면 조금 기다렸다 재시도한다.
      if (attempt < MAX_RETRIES) {
        await delay(RETRY_DELAY_MS * (attempt + 1));
      }
    }
  }

  throw new Error(
    `failed to fetch ${url} after ${MAX_RETRIES + 1} attempts: ${String(lastError)}`,
  );
}

/** /assignment 페이지 HTML 을 받는다. (buildId 파싱 및 채널명 DOM 파싱에 사용) */
export async function fetchAssignmentHtml(): Promise<string> {
  const response = await fetchWithRetry(`${BASE_URL}/assignment`);
  return response.text();
}

/**
 * HTML 의 <script id="__NEXT_DATA__"> 에서 buildId 를 파싱한다.
 * buildId 는 배포마다 바뀌므로 하드코딩하지 않고 매번 여기서 추출한다.
 */
export function parseBuildId(html: string): string {
  const match = html.match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/,
  );
  if (!match) {
    throw new Error('__NEXT_DATA__ script tag not found in /assignment HTML');
  }

  const nextData = JSON.parse(match[1]) as { buildId?: string };
  if (!nextData.buildId) {
    throw new Error('buildId not found in __NEXT_DATA__');
  }
  return nextData.buildId;
}

/**
 * 유형별 방송 목록 JSON 을 받는다.
 * 빈 목록이나 잘못된 구조는 조용히 넘기지 않고 명확한 에러를 던진다.
 * (빈 테이블이 렌더링되면 원인 추적이 불가능하기 때문)
 */
export async function fetchAssignmentJson<T = unknown>(
  buildId: string,
  type: UpstreamType,
): Promise<RawPageProps<T>> {
  const url = `${BASE_URL}/_next/data/${buildId}/assignment.json?type=${type}`;
  const response = await fetchWithRetry(url);
  const json = (await response.json()) as { pageProps?: RawPageProps<T> };

  const pageProps = json.pageProps;
  if (!pageProps || !Array.isArray(pageProps.list)) {
    throw new Error(`invalid pageProps structure for type=${type}`);
  }
  if (pageProps.list.length === 0) {
    throw new Error(`empty broadcast list for type=${type}`);
  }
  return pageProps;
}
