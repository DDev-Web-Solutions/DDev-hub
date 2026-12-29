"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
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

  const doneCount = list.filter((i) => i.is_completed).length;

  const handleToggle = async (item: Item) => {
    setBusyId(item.id);
    const nextState = !item.is_completed;
    const res = await toggleOnboardingItem(item.id, nextState);
    setBusyId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    setList((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_completed: nextState } : i))
    );

    if (res?.allDone) {
      toast.success("Onboarding complete! Redirecting to dashboard...");
      router.push("/dashboard");
      router.refresh();
    } else {
      toast.success(
        nextState ? "Marked as completed." : "Marked as incomplete."
      );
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
    </div>
  );
}