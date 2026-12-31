import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  MS_PER_DAY,
  birthsOnDate,
  birthsPerSecondAt,
  buildPyramid,
  buildTrajectory,
  countLeapDaysBetween,
  cumulativeFlow,
  jan1Ms,
  jul1Ms,
  liveStats,
  milestoneFacts,
  olderThanAt,
  populationAt,
  rankAt,
  timingUncertainty,
  type LocationModel,
} from "../engine";
import { formatOffset, getZonedParts, zonedTimeToUtcMs } from "../time";

const MODEL_DIR = path.join(process.cwd(), "public", "model", "v1");
const world: LocationModel = JSON.parse(fs.readFileSync(path.join(MODEL_DIR, "loc-900.json"), "utf-8"));
const india: LocationModel = JSON.parse(fs.readFileSync(path.join(MODEL_DIR, "loc-356.json"), "utf-8"));
const tuvalu: LocationModel = JSON.parse(fs.readFileSync(path.join(MODEL_DIR, "loc-798.json"), "utf-8"));

const BIRTH_UTC = zonedTimeToUtcMs("1995-05-14", "14:37", "Asia/Kolkata");

describe("model data integrity", () => {
  it("reproduces the published World 2026 totals", () => {
    const yi = 2026 - world.startYear;
    expect(populationAt(world, jan1Ms(2026))).toBe(world.popJan1[yi]);
    // 1 July is day 181 of 365, so the linear Jan-1 model lands within 0.01% of the printed July stock.
    expect(Math.abs(populationAt(world, jul1Ms(2026)) - world.popJul1[yi])).toBeLessThan(500_000);
    expect(world.births[yi]).toBe(132_503_469);
    expect(world.deaths[yi]).toBe(63_637_314);
    const sumAges = world.male[yi].reduce((a, b) => a + b, 0) + world.female[yi].reduce((a, b) => a + b, 0);
    expect(sumAges).toBe(world.popJul1[yi]);
  });

  it("keeps every location's age structure consistent with its 1 July total", () => {
    for (const model of [world, india, tuvalu]) {
      const yi = 2026 - model.startYear;
      const ages = model.male[yi].reduce((a, b) => a + b, 0) + model.female[yi].reduce((a, b) => a + b, 0);
      expect(Math.abs(ages - model.popJul1[yi])).toBeLessThan(Math.max(5000, model.popJul1[yi] * 0.001));
    }
  });
});

