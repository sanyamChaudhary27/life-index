import { describe, expect, it, vi } from "vitest";

// Allow importing the server-only snapshot/model modules inside the test runner.
vi.mock("server-only", () => ({}));

import { buildDiscoveries } from "../discoveries";
import { medianAge } from "../discoveries";
import { getLocation, getPeers, getWorld } from "../model";
import { buildSnapshot, resolveBirthInstant, type BirthInput } from "../snapshot";

const NOW = Date.UTC(2026, 11, 30, 12, 0, 0);
const world = getWorld();
const peers = getPeers();

function run(input: BirthInput, now: number, when: "today" | "then" = "today") {
  const snapshot = buildSnapshot(input, now);
  const country = input.countryId === world.id ? world : getLocation(input.countryId);
  return { snapshot, discoveries: buildDiscoveries({ snapshot, world, country, peers, when }) };
}

function expectClean(list: ReturnType<typeof buildDiscoveries>) {
  for (const d of list) {
    expect(d.id).toBeTruthy();
    expect(d.label.length).toBeGreaterThan(2);
    expect(d.headline.length).toBeGreaterThan(2);
    expect(d.body.length).toBeGreaterThan(20);
    for (const field of [d.label, d.headline, d.body, d.footnote ?? ""]) {
      expect(field, `${d.id}: ${field}`).not.toMatch(/undefined|NaN|Infinity|null/);
    }
  }
}

describe("dynamic discoveries", () => {
  it("produces a rich, ordered deck for a typical birth", () => {
    const input: BirthInput = {
      birthDate: "1995-05-14",
      birthTime: "14:37",
      timeZone: "Asia/Kolkata",
      countryId: 356,
      sex: "total",
    };
    const { discoveries } = run(input, NOW);
    expectClean(discoveries);
    expect(discoveries.length).toBeGreaterThanOrEqual(13);

    const ids = discoveries.map((d) => d.id);
    for (const expected of [
      "birth-day-crowd",
      "birth-minute",
      "median-human",
      "median-country",
      "climb-pace",
      "climbed-since-birth",
      "net-growth",
      "cohort-survival",
      "centenarians",
      "world-then",
      "home-vs-world",
      "home-growth",
      "country-population-rank",
      "birth-around-world",
      "solar-distance",
      "younger-than-you",
    ]) {
      expect(ids, `missing ${expected}`).toContain(expected);
    }

    // Ordered by weight, with the top few flagged as featured candidates.
    for (let i = 1; i < discoveries.length; i++) {
      expect(discoveries[i - 1].weight).toBeGreaterThanOrEqual(discoveries[i].weight);
    }
    expect(discoveries.slice(0, 6).every((d) => d.featured)).toBe(true);

    const crowd = discoveries.find((d) => d.id === "birth-day-crowd")!;
    expect(crowd.body).toContain("14 May 1995");
    expect(crowd.body).toContain("India");
    expect(crowd.body).toMatch(/about as many people as live in|times the population/);

    const minute = discoveries.find((d) => d.id === "birth-minute")!;
    expect(minute.body).toContain("14:37");
    expect(minute.headline).toMatch(/babies/);

    const clock = discoveries.find((d) => d.id === "birth-around-world")!;
    expect(clock.headline).toMatch(/UTC$/);
    expect(clock.body).toContain("Tokyo");
    expect(clock.body).toContain("Kiritimati");
  });

  it("handles a leap-day birth with time unknown", () => {
    const input: BirthInput = {
      birthDate: "1952-02-29",
      birthTime: null,
      timeZone: "Europe/Berlin",
      countryId: 276,
      sex: "female",
    };
    const { discoveries } = run(input, NOW);
    expectClean(discoveries);
    const leap = discoveries.find((d) => d.id === "leap-day");
    expect(leap).toBeDefined();
    expect(leap!.headline).toContain("29 February");
    expect(leap!.body).toContain("1,461");

    // Without a recorded time there is no around-the-world clock finding, but
    // the unrecorded-minute finding replaces it.
    expect(discoveries.some((d) => d.id === "birth-around-world")).toBe(false);
    const minute = discoveries.find((d) => d.id === "birth-minute");
    expect(minute?.label).toBe("Your unrecorded minute");
    expect(minute?.body).toContain("even if nobody wrote down which");
  });

  it("stays honest and useful for someone born before 1950", () => {
    const input: BirthInput = {
      birthDate: "1940-03-02",
      birthTime: null,
      timeZone: "Europe/Berlin",
      countryId: 276,
      sex: "female",
    };
    const { snapshot, discoveries } = run(input, NOW);
    expect(snapshot.sinceBirth).toBeNull();
    expectClean(discoveries);
    const ids = discoveries.map((d) => d.id);
    expect(ids).not.toContain("birth-day-crowd");
    expect(ids).not.toContain("net-growth");
    expect(ids).not.toContain("cohort-survival");
    for (const expected of ["median-human", "climb-pace", "solar-distance", "younger-than-you", "home-vs-world"]) {
      expect(ids, `missing ${expected}`).toContain(expected);
    }
    expect(discoveries.length).toBeGreaterThanOrEqual(5);
  });

  it("describes a saved moment at the birth instant using past-tense wording", () => {
    const input: BirthInput = {
      birthDate: "1995-05-14",
      birthTime: "14:37",
      timeZone: "Asia/Kolkata",
      countryId: 356,
      sex: "total",
    };
    const birthUtc = resolveBirthInstant(input);
    const { snapshot, discoveries } = run(input, birthUtc, "then");
    expect(snapshot.birth.ageYears).toBeCloseTo(0, 6);
    expectClean(discoveries);
    const ids = discoveries.map((d) => d.id);
    expect(ids).toContain("birth-day-crowd");
    expect(ids).toContain("centenarians");
    expect(ids).toContain("median-human");
    expect(ids).not.toContain("solar-distance");
    expect(ids).not.toContain("climbed-since-birth");
    for (const d of discoveries) {
      // Saved-moment wording must never claim to describe "today".
      expect(d.body, `${d.id} leaks "today"`).not.toMatch(/\btoday\b/i);
      expect(d.footnote ?? "", `${d.id} footnote leaks "today"`).not.toMatch(/\btoday\b/i);
    }
    const median = discoveries.find((d) => d.id === "median-human")!;
    expect(median.body).toContain("alive that day");
  });

  it("computes median living age from the UN age structure", () => {
    const med = medianAge(world, NOW);
    // The world's median age is around 30–31 in the 2026 UN medium variant.
    expect(med).toBeGreaterThan(28);
    expect(med).toBeLessThan(34);
    // A younger population has a lower median than the world.
    const niger = getLocation(562);
    expect(medianAge(niger, NOW)).toBeLessThan(med);
  });
});
