/**
 * Dynamic "whoa" discoveries: computed, per-person findings that turn the
 * demographic model into surprising, shareable facts. Pure TypeScript — the
 * server calls `buildDiscoveries` and hands the results to client components.
 */
import { MS_PER_YEAR, birthsOnDate, buildPyramid, liveStats, populationAt, type LocationModel } from "./engine";
import type { Discovery, DiscoveryTone } from "./discovery-types";
import { formatFixed, formatInt, formatShare } from "./format";
import type { RankSnapshotData } from "./snapshot";
import { dayKeyInZone, formatTimeInZone } from "./time";

export type { Discovery, DiscoveryCategory, DiscoveryTone } from "./discovery-types";

export interface PeerPlace {
  id: number;
  name: string;
  /** 1 July population for each year from `startYear` to `endYear`. */
  pop: number[];
}

export interface PeersData {
  version: string;
  builtAt: string;
  startYear: number;
  endYear: number;
  worldId: number;
  places: PeerPlace[];
}

export interface DiscoveryInput {
  snapshot: RankSnapshotData;
  world: LocationModel;
  country: LocationModel;
  peers: PeersData;
  /** Wording for "now": "today" for live snapshots, "then" for saved moments. */
  when?: "today" | "then";
}

const ORBIT_KM_PER_YEAR = 939_900_000; // Earth's mean orbital path per Julian year
const SUN_DISTANCE_KM = 149_597_870.7; // one astronomical unit

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

function shortCount(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e5) return `${Math.round(n / 1e3)}K`;
  return formatInt(n);
}

function peopleWords(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1)} million`;
  if (abs >= 1e4) return `${Math.round(n / 1e3)} thousand`;
  return formatInt(n);
}

function ordinal(n: number): string {
  const v = Math.round(n);
  const mod100 = v % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${v}th`;
  switch (v % 10) {
    case 1:
      return `${v}st`;
    case 2:
      return `${v}nd`;
    case 3:
      return `${v}rd`;
    default:
      return `${v}th`;
  }
}

function years(n: number): string {
  return formatFixed(Math.abs(n), 1);
}

function numberWord(n: number): string {
  return n >= 10 ? formatInt(n) : formatFixed(n, 1);
}

// ---------------------------------------------------------------------------
// Peer population helpers (country comparisons without loading all 237 files)
// ---------------------------------------------------------------------------

const JUL1_OFFSET = Date.UTC(2000, 6, 1) - Date.UTC(2000, 0, 1);

function jul1Utc(year: number): number {
  return Date.UTC(year, 0, 1) + JUL1_OFFSET;
}

function peerPopAt(peers: PeersData, place: PeerPlace, t: number): number {
  const n = place.pop.length;
  if (n === 0) return 0;
  const year = new Date(t).getUTCFullYear();
  let y = t >= jul1Utc(year) ? year : year - 1;
  y = Math.min(peers.endYear - 1, Math.max(peers.startYear, y));
  const i0 = Math.min(n - 1, Math.max(0, y - peers.startYear));
  const i1 = Math.min(n - 1, i0 + 1);
  const w = Math.max(0, Math.min(1, (t - jul1Utc(y)) / (jul1Utc(y + 1) - jul1Utc(y))));
  return place.pop[i0] * (1 - w) + place.pop[i1] * w;
}

interface RankedPlace {
  place: PeerPlace;
  pop: number;
}

function rankedPlacesAt(peers: PeersData, t: number, excludeId?: number): RankedPlace[] {
  return peers.places
    .filter((p) => p.id !== excludeId)
    .map((place) => ({ place, pop: peerPopAt(peers, place, t) }))
    .filter((p) => p.pop > 0)
    .sort((a, b) => b.pop - a.pop);
}

function placeRankAt(peers: PeersData, id: number, t: number): { rank: number; pop: number } | null {
  const ranked = rankedPlacesAt(peers, t);
  const idx = ranked.findIndex((r) => r.place.id === id);
  if (idx < 0) return null;
  return { rank: idx + 1, pop: ranked[idx].pop };
}