describe("seniority rank", () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0);

  it("places a newborn last with rank equal to the living population", () => {
    const r = rankAt(world, "total", BIRTH_UTC, BIRTH_UTC);
    expect(r.seniorityRank).toBeCloseTo(populationAt(world, BIRTH_UTC), 0);
    expect(r.younger).toBe(0);
    expect(r.older).toBeCloseTo(populationAt(world, BIRTH_UTC) - 1, 3);
  });

  it("accounts for every living person exactly once", () => {
    for (const sex of ["total", "male", "female"] as const) {
      for (const model of [world, india, tuvalu]) {
        const r = rankAt(model, sex, BIRTH_UTC, now);
        expect(r.older + r.younger + 1).toBeCloseTo(r.total, 5);
        expect(r.seniorityRank).toBeCloseTo(r.older + 1, 8);
        expect(r.youthRank).toBeCloseTo(r.younger + 1, 8);
        expect(r.older).toBeGreaterThan(0);
        expect(r.younger).toBeGreaterThan(0);
      }
    }
  });

  it("improves monotonically as time passes (older people only die)", () => {
    let previous = Infinity;
    for (let t = BIRTH_UTC; t <= now; t += 45 * MS_PER_DAY) {
      const older = olderThanAt(world, "total", BIRTH_UTC, t);
      expect(older).toBeLessThanOrEqual(previous + 1e-3);
      previous = older;
    }
  });

  it("is monotone across the birth-year interpolation knot", () => {
    // Born shortly after 1 July 2026: the knot at birth is inside the current anchor interval.
    const recentBirth = zonedTimeToUtcMs("2026-07-02", "10:00", "Asia/Kolkata");
    const start = recentBirth;
    let previous = Infinity;
    for (let t = start; t <= now; t += 5 * MS_PER_DAY) {
      const older = olderThanAt(world, "total", recentBirth, t);
      expect(older).toBeLessThanOrEqual(previous + 1e-3);
      previous = older;
    }
    const atBirth = rankAt(world, "total", recentBirth, recentBirth);
    expect(atBirth.younger).toBe(0);
  });

  it("splits the same age bucket monotonically within a day", () => {
    const base = zonedTimeToUtcMs("1995-05-14", "00:00", "Asia/Kolkata");
    const early = rankAt(world, "total", base, now);
    const later = rankAt(world, "total", base + 12 * 3600_000, now);
    // A person born later is younger -> more people are older -> larger rank number.
    expect(later.seniorityRank).toBeGreaterThan(early.seniorityRank);
    const birthsInHalfDay = (world.births[1995 - world.startYear] / 365) * 0.5;
    // Same order of magnitude as half a day of world births (the bucket also mixes adjacent birth years).
    const delta = later.seniorityRank - early.seniorityRank;
    expect(delta).toBeGreaterThan(birthsInHalfDay * 0.7);
    expect(delta).toBeLessThan(birthsInHalfDay * 1.1);
  });

  it("agrees with population.io-style intuition: a 1995-born Indian is roughly mid-pack", () => {
    const r = rankAt(world, "total", BIRTH_UTC, now);
    expect(r.olderShare).toBeGreaterThan(0.35);
    expect(r.olderShare).toBeLessThan(0.6);
    const olderBornLater = rankAt(world, "total", BIRTH_UTC + 365 * MS_PER_DAY, now);
    // Someone born a year later is younger, so a larger share of living people is older than them.
    expect(olderBornLater.olderShare).toBeGreaterThan(r.olderShare);
  });

  it("keeps country ranks inside country totals and smaller than world counts", () => {
    const w = rankAt(world, "total", BIRTH_UTC, now);
    const c = rankAt(india, "total", BIRTH_UTC, now);
    expect(w.older).toBeGreaterThan(c.older);
    expect(c.total).toBeLessThan(w.total);
    expect(c.seniorityRank).toBeLessThanOrEqual(c.total);
  });

  it("adds male and female older counts to the total (within rounding)", () => {
    const total = olderThanAt(world, "total", BIRTH_UTC, now);
    const male = olderThanAt(world, "male", BIRTH_UTC, now);
    const female = olderThanAt(world, "female", BIRTH_UTC, now);
    expect(Math.abs(male + female - total)).toBeLessThan(5);
  });

  it("handles centenarians and extremely old birth dates without NaNs", () => {
    const b = zonedTimeToUtcMs("1918-03-01", "06:00", "Europe/London");
    const r = rankAt(world, "total", b, now);
    expect(Number.isFinite(r.seniorityRank)).toBe(true);
    expect(r.seniorityRank).toBeGreaterThan(1);
    expect(r.seniorityRank).toBeLessThan(5_000_000);
    const b2 = zonedTimeToUtcMs("1900-01-01", "00:00", "UTC");
    const r2 = rankAt(world, "total", b2, now);
    expect(Number.isFinite(r2.seniorityRank)).toBe(true);
    expect(r2.seniorityRank).toBeGreaterThanOrEqual(1);
  });
});

describe("trajectory, pyramid and live stats", () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0);

  it("builds a strictly improving life trajectory from birth to now", () => {
    const pts = buildTrajectory(world, "total", BIRTH_UTC, now);
    expect(pts[0].label).toBe("Born");
    expect(pts[pts.length - 1].label).toBe("Now");
    expect(pts[0].rank).toBeCloseTo(populationAt(world, BIRTH_UTC), 0);
    for (let i = 1; i < pts.length; i++) {
      expect(pts[i].t).toBeGreaterThan(pts[i - 1].t);
      expect(pts[i].rank).toBeLessThanOrEqual(pts[i - 1].rank);
    }
    expect(pts[pts.length - 1].rank).toBeCloseTo(rankAt(world, "total", BIRTH_UTC, now).seniorityRank, 0);
  });

  it("builds a pyramid that sums to roughly the living population", () => {
    const groups = buildPyramid(world, now, 5);
    expect(groups).toHaveLength(21);
    const sum = groups.reduce((a, g) => a + g.male + g.female, 0);
    expect(Math.abs(sum - populationAt(world, now)) / populationAt(world, now)).toBeLessThan(0.001);
    expect(groups[groups.length - 1].label).toBe("100+");
  });

  it("derives live counters that match annual totals", () => {
    const live = liveStats(world, now);
    const yi = 2026 - world.startYear;
    expect(live.birthsPerSecond).toBeCloseTo(world.births[yi] / (365 * 86400), 1);
    expect(live.deathsPerSecond).toBeCloseTo(world.deaths[yi] / (365 * 86400), 1);
    expect(live.population).toBeCloseTo(populationAt(world, now), 3);
    // Dec 30 12:00 UTC: 363.5 of 365 days have elapsed (~99.59%).
    expect(live.birthsThisYear / world.births[yi]).toBeGreaterThan(0.995);
    expect(live.birthsThisYear / world.births[yi]).toBeLessThanOrEqual(1);
    const startOfDay = liveStats(world, Date.UTC(2026, 11, 30, 0, 0, 0));
    expect(startOfDay.birthsToday).toBe(0);
    expect(live.birthsToday).toBeCloseTo(live.birthsPerDay / 2, 0);
  });
});

