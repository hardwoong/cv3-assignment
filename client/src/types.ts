export type ApiType = "live" | "homeshopping";

// 서버(/api/broadcasts)가 내려주는 방송 한 건의 형태.
export interface Broadcast {
  rankNo: number;
  sourceId: string;
  title: string;
  platformName: string;
  category: string | null;
  startedAt: string; // ISO 8601
  endedAt: string | null;
  viewCount: number | null;
  salesCount: number | null;
  salesAmount: number | null;
  // true 면 지표 null 은 로그인 필요로 표시한다.
  masked: boolean;
  productCount: number;
}

export interface BroadcastsResponse {
  type: ApiType;
  items: Broadcast[];
}
