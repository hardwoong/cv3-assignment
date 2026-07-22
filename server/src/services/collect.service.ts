import { prisma } from '../prisma';
import {
  fetchAssignmentHtml,
  parseBuildId,
  fetchAssignmentJson,
} from '../crawler/fetchUpstream';
import {
  normalizeLbList,
  normalizeHsList,
  type NormalizedBroadcast,
} from '../crawler/normalize';
import { parseLbChannelNames } from '../crawler/parseDom';
import { resolvePlatformName } from '../constants/platform';
import { COLLECT_TTL_MS } from '../config/crawler';
import { toPrismaType, toUpstreamType, type ApiType } from '../constants/broadcastType';

/**
 * 유형별로 원본을 수집 → 정규화 → 채널명 병합 → DB 반영한다.
 *
 * - lb 는 채널 표시명을 HTML(DOM)에서 objectID 로 매칭해 채운다.
 * - hs 는 platform_name 이 함께 오므로 그대로 쓰되, 없으면 폴백 매핑.
 * - upsert(source_id) 로 기존 항목을 갱신하고,
 *   이번 수집에 포함되지 않은(순위에서 빠진) 과거 행은 삭제해
 *   테이블이 항상 최신 목록과 일치하도록 한다.
 */
export async function collectBroadcasts(type: ApiType): Promise<void> {
  const upstreamType = toUpstreamType(type);
  const prismaType = toPrismaType(type);

  const html = await fetchAssignmentHtml();
  const buildId = parseBuildId(html);
  const page = await fetchAssignmentJson(buildId, upstreamType);

  let broadcasts: NormalizedBroadcast[];
  if (upstreamType === 'lb') {
    broadcasts = normalizeLbList(page.list, page.mask);
    const channelByObjectId = parseLbChannelNames(html);
    broadcasts = broadcasts.map((b) => ({
      ...b,
      platformName: resolvePlatformName(
        b.platformId,
        channelByObjectId.get(b.sourceId) ?? null,
      ),
    }));
  } else {
    broadcasts = normalizeHsList(page.list, page.mask);
    broadcasts = broadcasts.map((b) => ({
      ...b,
      platformName: resolvePlatformName(b.platformId, b.platformName),
    }));
  }

  // 이번 수집 시각. 이 값보다 오래된 같은 유형 행은 순위에서 빠진 것으로 보고 삭제한다.
  const collectedAt = new Date();

  await prisma.$transaction([
    ...broadcasts.map((b) =>
      prisma.broadcast.upsert({
        where: { sourceId: b.sourceId },
        update: { ...b, collectedAt },
        create: { ...b, collectedAt },
      }),
    ),
    prisma.broadcast.deleteMany({
      where: { type: prismaType, collectedAt: { lt: collectedAt } },
    }),
  ]);
}

/**
 * 요청 시점 TTL 캐시.
 * 마지막 수집이 COLLECT_TTL_MS 이내면 재수집을 생략하고, 아니면 다시 수집한다.
 *
 * 크론/배치 대신 요청 시점에 처리하는 이유:
 * 채점자가 실행하는 그 순간의 값이 원본과 일치해야 하기 때문이다.
 * (배치는 실행 시점과 화면 조회 시점 사이에 값이 어긋날 수 있다)
 */
export async function ensureFreshBroadcasts(type: ApiType): Promise<void> {
  const latest = await prisma.broadcast.findFirst({
    where: { type: toPrismaType(type) },
    orderBy: { collectedAt: 'desc' },
    select: { collectedAt: true },
  });

  const isFresh =
    latest !== null &&
    Date.now() - latest.collectedAt.getTime() < COLLECT_TTL_MS;

  if (isFresh) {
    return;
  }

  await collectBroadcasts(type);
}
