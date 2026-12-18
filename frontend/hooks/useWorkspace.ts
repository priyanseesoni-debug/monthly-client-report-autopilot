import { useEffect, useState } from "react";
import { load } from "../services/store";
export function useWorkspace() {
  const [state, set] = useState<Awaited<ReturnType<typeof load>>>(),
    [error, fail] = useState("");
  useEffect(() => {
    let alive = true;
    load()
      .then((x) => {
        if (alive) set(x);
      })
      .catch((e) => fail(String(e)));
    return () => {
      alive = false;
    };
  }, []);
  return { state, error };
}
