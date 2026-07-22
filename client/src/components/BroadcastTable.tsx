import type { ApiType, Broadcast } from "../types";
import {
  formatCount,
  formatDateTime,
  formatSalesAmount,
  formatText,
  formatViewCount,
} from "../utils/format";

interface Props {
  type: ApiType;
  items: Broadcast[];
}

export default function BroadcastTable({ type, items }: Props) {
  // 라방은 조회수, 홈쇼핑은 시청률 컬럼을 보여준다.
  const viewHeader = type === "live" ? "조회수" : "시청률";

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-gray-300 text-gray-600 text-center">
          <th className="p-2"></th>
          <th className="p-2">방송정보</th>
          <th className="p-2">분류</th>
          <th className="p-2">방송시간</th>
          <th className="p-2 text-right">{viewHeader}</th>
          <th className="p-2 text-right">판매량</th>
          <th className="p-2 text-right">매출액</th>
          <th className="p-2 text-right">상품수</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.sourceId} className="border-b border-gray-100">
            <td className="p-2 text-center">{item.rankNo}</td>
            <td className="p-2">
              <div className="font-medium">{item.title}</div>
              <div className="text-xs text-gray-500">
                {formatText(item.platformName)}
              </div>
            </td>
            <td className="p-2 text-center">{formatText(item.category)}</td>
            <td className="p-2 whitespace-nowrap text-center">
              {formatDateTime(item.startedAt)}
            </td>
            <td className="p-2 text-right">
              {formatViewCount(item.viewCount, item.masked)}
            </td>
            <td className="p-2 text-right">
              {formatCount(item.salesCount, item.masked)}
            </td>
            <td className="p-2 text-right">
              {formatSalesAmount(item.salesAmount, item.masked)}
            </td>
            <td className="p-2 text-right">{formatCount(item.productCount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
