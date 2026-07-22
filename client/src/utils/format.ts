// 값이 없을 때(원본 미제공) 공통으로 보여줄 문자열.
export const EMPTY = "-";

// 비로그인(mask=true)으로 지표가 가려진 경우 보여줄 문자열.
export const MASKED = "🔒 로그인";

/**
 * 3 유효숫자로 반올림한다. (예: 11.63 → 11.6, 4.083 → 4.08)
 * 원본이 만/억 단위를 유효숫자 기준으로 절삭해 보여주는 것을 재현한다.
 */
function toSignificant(value: number, digits: number): number {
  if (value === 0) {
    return 0;
  }
  const magnitude = Math.ceil(Math.log10(Math.abs(value)));
  const factor = Math.pow(10, digits - magnitude);
  return Math.round(value * factor) / factor;
}

/**
 * 방송 시작 시각을 KST 기준으로 포맷한다.
 * 예: "26.07.20 (월) 18:59"
 * 서버는 UTC(ISO)로 내려주므로 timeZone 을 명시해 KST 로 변환한다.
 */
export function formatDateTime(iso: string | null): string {
  if (!iso) {
    return EMPTY;
  }

  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  const year = get("year");
  const month = get("month");
  const day = get("day");
  const weekday = get("weekday");
  // hour12:false 에서 자정이 "24"로 나오는 경우가 있어 보정한다.
  const hour = get("hour") === "24" ? "00" : get("hour");
  const minute = get("minute");

  return `${year}.${month}.${day} (${weekday}) ${hour}:${minute}`;
}

/**
 * 조회수 포맷.
 * - 1만 미만: 콤마 구분 (예: 7,359)
 * - 1만 이상: 만 단위 + 3 유효숫자 (예: 11.6만, 4.08만)
 */
export function formatViewCount(
  value: number | null,
  masked = false,
): string {
  if (value === null) {
    return masked ? MASKED : EMPTY;
  }
  if (value < 10_000) {
    return value.toLocaleString("en-US");
  }
  const man = toSignificant(value / 10_000, 3);
  return `${man}만`;
}

/**
 * 매출액 포맷.
 * - 1만 미만: 콤마 구분
 * - 1만 이상 ~ 1억 미만: 만 단위. 1,000만 이상은 정수+콤마(예: 5,990만),
 *   미만은 3 유효숫자(예: 998.7만)
 * - 1억 이상: 억 단위 + 3 유효숫자 (예: 2.93억)
 */
export function formatSalesAmount(
  value: number | null,
  masked = false,
): string {
  if (value === null) {
    return masked ? MASKED : EMPTY;
  }
  if (value < 10_000) {
    return value.toLocaleString("en-US");
  }
  if (value < 100_000_000) {
    const man = value / 10_000;
    if (man >= 1_000) {
      return `${Math.round(man).toLocaleString("en-US")}만`;
    }
    return `${toSignificant(man, 3)}만`;
  }
  const eok = toSignificant(value / 100_000_000, 3);
  return `${eok}억`;
}

/** 판매량 등 개수 포맷. 콤마 구분 (예: 2,896). */
export function formatCount(value: number | null, masked = false): string {
  if (value === null) {
    return masked ? MASKED : EMPTY;
  }
  return value.toLocaleString("en-US");
}

/** 분류·채널명 등 문자열 값. 없으면 '-'. */
export function formatText(value: string | null): string {
  return value && value.length > 0 ? value : EMPTY;
}
