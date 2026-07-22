import type { ApiType, BroadcastsResponse } from "./types";

export async function fetchBroadcasts(
  type: ApiType,
): Promise<BroadcastsResponse> {
  const response = await fetch(`/api/broadcasts?type=${type}`);
  if (!response.ok) {
    throw new Error(`요청 실패 (${response.status})`);
  }
  return response.json();
}
