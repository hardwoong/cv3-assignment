import { useEffect, useState } from "react";
import type { ApiType, Broadcast } from "./types";
import { fetchBroadcasts } from "./api";
import BroadcastTable from "./components/BroadcastTable";
import TypeToggle from "./components/TypeToggle";

function App() {
  const [type, setType] = useState<ApiType>("live");
  const [items, setItems] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    fetchBroadcasts(type)
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [type]);

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="mb-4 text-xl font-bold">라방 · 홈쇼핑 랭킹</h1>

      <TypeToggle value={type} onChange={setType} />

      {loading && <p className="text-gray-500">불러오는 중…</p>}
      {error && <p className="text-red-500">에러: {error}</p>}
      {!loading && !error && <BroadcastTable type={type} items={items} />}
    </div>
  );
}

export default App;
