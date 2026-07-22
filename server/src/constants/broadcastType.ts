import { BroadcastType } from '@prisma/client';
import type { UpstreamType } from '../crawler/fetchUpstream';

/**
 * 클라이언트/API 에서 쓰는 유형 코드.
 * (원본 응답의 lb/hs, DB enum LIVE/HOME_SHOPPING 과 구분해 한 곳에서 매핑한다)
 */
export type ApiType = 'live' | 'homeshopping';

const MAPPING: Record<
  ApiType,
  { prisma: BroadcastType; upstream: UpstreamType }
> = {
  live: { prisma: BroadcastType.LIVE, upstream: 'lb' },
  homeshopping: { prisma: BroadcastType.HOME_SHOPPING, upstream: 'hs' },
};

export function parseApiType(raw: unknown): ApiType | null {
  if (raw === 'live' || raw === 'homeshopping') {
    return raw;
  }
  return null;
}

export function toPrismaType(type: ApiType): BroadcastType {
  return MAPPING[type].prisma;
}

export function toUpstreamType(type: ApiType): UpstreamType {
  return MAPPING[type].upstream;
}
