// src/components/DidYouMeanSuggestions.tsx
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type SuggestionRow = { suggestion: string; sim: number };

export function DidYouMeanSuggestions({
  query,
  onPick,
  className = "",
}: {
  query: string;
  onPick: (value: string) => void;
  className?: string;
}) {
  const q = (query || "").trim();

  const { data = [], isLoading } = useQuery<SuggestionRow[]>({
    queryKey: ["did_you_mean", q],
    enabled: q.length > 0,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("did_you_mean", {
        q,
        max_suggestions: 5,
        threshold: 0.35,
      });
      if (error) throw error;
      return (data ?? []) as SuggestionRow[];
    },
  });

  if (isLoading || data.length === 0) return null;

  return (
    <div
      className={`mt-4 text-sm ${className}`}
      aria-live="polite" // announce when suggestions appear
    >
      <span className="text-muted-foreground mr-2">Did you mean:</span>
      {data.map((s) => (
        <button
          key={s.suggestion}                // more stable than index
          type="button"                     // IMPORTANT: don't submit any wrapping form
          onClick={() => onPick(s.suggestion)}
          className="inline-flex items-center gap-1 rounded-full border px-3 py-1 mr-2 mb-2 hover:bg-muted"
          aria-label={`Search for ${s.suggestion}`}
          title={`Similarity: ${s.sim.toFixed(2)}`}
        >
          {s.suggestion}
        </button>
      ))}
    </div>
  );
}
