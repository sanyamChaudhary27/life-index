/** Shared (server + client) types for dynamic discoveries. */

export type DiscoveryCategory = "birth" | "climb" | "world" | "place" | "time";
export type DiscoveryTone = "gold" | "mint" | "sky" | "rose";

export interface Discovery {
  id: string;
  category: DiscoveryCategory;
  /** Small kicker above the headline, e.g. "Your first day". */
  label: string;
  /** Big editorial headline, e.g. "One of 370K". */
  headline: string;
  /** Explanatory sentence with the full numbers. */
  body: string;
  footnote?: string;
  tone: DiscoveryTone;
  /** Higher = more surprising; controls ordering and hero candidates. */
  weight: number;
  /** True for the top few discoveries, which make good featured picks. */
  featured?: boolean;
}

export const DISCOVERY_CATEGORIES: { value: DiscoveryCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "birth", label: "Your arrival" },
  { value: "climb", label: "Your climb" },
  { value: "world", label: "The world" },
  { value: "place", label: "Your place" },
  { value: "time", label: "Time & space" },
];

export const DISCOVERY_CATEGORY_LABEL: Record<DiscoveryCategory, string> = {
  birth: "Your arrival",
  climb: "Your climb",
  world: "The world",
  place: "Your place",
  time: "Time & space",
};
