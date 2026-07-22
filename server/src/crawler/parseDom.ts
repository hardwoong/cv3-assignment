import * as cheerio from 'cheerio';

/**
 * lb 채널 표시명(예: 네이버쇼핑LIVE)은 JSON 응답에 없지만,
 * 원본이 SSR 이라 /assignment HTML 테이블에는 이미 렌더링되어 있다.
 * 각 행의 링크(/report/labang/{objectID})에서 objectID 를 뽑아
 * 표시명을 objectID 기준으로 매칭한다. (배열 인덱스보다 안전)
 */
const LABANG_HREF_PREFIX = '/report/labang/';

/** objectID → 채널 표시명 맵을 만든다. */
export function parseLbChannelNames(html: string): Map<string, string> {
  const $ = cheerio.load(html);
  const channelByObjectId = new Map<string, string>();

  $(`a[href^="${LABANG_HREF_PREFIX}"]`).each((_, element) => {
    const anchor = $(element);

    const href = anchor.attr('href') ?? '';
    const objectId = href.slice(LABANG_HREF_PREFIX.length).split(/[/?#]/)[0];
    if (!objectId) {
      return;
    }

    // SSR HTML 은 같은 행을 데스크톱용/모바일용으로 두 번 렌더링한다.
    // 데스크톱 행에만 <span class="title"> 과 채널명 텍스트가 함께 들어있고,
    // 모바일용 중복 행은 제목만 있고 채널명이 없다.
    // 따라서 title 이 없는(모바일) 중복 앵커는 건너뛴다.
    const title = anchor.find('span.title').text().trim();
    if (!title) {
      return;
    }

    // 앵커 전체 텍스트에서 제목을 걷어내면 채널 표시명만 남는다.
    // (CSS 모듈 클래스는 해시라 바뀔 수 있어 'title' 클래스와 텍스트 차집합으로 처리)
    const fullText = anchor.text().trim();
    const channel = fullText.startsWith(title)
      ? fullText.slice(title.length).trim()
      : '';

    if (channel) {
      channelByObjectId.set(objectId, channel);
    }
  });

  return channelByObjectId;
}
