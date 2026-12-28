"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { toggleOnboardingItem } from "./actions";

type Item = {
  id: string;
  title: string;
  description: string | null;
  is_completed: boolean;
};

export default function OnboardingClient({ items }: { items: Item[] }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const doneCount = list.filter((i) => i.is_completed).length;

  const handleToggle = async (item: Item) => {
    setBusyId(item.id);
    setError("");
    const nextState = !item.is_completed;
    const res = await toggleOnboardingItem(item.id, nextState);
    setBusyId(null);

    if (res?.error) {
      setError(res.error);
      return;
    }

    setList((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_completed: nextState } : i))
    );

    if (res?.allDone) {
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-mute font-mono">
        <span>PROGRESS</span>
        <span className="text-volt-ink">
          {doneCount} / {list.length} COMPLETED
        </span>
      </div>

      <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-panel">
        {list.map((item) => (
          <button
            key={item.id}
            disabled={busyId === item.id}
            onClick={() => handleToggle(item)}
            className="w-full text-left p-4 flex items-start gap-3 hover:bg-raised/50 transition cursor-pointer disabled:opacity-60"
          >
            {item.is_completed ? (
              <CheckCircle2 className="w-5 h-5 text-volt-ink shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-mute shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p
                className={`text-sm font-medium ${
                  item.is_completed ? "text-mute line-through" : "text-chalk"
                }`}
              >
                {item.title}
              </p>
              {item.description && (
                <p className="text-xs text-mute">{item.description}</p>
              )}
            </div>
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-alert">{error}</p>}
    </div>
  );
}