describe("uncertainty and derived facts", () => {
  it("gives a minute-level rank uncertainty of about a hundred ranks", () => {
    const minute = timingUncertainty(world, "total", 2026, 60);
    const day = timingUncertainty(world, "total", 2026, 86_400);
    expect(minute).toBeGreaterThan(100);
    expect(minute).toBeLessThan(140);
    expect(day / minute).toBeCloseTo(1440, 6);
    expect(birthsPerSecondAt(world, "total", 2026)).toBeCloseTo(4.2, 1);
    expect(timingUncertainty(world, "male", 2026, 60) + timingUncertainty(world, "female", 2026, 60)).toBeCloseTo(minute, 6);
  });

  it("integrates annual flows correctly", () => {
    expect(cumulativeFlow(world.births, world.startYear, jan1Ms(2026), jan1Ms(2027))).toBeCloseTo(world.births[76], 3);
    expect(cumulativeFlow(world.births, world.startYear, jan1Ms(2026), jul1Ms(2026))).toBeCloseTo((world.births[76] * 181) / 365, 3);
    expect(cumulativeFlow(world.births, world.startYear, jan1Ms(2026), jan1Ms(2026))).toBe(0);
  });

  it("counts leap days and births on a date", () => {
    const b = Date.UTC(2000, 0, 1);
    const n = Date.UTC(2004, 1, 29, 12);
    expect(countLeapDaysBetween(b, n)).toBe(2); // 2000-02-29 and 2004-02-29
    const facts = milestoneFacts(BIRTH_UTC, BIRTH_UTC + 10 * MS_PER_DAY);
    expect(facts.daysAlive).toBeCloseTo(10, 6);
    expect(birthsOnDate(world, Date.UTC(2026, 5, 15))).toBeCloseTo(world.births[76] / 365, 0);
  });
});

describe("time zones", () => {
  it("converts Indian Standard Time to UTC", () => {
    expect(zonedTimeToUtcMs("1995-05-14", "14:37", "Asia/Kolkata")).toBe(Date.UTC(1995, 4, 14, 9, 7));
  });

  it("respects daylight saving in New York", () => {
    expect(zonedTimeToUtcMs("1995-05-14", "14:37", "America/New_York")).toBe(Date.UTC(1995, 4, 14, 18, 37));
    expect(zonedTimeToUtcMs("1995-01-14", "14:37", "America/New_York")).toBe(Date.UTC(1995, 0, 14, 19, 37));
  });

  it("handles London summer time and half-hour zones", () => {
    expect(zonedTimeToUtcMs("2026-07-01", "12:00", "Europe/London")).toBe(Date.UTC(2026, 6, 1, 11, 0));
    expect(zonedTimeToUtcMs("2026-07-01", "12:00", "Asia/Kolkata")).toBe(Date.UTC(2026, 6, 1, 6, 30));
    expect(zonedTimeToUtcMs("2026-07-01", "12:00", "Asia/Kathmandu")).toBe(Date.UTC(2026, 6, 1, 6, 15));
    expect(zonedTimeToUtcMs("2026-01-01", "12:00", "Australia/Lord_Howe")).toBe(Date.UTC(2026, 0, 1, 1, 0)); // +11:00 during DST
    expect(zonedTimeToUtcMs("2026-07-01", "12:00", "Australia/Lord_Howe")).toBe(Date.UTC(2026, 6, 1, 1, 30)); // +10:30 standard
  });

  it("round-trips zoned parts and formats offsets", () => {
    const utc = zonedTimeToUtcMs("2026-12-30", "23:45", "Asia/Kolkata");
    const p = getZonedParts(utc, "Asia/Kolkata");
    expect([p.year, p.month, p.day, p.hour, p.minute]).toEqual([2026, 12, 30, 23, 45]);
    expect(formatOffset(5.5 * 3600_000)).toBe("UTC+05:30");
    expect(formatOffset(-4 * 3600_000)).toBe("UTC−04:00");
    expect(formatOffset(0)).toBe("UTC+00:00");
  });
});