/**
 * Turn a headcount into a human comparison with real countries, e.g.
 * "about as many people as live in Iceland today" or "about 4.1 times the
 * population of India then". Returns null when no comparison is meaningful.
 */
export function comparisonPhrase(
  count: number,
  t: number,
  peers: PeersData,
  excludeId: number,
  when: "today" | "then" = "today",
): string | null {
  if (!(count > 0) || peers.places.length === 0) return null;
  const ranked = rankedPlacesAt(peers, t, excludeId);
  if (ranked.length === 0) return null;
  const liveWord = when === "today" ? "today" : "then";
  const liveVerb = when === "today" ? "live" : "lived";
  const largest = ranked[0];

  if (count >= largest.pop * 1.15) {
    const mult = count / largest.pop;
    const rounded = mult >= 10 ? Math.round(mult) : Number(mult.toFixed(1));
    return `about ${numberWord(rounded)} times the population of ${largest.place.name} ${liveWord}`;
  }

  let best = ranked[0];
  let bestScore = Infinity;
  for (const r of ranked) {
    const score = Math.abs(Math.log(count / Math.max(1, r.pop)));
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  const ratio = count / Math.max(1, best.pop);
  if (ratio >= 0.8 && ratio <= 1.25) {
    return `about as many people as ${liveVerb} in ${best.place.name} ${liveWord}`;
  }
  if (ratio > 1.25) {
    const below = ranked.find((r) => r.pop <= count);
    if (below) {
      const r2 = count / Math.max(1, below.pop);
      if (r2 <= 1.8) return `more people than ${liveVerb} in ${below.place.name} ${liveWord}`;
      const rounded = r2 >= 10 ? Math.round(r2) : Number(r2.toFixed(1));
      return `about ${numberWord(rounded)} times the population of ${below.place.name} ${liveWord}`;
    }
    return null;
  }
  const above = [...ranked].reverse().find((r) => r.pop >= count);
  if (above && ratio >= 0.45) {
    return `roughly ${Math.round(ratio * 100)}% of the population of ${above.place.name} ${liveWord}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Age-structure helpers
// ---------------------------------------------------------------------------

/** Median living age (years) from the single-year age structure at instant t. */
export function medianAge(model: LocationModel, t: number): number {
  const groups = buildPyramid(model, t, 1);
  let total = 0;
  for (const g of groups) total += g.male + g.female;
  if (total <= 0) return 0;
  const half = total / 2;
  let cum = 0;
  for (const g of groups) {
    const n = g.male + g.female;
    if (cum + n >= half) {
      const frac = n > 0 ? (half - cum) / n : 0;
      return g.ageStart >= 100 ? 100 + frac * 10 : g.ageStart + frac;
    }
    cum += n;
  }
  return 100;
}

function childShareUnder15(model: LocationModel, t: number): number {
  const groups = buildPyramid(model, t, 1);
  let total = 0;
  let children = 0;
  for (const g of groups) {
    const n = g.male + g.female;
    total += n;
    if (g.ageStart < 15) children += n;
  }
  return total > 0 ? children / total : 0;
}

function centenarians(model: LocationModel, t: number): number {
  const groups = buildPyramid(model, t, 1);
  const open = groups[groups.length - 1];
  return open ? open.male + open.female : 0;
}

// ---------------------------------------------------------------------------
// The discoveries
// ---------------------------------------------------------------------------

interface Draft {
  id: string;
  category: Discovery["category"];
  label: string;
  headline: string;
  body: string;
  footnote?: string;
  tone: DiscoveryTone;
  weight: number;
}

function zoneClock(b: number, zone: string): { time: string; day: string } {
  return { time: formatTimeInZone(b, zone), day: dayKeyInZone(b, zone) };
}

function compareDayKeys(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function buildDiscoveries(input: DiscoveryInput): Discovery[] {
  const { snapshot: s, world, country, peers } = input;
  const when = input.when ?? "today";
  const isToday = when === "today";
  const nowWord = isToday ? "today" : "then";
  const nowCap = isToday ? "Today" : "By that moment";
  const nowIs = isToday ? "is" : "was";
  const aliveNow = isToday ? "alive right now" : "alive at that moment";
  const aliveDay = isToday ? "alive today" : "alive that day";

  const T = s.now;
  const b = s.birth.utcMs;
  const age = s.birth.ageYears;
  const since = s.sinceBirth;
  const birthYear = new Date(b).getUTCFullYear();
  const hasHistory = since !== null && birthYear >= world.startYear;
  const realCountry = s.birth.countryId !== s.meta.worldId && country.id !== world.id;
  const countryName = s.birth.countryName;
  const worldTotal = s.variants.world_total;
  const countryTotal = s.variants.country_total;
  const drafts: Draft[] = [];

  const add = (d: Draft) => drafts.push(d);
  const compare = (count: number, excludeCountry = true) =>
    comparisonPhrase(count, T, peers, excludeCountry ? s.birth.countryId : -1, when);

  // 1. Born on a leap day -------------------------------------------------
  if (s.birth.date.endsWith("-02-29")) {
    const births = hasHistory ? birthsOnDate(world, b) : 0;
    add({
      id: "leap-day",
      category: "birth",
      label: "Leap-day arrival",
      headline: "Born on 29 February",
      body:
        (hasHistory
          ? `You arrived on a date that exists only once every four years — one of roughly ${formatInt(births)} babies born around the world that day. `
          : "You arrived on a date that exists only once every four years. ") +
        "A full lap back to your calendar birthday takes 1,461 days.",
      footnote: hasHistory
        ? "The leap year's UN births are spread evenly across its 366 days."
        : "Leap-day births are rare: roughly 1 in 1,461 people are born on 29 February.",
      tone: "rose",
      weight: 88,
    });
  }

  // 2. The crowd you arrived with ----------------------------------------
  if (hasHistory) {
    const births = birthsOnDate(world, b);
    const countryBirths = realCountry ? birthsOnDate(country, b) : 0;
    const phrase = compare(births);
    add({
      id: "birth-day-crowd",
      category: "birth",
      label: "Your first day",
      headline: `One of ${shortCount(births)}`,
      body:
        `An estimated ${formatInt(births)} babies were born around the world on ${s.birth.localDateLabel} — the day you arrived` +
        (realCountry && countryBirths > 0
          ? `, about ${formatInt(countryBirths)} of them in ${countryName}.`
          : ".") +
        (phrase ? ` That single day's arrivals were ${phrase}.` : ""),
      footnote: "Daily births: the year's UN total spread evenly across the days of the year.",
      tone: "gold",
      weight: 98,
    });
  }

  // 3. Your birth minute --------------------------------------------------
  if (hasHistory) {
    const rate = liveStats(world, b);
    const perMinute = rate.birthsPerDay / 1440;
    const deathsPerMinute = rate.deathsPerDay / 1440;
    if (s.birth.time) {
      add({
        id: "birth-minute",
        category: "birth",
        label: "Your birth minute",
        headline: `${formatInt(perMinute)} babies`,
        body:
          `were born somewhere on Earth in the same minute you were (${s.birth.localTimeLabel} on ${s.birth.localDateLabel}). ` +
          `While you took your first breath, about ${formatInt(deathsPerMinute)} other people somewhere drew their last.`,
        footnote: "Births and deaths in your birth minute are the UN's annual flows spread evenly across the year.",
        tone: "sky",
        weight: 87,
      });
    } else {
      add({
        id: "birth-minute",
        category: "birth",
        label: "Your unrecorded minute",
        headline: `${formatInt(perMinute)} a minute`,
        body:
          `On your birth day, about ${formatInt(perMinute)} babies were born every minute — and roughly ${formatInt(deathsPerMinute)} people died in each one. ` +
          "One of those minutes was yours, even if nobody wrote down which.",
        footnote:
          "UN annual flows are spread evenly across the year. Without a recorded minute we place you at 00:00 in your birthplace.",
        tone: "sky",
        weight: 82,
      });
    }
  }

  // 4. You vs the median human -------------------------------------------
  {
    const med = medianAge(world, T);
    const diff = age - med;
    let headline: string;
    let body: string;
    if (Math.abs(diff) < 0.05) {
      headline = "Almost exactly median";
      body = `The median person ${aliveDay} is ${formatFixed(med, 1)} years old — and so, to the month, are you. You are dead centre in the story of us.`;
    } else if (age < 0.1) {
      headline = `${years(diff)} yrs younger`;
      body = `The median person ${aliveDay} is ${formatFixed(med, 1)} years old — that's how far ahead of the newborn you the human race already is. Half of everyone on Earth is older than ${formatFixed(med, 1)}.`;
    } else if (diff > 0) {
      headline = `${years(diff)} yrs older`;
      body = `The median person ${aliveDay} is ${formatFixed(med, 1)} years old. At ${formatFixed(age, 1)} years old, you are older than half of everyone on Earth — by ${years(diff)} years.`;
    } else {
      headline = `${years(diff)} yrs younger`;
      body = `The median person ${aliveDay} is ${formatFixed(med, 1)} years old. At ${formatFixed(age, 1)} years old, you are ${years(diff)} years younger than the typical human — half of everyone on Earth is older than that.`;
    }
    add({
      id: "median-human",
      category: "birth",
      label: "You vs the median human",
      headline,
      body,
      footnote: "Median living age is read from the UN single-age world structure and interpolated between single years.",
      tone: "mint",
      weight: 95,
    });
  }

  // 5. You vs the median person at home ----------------------------------
  if (realCountry) {
    const medHome = medianAge(country, T);
    const medWorld = medianAge(world, T);
    const diff = age - medHome;
    let body: string;
    if (Math.abs(diff) < 0.05) {
      body = `The median person in ${countryName} is ${formatFixed(medHome, 1)} years old — almost exactly your age. That's ${years(age - medWorld)} ${age >= medWorld ? "older" : "younger"} than the global median of ${formatFixed(medWorld, 1)}.`;
    } else if (diff > 0) {
      body = `The median person in ${countryName} is ${formatFixed(medHome, 1)} years old — you are ${years(diff)} years older than the typical resident. The global median is ${formatFixed(medWorld, 1)}.`;
    } else {
      body = `The median person in ${countryName} is ${formatFixed(medHome, 1)} years old — you are ${years(diff)} years younger than the typical resident. The global median is ${formatFixed(medWorld, 1)}.`;
    }
    add({
      id: "median-country",
      category: "place",
      label: `You vs the typical person in ${countryName}`,
      headline: `${years(diff)} yrs ${diff >= 0 ? "older" : "younger"}`,
      body,
      footnote: "Median ages come from the UN age structure for your birth country and for the world at the snapshot instant.",
      tone: "rose",
      weight: 72,
    });
  }

  // 6. Your daily climb ---------------------------------------------------
  {
    const momentum = worldTotal.olderDeathsPerDay;
    if (momentum > 1) {
      const secPerPlace = 86_400 / momentum;
      const pace =
        secPerPlace < 60
          ? `${numberWord(secPerPlace)} seconds`
          : secPerPlace < 3600
            ? `${numberWord(secPerPlace / 60)} minutes`
            : `${numberWord(secPerPlace / 3600)} hours`;
      add({
        id: "climb-pace",
        category: "climb",
        label: "Your daily climb",
        headline: `One place every ${pace}`,
        body:
          (isToday
            ? `About ${formatInt(momentum)} people older than you are expected to die each day from this moment on — so your seniority rank climbs by roughly ${formatInt(momentum)} places a day without you lifting a finger. `
            : `About ${formatInt(momentum)} people older than you were expected to die each day from that moment on — so your seniority rank was climbing by roughly ${formatInt(momentum)} places a day without you lifting a finger. `) +
          `That's one place every ${pace}.`,
        footnote: "Expected deaths among people older than you over the next 24 hours, from UN WPP 2024.",
        tone: "gold",
        weight: 93,
      });
    }
  }

  // 7. Places climbed since birth ----------------------------------------
  if (hasHistory && s.rankAtBirth !== null && age >= 0.05) {
    const startOlder = Math.max(0, s.rankAtBirth - 1);
    const climbed = startOlder - worldTotal.older;
    if (climbed >= 1000) {
      const phrase = compare(climbed);
      add({
        id: "climbed-since-birth",
        category: "climb",
        label: "Overtaken since you arrived",
        headline: `+${shortCount(climbed)} places`,
        body:
          `On the day you were born, about ${peopleWords(startOlder)} people were older than you. ${nowCap} that number ${nowIs} about ${peopleWords(worldTotal.older)} — ` +
          `you've moved ahead of about ${peopleWords(climbed)} people.` +
          (phrase ? ` That's ${phrase}.` : ""),
        footnote: "Places climbed = people older than you at birth minus people older than you at this instant.",
        tone: "mint",
        weight: 86,
      });
    }
  }

  // 8. Net growth while you've been alive ---------------------------------
  if (since && age >= 1 / 365) {
    const net = since.birthsSince - since.deathsSince;
    const phrase = compare(Math.abs(net));
    const span = isToday ? "Since your first breath" : "Between your first breath and that moment";
    add({
      id: "net-growth",
      category: "world",
      label: "While you've been alive",
      headline: `${net >= 0 ? "+" : "−"}${shortCount(net)} people`,
      body:
        `${span}, about ${peopleWords(since.birthsSince)} babies have been born and ${peopleWords(since.deathsSince)} people have died — ` +
        `a net ${net >= 0 ? "gain" : "change"} of ${peopleWords(net)}.` +
        (phrase ? ` That's ${phrase}.` : ""),
      footnote: "Cumulative UN births and deaths between your birth instant and the snapshot instant, spread evenly within each year.",
      tone: "mint",
      weight: 84,
    });
  }

  // 9. Your birth-year club ----------------------------------------------
  if (hasHistory && age >= 2 && age < 100) {
    const yi = birthYear - world.startYear;
    const birthsInYear = world.births[yi];
    const groups = buildPyramid(world, T, 1);
    const band = groups[Math.min(100, Math.floor(age))];
    const cohortNow = band ? band.male + band.female : 0;
    const survival = birthsInYear > 0 ? cohortNow / birthsInYear : 0;
    if (birthsInYear > 0 && cohortNow > 0 && survival > 0.01 && survival < 0.999) {
      const pct = Math.max(1, Math.min(99, Math.round(survival * 100)));
      const phrase = compare(cohortNow);
      const stillVerb = isToday ? "are" : "were";
      add({
        id: "cohort-survival",
        category: "world",
        label: "Your birth-year club",
        headline: `${pct}% still here`,
        body:
          `Of the roughly ${peopleWords(birthsInYear)} babies born in ${birthYear}, about ${peopleWords(cohortNow)} ${stillVerb} still alive ${nowWord} — ` +
          `roughly ${pct}% of your birth-year peers.` +
          (phrase ? ` That's ${phrase}.` : ""),
        footnote: `Peers are approximated by comparing UN births in ${birthYear} with the ${isToday ? "current" : "then-current"} single-year age band for your age; migration and age rounding make this rough.`,
        tone: "sky",
        weight: 91,
      });
    }
  }

  // 10. Centenarians, then and now ----------------------------------------
  if (hasHistory) {
    const then100 = centenarians(world, b);
    const now100 = centenarians(world, T);
    if (then100 > 1000 && now100 > 0) {
      const ratio = now100 / then100;
      if (T - b < MS_PER_YEAR || (ratio >= 0.85 && ratio <= 1.15)) {
        add({
          id: "centenarians",
          category: "world",
          label: "The 100+ club",
          headline: `${shortCount(then100)} centenarians`,
          body: `When you arrived, roughly ${peopleWords(then100)} people on Earth had already reached 100 — and you shared the planet with every one of them.`,
          footnote: "People aged 100+ from the UN single-age world structure at your birth instant (the open-ended bucket is an estimate).",
          tone: "rose",
          weight: 80,
        });
      } else {
        add({
          id: "centenarians",
          category: "world",
          label: "The 100+ club, then vs now",
          headline: `${ratio >= 1 ? numberWord(ratio) : numberWord(1 / ratio)}× ${ratio >= 1 ? "more" : "fewer"}`,
          body:
            `On the day you were born, about ${peopleWords(then100)} people on Earth were 100 or older. ${nowCap} the 100+ club stands at roughly ${peopleWords(now100)} — ` +
            `${ratio >= 1 ? numberWord(ratio) + " times" : numberWord(1 / ratio) + " times fewer"} as many.`,
          footnote: "People aged 100+ from the UN single-age world structure at your birth instant and at the snapshot instant.",
          tone: "rose",
          weight: 83,
        });
      }
    }
  }

  // 11. The world's children, then vs now ---------------------------------
  if (hasHistory && age >= 1) {
    const thenShare = childShareUnder15(world, b);
    const nowShare = childShareUnder15(world, T);
    const thenPct = thenShare * 100;
    const nowPct = nowShare * 100;
    const diff = nowPct - thenPct;
    if (Math.abs(diff) >= 0.3) {
      add({
        id: "world-then",
        category: "world",
        label: "Childhood, then vs now",
        headline: `${thenPct.toFixed(1)}% under 15`,
        body: `On the day you were born, ${thenPct.toFixed(1)}% of humanity was under 15. ${nowCap} that share ${nowIs} ${nowPct.toFixed(1)}% — the world ${isToday ? "has" : "had"} grown ${diff < 0 ? "older" : "younger"} around you by ${Math.abs(diff).toFixed(1)} percentage points.`,
        footnote: "Share of the world population aged 0–14 in the UN age structure at your birth instant and at the snapshot instant.",
        tone: "gold",
        weight: 78,
      });
    }
  }

  // 12. Home vs the world -------------------------------------------------
  if (realCountry) {
    const homeShare = countryTotal.youngerShare;
    const worldShare = worldTotal.youngerShare;
    const diffPts = (homeShare - worldShare) * 100;
    if (Math.abs(diffPts) >= 0.5) {
      add({
        id: "home-vs-world",
        category: "place",
        label: "At home vs worldwide",
        headline: `${diffPts >= 0 ? "+" : "−"}${Math.abs(diffPts).toFixed(1)} pts at home`,
        body:
          `You are older than ${formatShare(homeShare)} of people in ${countryName}, compared with ${formatShare(worldShare)} of everyone on Earth. ` +
          `That makes you relatively ${diffPts >= 0 ? "older" : "younger"} at home by ${Math.abs(diffPts).toFixed(1)} percentage points.`,
        footnote: "Compares the 'everyone' split in your birth country with the 'everyone' split worldwide.",
        tone: "sky",
        weight: 76,
      });
    }
  }

  // 13. Your homeland since you arrived -----------------------------------
  if (realCountry && hasHistory && age >= 1) {
    const popAtBirth = populationAt(country, b);
    const popNow = populationAt(country, T);
    const change = popNow - popAtBirth;
    const pct = popAtBirth > 0 ? (change / popAtBirth) * 100 : 0;
    if (Math.abs(pct) >= 0.5) {
      const phrase = comparisonPhrase(Math.abs(change), T, peers, s.birth.countryId, when);
      add({
        id: "home-growth",
        category: "place",
        label: "Your homeland since you arrived",
        headline: `${change >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`,
        body:
          `When you were born, ${countryName} was home to about ${peopleWords(popAtBirth)} people. ${nowCap} it ${isToday ? "has" : "had"} about ${peopleWords(popNow)} — ` +
          `${change >= 0 ? "an increase" : "a decrease"} of ${peopleWords(Math.abs(change))}.` +
          (phrase ? ` That change alone is ${phrase}.` : ""),
        footnote: "Country population at your birth instant versus the snapshot instant, from UN WPP 2024.",
        tone: "rose",
        weight: 74,
      });
    }
  }

  // 14. Your country on the world stage -----------------------------------
  if (realCountry) {
    const nowRank = placeRankAt(peers, s.birth.countryId, T);
    if (nowRank) {
      const totalPlaces = peers.places.length;
      let body: string;
      if (hasHistory && age >= 1) {
        const birthRank = placeRankAt(peers, s.birth.countryId, b);
        body =
          birthRank && birthRank.rank !== nowRank.rank
            ? `On the day you were born, ${countryName} was the ${ordinal(birthRank.rank)} most populous country or area on Earth. ${nowCap} it ${isToday ? "ranks" : "ranked"} ${ordinal(nowRank.rank)} of ${totalPlaces}, with about ${peopleWords(nowRank.pop)} people.`
            : `Among the ${totalPlaces} countries and areas in our data, ${countryName} ranks ${ordinal(nowRank.rank)} by population ${nowWord} — home to about ${peopleWords(nowRank.pop)} people.`;
      } else {
        body = `Among the ${totalPlaces} countries and areas in our data, ${countryName} ranks ${ordinal(nowRank.rank)} by population ${nowWord} — home to about ${peopleWords(nowRank.pop)} people.`;
      }
      add({
        id: "country-population-rank",
        category: "place",
        label: "Your country on the world stage",
        headline: `${ordinal(nowRank.rank)} by population`,
        body,
        footnote: `Population ranking among the ${totalPlaces} countries and areas in UN WPP 2024.`,
        tone: "gold",
        weight: 66,
      });
    }
  }

  // 15. One birth minute, many clocks -------------------------------------
  if (s.birth.time) {
    const utc = zoneClock(b, "UTC");
    const tokyo = zoneClock(b, "Asia/Tokyo");
    const ny = zoneClock(b, "America/New_York");
    const kiri = zoneClock(b, "Pacific/Kiritimati");
    const kiriShift = compareDayKeys(s.birth.date, kiri.day);
    add({
      id: "birth-around-world",
      category: "time",
      label: "Your birth instant, worldwide",
      headline: `${utc.time} UTC`,
      body:
        `When you were born at ${s.birth.localTimeLabel} in ${countryName}, clocks elsewhere read ${tokyo.time} in Tokyo, ${ny.time} in New York and ${kiri.time} in Kiritimati — ` +
        `where it was ${kiriShift > 0 ? "already the next day" : kiriShift < 0 ? "still the day before" : "the same day"}. One instant, several dates.`,
      footnote: "Local times use the IANA historical time-zone database for the exact birth instant.",
      tone: "sky",
      weight: 82,
    });
  }

  // 16. Your ride around the Sun ------------------------------------------
  if (age >= 0.25) {
    const orbits = s.facts.orbits;
    const km = orbits * ORBIT_KM_PER_YEAR;
    const sunTrips = km / SUN_DISTANCE_KM;
    const headline = km >= 1e9 ? `${(km / 1e9).toFixed(1)} billion km` : `${formatInt(km)} km`;
    add({
      id: "solar-distance",
      category: "time",
      label: "Your ride around the Sun",
      headline,
      body:
        `You've ridden Earth around the Sun ${orbits.toFixed(1)} times — covering roughly ${km >= 1e9 ? (km / 1e9).toFixed(2) + " billion" : formatInt(km)} kilometres. ` +
        `That's about ${sunTrips >= 2 ? formatInt(sunTrips) + " trips" : "one trip"} from Earth to the Sun.`,
      footnote: "Illustrative: assumes Earth's average orbital speed and a year of 365.2425 days.",
      tone: "gold",
      weight: 79,
    });
  }

  // 17. Everyone younger than you, as a country ---------------------------
  {
    const younger = worldTotal.younger;
    if (younger >= 50_000_000) {
      const phrase = compare(younger);
      if (phrase) {
        add({
          id: "younger-than-you",
          category: "world",
          label: "Everyone younger than you",
          headline: `${formatShare(worldTotal.youngerShare)} of humanity`,
          body: `About ${peopleWords(younger)} people ${aliveNow} are younger than you. If they formed a country of their own, it would be ${phrase}.`,
          footnote: "Population comparison uses UN WPP 2024 country populations at the snapshot instant.",
          tone: "mint",
          weight: 77,
        });
      }
    }
  }

  drafts.sort((a, b2) => b2.weight - a.weight);
  return drafts.map((d, i) => ({
    ...d,
    featured: i < 6,
  }));
}

/** Convenience for previews: keep the first `limit` discoveries by weight. */
export function topDiscoveries(list: Discovery[], limit: number): Discovery[] {
  return list.slice(0, limit);
}
