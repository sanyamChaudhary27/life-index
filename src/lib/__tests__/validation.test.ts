import { describe, expect, it } from "vitest";
import { deleteMomentSchema, MOMENT_ID_RE, momentSchema } from "../validation";

describe("momentSchema", () => {
  const base = { occasion: "Graduation day", date: "2018-06-15" };

  it("accepts a full payload and trims text fields", () => {
    const parsed = momentSchema.parse({
      occasion: "  Graduation day  ",
      date: "2018-06-15",
      time: "10:00",
      note: "  The day I handed in my thesis.  ",
    });
    expect(parsed).toEqual({
      occasion: "Graduation day",
      date: "2018-06-15",
      time: "10:00",
      note: "The day I handed in my thesis.",
    });
  });

  it("treats blank, null and missing optional fields as null", () => {
    for (const extra of [{}, { time: "", note: "" }, { time: null, note: null }, { note: "   " }]) {
      const parsed = momentSchema.parse({ ...base, ...extra });
      expect(parsed.time).toBeNull();
      expect(parsed.note).toBeNull();
    }
  });

  it("accepts midnight as a real time", () => {
    expect(momentSchema.parse({ ...base, time: "00:00" }).time).toBe("00:00");
  });

  it("rejects empty or overlong occasions", () => {
    expect(momentSchema.safeParse({ ...base, occasion: "   " }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, occasion: "x".repeat(61) }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, occasion: "x".repeat(60) }).success).toBe(true);
  });

  it("rejects overlong notes and bad times or dates", () => {
    expect(momentSchema.safeParse({ ...base, note: "n".repeat(161) }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, note: "n".repeat(160) }).success).toBe(true);
    expect(momentSchema.safeParse({ ...base, time: "25:00" }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, time: "9:00" }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, date: "15-06-2018" }).success).toBe(false);
    expect(momentSchema.safeParse({ ...base, date: "" }).success).toBe(false);
  });
});

describe("moment reference IDs", () => {
  it("accepts IDs in the LM-XXXX-XXXX alphabet without ambiguous characters", () => {
    for (const id of ["LM-7K2F-9QXA", "LM-2345-6789", "LM-WXYZ-ABCD"]) {
      expect(MOMENT_ID_RE.test(id)).toBe(true);
      expect(deleteMomentSchema.safeParse({ identifier: id }).success).toBe(true);
    }
  });

  it("rejects malformed or ambiguous IDs", () => {
    for (const id of ["LM-0000-0000", "LM-IIII-LLLL", "LM-7K2F-9QX", "lm-7k2f-9qxa", "7K2F9QXA", "LM-7K2F-9QXA-EXTRA"]) {
      expect(MOMENT_ID_RE.test(id)).toBe(false);
      expect(deleteMomentSchema.safeParse({ identifier: id }).success).toBe(false);
    }
  });
});
