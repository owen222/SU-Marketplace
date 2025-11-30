// src/components/DidYouMeanSuggestions.tsx
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type SuggestionRow = { suggestion: string; sim: number };

/**
 * DidYouMeanSuggestions Component
 * 
 * Displays "Did you mean?" suggestions based on user's search query.
 * Uses token-based similarity matching via PostgreSQL's did_you_mean_v2 function.
 * 
 * @param query - The current search query string
 * @param onPick - Callback function when user clicks a suggestion
 * @param className - Optional CSS classes for styling
 */

export function DidYouMeanSuggestions({ query, onPick, className = "" }: { query: string; onPick: (value: string) => void; className?: string }) {
  
  // Normalize query by trimming whitespace
  const q = (query || "").trim();

  // Fetch suggestions using TanStack Query for caching and state management
  const { data = [], isLoading } = useQuery({
    queryKey: ["did_you_mean", q],
    enabled: q.length > 0,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("did_you_mean_v2", { 
        q,                     // Search query
        max_suggestions: 5,    // Return top 5 matches
        threshold: 0.35,       // Minimum similarity score (35%)
      });
      if (error) throw error;
      return (data ?? []) as SuggestionRow[];
    },
  });

  // Don't render if loading or no suggestions found
  if (isLoading || data.length === 0) return null;

  return (
    <div className={className} style={{ marginTop: "1rem" }}>
      <span className="font-semibold">Did you mean:</span>
      {data.map((s) => (
        <button
          key={s.suggestion}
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

