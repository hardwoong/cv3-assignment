/**
 * lb 는 platform_id 만 오고 표시명 마스터가 응답에 없다.
 * 1차로는 SSR HTML(DOM)에서 실제 표시명을 긁어오고(parseDom),
 * DOM 에서 얻지 못한 경우의 폴백으로 아래 매핑을 사용한다.
 *
 * 매핑에 없는 id 는 빈 값이 아니라 원본 문자열을 그대로 노출한다. (?? id)
 */
const PLATFORM_MAP: Record<string, string> = {
  naver: '네이버쇼핑LIVE',
  kakao: '카카오쇼핑LIVE',
  cjonstyle: 'CJ온스타일',
  gsshop: 'GS SHOP',
  hmall: '현대Hmall',
  ssg: 'SSG',
  live11: '11번가',
  grip: '그립',
};

export function resolvePlatformName(
  platformId: string,
  domName: string | null,
): string {
  // DOM 에서 얻은 실제 표시명이 최우선.
  if (domName) {
    return domName;
  }
  return PLATFORM_MAP[platformId] ?? platformId;
}
