import { BroadcastType } from '@prisma/client';
import { ALL_CATEGORIES } from '../utils/categories.util';

/**
 * lb / hs 는 같은 페이지지만 필드명·스키마가 완전히 다르다.
 * 유형별 원본을 아래 공통 형태(NormalizedBroadcast)로 변환해
 * 하나의 테이블/API/컴포넌트로 처리한다.
 *
 * 이 형태는 Prisma broadcast upsert 의 입력과 그대로 맞춘다.
 */
export interface NormalizedBroadcast {
  sourceId: string;
  type: BroadcastType;
  title: string;
  platformId: string;
  // lb 는 표시명이 응답에 없어 null. 이후 DOM 파싱으로 채운다.
  platformName: string | null;
  // 분류 cid. 우리 카테고리 마스터에 없는 값이면 FK 보호를 위해 null.
  categoryCid: number | null;
  startedAt: Date;
  startedAtRaw: string;
  endedAt: Date | null;
  viewCount: bigint | null;
  salesCount: bigint | null;
  salesAmount: bigint | null;
  masked: boolean;
  productCount: number;
  rankNo: number;
}

// ---- 원본 항목 타입 ----

interface LbItem {
  objectID: string;
  platform_id: string;
  datetime_start: string; // YYMMDDHHMM (10자리)
  product_cnt: number;
  visit_cnt: number | null;
  sales_cnt: number | null;
  sales_amt: number | null;
  title: string;
  cid: number;
}

interface HsItem {
  hsshow_id: string;
  platform_id: string;
  platform_name: string;
  hsshow_title: string;
  hsshow_datetime_start: string; // YYYYMMDDHHMM (12자리)
  hsshow_datetime_end: string | null;
  item_cnt: number;
  cid: number;
  sales_cnt: number | null;
  sales_amt: number | null;
  cat: { cid: number; cat_name: string } | null;
  visit_cnt: number | null;
}

// 우리 카테고리 마스터에 존재하는 cid 집합. 알 수 없는 cid 는 null 처리한다.
const KNOWN_CIDS = new Set<number>(ALL_CATEGORIES.map((c) => c.cid));

function toKnownCid(cid: number | null | undefined): number | null {
  if (cid == null || !KNOWN_CIDS.has(cid)) {
    return null;
  }
  return cid;
}

// 마스킹/미제공 지표(null)는 그대로 null. 숫자는 BigInt 컬럼에 맞춰 변환.
function toBigInt(value: number | null | undefined): bigint | null {
  if (value == null) {
    return null;
  }
  return BigInt(value);
}

/**
 * 날짜 문자열을 KST(+09:00) 기준으로 파싱한다.
 * Prisma DateTime 은 UTC 로 저장되므로, 오프셋을 명시하지 않으면
 * 서버 로컬 타임존에 따라 시각/요일이 밀릴 수 있다.
 */
function parseKst(
  year: string,
  month: string,
  day: string,
  hour: string,
  minute: string,
): Date {
  const iso = `${year}-${month}-${day}T${hour}:${minute}:00+09:00`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`invalid datetime: ${iso}`);
  }
  return date;
}

/** lb: "2607201959" (YYMMDDHHMM, 10자리). 연도는 20xx 로 본다. */
function parseLbDate(raw: string): Date {
  if (!/^\d{10}$/.test(raw)) {
    throw new Error(`unexpected lb datetime format: ${raw}`);
  }
  return parseKst(
    `20${raw.slice(0, 2)}`,
    raw.slice(2, 4),
    raw.slice(4, 6),
    raw.slice(6, 8),
    raw.slice(8, 10),
  );
}

/** hs: "202607201930" (YYYYMMDDHHMM, 12자리). */
function parseHsDate(raw: string): Date {
  if (!/^\d{12}$/.test(raw)) {
    throw new Error(`unexpected hs datetime format: ${raw}`);
  }
  return parseKst(
    raw.slice(0, 4),
    raw.slice(4, 6),
    raw.slice(6, 8),
    raw.slice(8, 10),
    raw.slice(10, 12),
  );
}

function normalizeLbItem(
  item: LbItem,
  rankNo: number,
  masked: boolean,
): NormalizedBroadcast {
  return {
    sourceId: item.objectID,
    type: BroadcastType.LIVE,
    title: item.title,
    platformId: item.platform_id,
    platformName: null, // DOM 병행 파싱으로 채운다.
    categoryCid: toKnownCid(item.cid), // 하위 cid → 표시 시 parent.name 사용
    startedAt: parseLbDate(item.datetime_start),
    startedAtRaw: item.datetime_start,
    endedAt: null, // lb 는 종료시각을 제공하지 않는다.
    viewCount: toBigInt(item.visit_cnt),
    salesCount: toBigInt(item.sales_cnt),
    salesAmount: toBigInt(item.sales_amt),
    masked,
    productCount: item.product_cnt,
    rankNo,
  };
}

function normalizeHsItem(
  item: HsItem,
  rankNo: number,
  masked: boolean,
): NormalizedBroadcast {
  return {
    sourceId: item.hsshow_id,
    type: BroadcastType.HOME_SHOPPING,
    title: item.hsshow_title,
    platformId: item.platform_id,
    platformName: item.platform_name ?? null,
    // hs 는 cat.cid(상위)가 그대로 오므로 표시 시 category.name 을 바로 사용
    categoryCid: toKnownCid(item.cat?.cid),
    startedAt: parseHsDate(item.hsshow_datetime_start),
    startedAtRaw: item.hsshow_datetime_start,
    endedAt: item.hsshow_datetime_end
      ? parseHsDate(item.hsshow_datetime_end)
      : null,
    // 홈쇼핑 시청률은 로그인해도 제공되지 않는다.
    viewCount: toBigInt(item.visit_cnt),
    salesCount: toBigInt(item.sales_cnt),
    salesAmount: toBigInt(item.sales_amt),
    masked,
    productCount: item.item_cnt,
    rankNo,
  };
}

/**
 * 목록 전체를 정규화한다.
 * - 응답 배열 순서가 곧 순위(매출액 내림차순)이므로 index+1 을 rankNo 로 쓴다.
 * - 개별 항목 파싱 실패가 전체를 죽이지 않도록 항목 단위 try/catch 로 감싸고,
 *   실패 건은 로그를 남기고 건너뛴다.
 */
function normalizeList<T>(
  items: T[],
  normalizeItem: (item: T, rankNo: number, masked: boolean) => NormalizedBroadcast,
  masked: boolean,
): NormalizedBroadcast[] {
  const result: NormalizedBroadcast[] = [];

  items.forEach((item, index) => {
    const rankNo = index + 1;
    try {
      result.push(normalizeItem(item, rankNo, masked));
    } catch (error) {
      console.error(`skip item at rank ${rankNo}:`, error);
    }
  });

  return result;
}

export function normalizeLbList(
  items: unknown[],
  masked: boolean,
): NormalizedBroadcast[] {
  return normalizeList(items as LbItem[], normalizeLbItem, masked);
}

export function normalizeHsList(
  items: unknown[],
  masked: boolean,
): NormalizedBroadcast[] {
  return normalizeList(items as HsItem[], normalizeHsItem, masked);
}
