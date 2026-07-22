import type { Broadcast, Category } from '@prisma/client';
import { prisma } from '../prisma';
import { MAX_ROWS } from '../config/crawler';
import { toPrismaType, type ApiType } from '../constants/broadcastType';

/** 프론트로 내려주는 방송 한 건의 형태. */
export interface BroadcastDto {
  rankNo: number;
  sourceId: string;
  title: string;
  platformName: string;
  category: string | null;
  startedAt: string; // ISO 8601 (프론트에서 KST 로 포맷)
  endedAt: string | null;
  viewCount: number | null;
  salesCount: number | null;
  salesAmount: number | null;
  // true 면 지표 null 은 로그인 필요로 표시한다. (홈쇼핑 시청률처럼 원본 미제공과 구분)
  masked: boolean
  productCount: number;
}

type BroadcastWithCategory = Broadcast & {
  category: (Category & { parent: Category | null }) | null;
};

/**
 * 분류 표시명.
 * - lb: 하위 cid 를 저장했으므로 상위(parent) 이름을 노출
 * - hs: 상위 cid 를 저장했으므로 그 이름을 그대로 노출
 * => "parent 가 있으면 parent.name, 없으면 name" 한 규칙으로 통일.
 */
function toCategoryName(row: BroadcastWithCategory): string | null {
  if (!row.category) {
    return null;
  }
  return row.category.parent ? row.category.parent.name : row.category.name;
}

// BigInt 컬럼은 res.json() 이 직렬화하지 못하므로 응답 직전 Number 로 변환한다.
function toNumber(value: bigint | null): number | null {
  return value === null ? null : Number(value);
}

function toDto(row: BroadcastWithCategory): BroadcastDto {
  return {
    rankNo: row.rankNo,
    sourceId: row.sourceId,
    title: row.title,
    platformName: row.platformName ?? row.platformId,
    category: toCategoryName(row),
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt ? row.endedAt.toISOString() : null,
    viewCount: toNumber(row.viewCount),
    salesCount: toNumber(row.salesCount),
    salesAmount: toNumber(row.salesAmount),
    masked: row.masked,
    productCount: row.productCount,
  };
}

/**
 * 유형별 상위 MAX_ROWS 건을 순위 오름차순으로 조회한다.
 * 정렬은 수집 때 저장한 rankNo(원본 매출액 내림차순 순서)를 그대로 사용한다.
 */
export async function getBroadcasts(type: ApiType): Promise<BroadcastDto[]> {
  const rows = await prisma.broadcast.findMany({
    where: { type: toPrismaType(type) },
    orderBy: { rankNo: 'asc' },
    take: MAX_ROWS,
    include: { category: { include: { parent: true } } },
  });

  return rows.map(toDto);
}
