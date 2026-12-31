import { z } from "zod";
import { isValidTimeZone, zonedTimeToUtcMs } from "./time";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter your email address")
  .max(254, "Email address is too long")
  .regex(EMAIL_RE, "That doesn't look like a valid email address")
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1, "Tell us what to call you").max(60, "Name is too long"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(128),
  newPassword: passwordSchema,
});

export const updateNameSchema = z.object({
  displayName: z.string().trim().min(1, "Name cannot be empty").max(60),
});

export const birthProfileSchema = z
  .object({
    birthDate: z.string().regex(DATE_RE, "Enter your birth date"),
    birthTime: z
      .string()
      .regex(TIME_RE, "Enter the time as HH:MM")
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    timeZone: z
      .string()
      .min(1, "Choose the time zone of your birthplace")
      .max(64)
      .refine(isValidTimeZone, "Unknown time zone"),
    countryId: z.number().int().positive("Choose your country of birth"),
    sex: z.enum(["total", "male", "female"]),
  })
  .superRefine((value, ctx) => {
    const m = DATE_RE.exec(value.birthDate);
    if (!m) return;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const check = new Date(Date.UTC(year, month - 1, day));
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
      ctx.addIssue({ code: "custom", path: ["birthDate"], message: "That date doesn't exist" });
      return;
    }
    if (year < 1900) {
      ctx.addIssue({ code: "custom", path: ["birthDate"], message: "Please enter a birth year from 1900 onward" });
      return;
    }
    try {
      const utc = zonedTimeToUtcMs(value.birthDate, value.birthTime ?? "00:00", value.timeZone);
      if (utc > Date.now() + 60_000) {
        ctx.addIssue({ code: "custom", path: ["birthDate"], message: "Your birth date can't be in the future" });
      }
    } catch {
      ctx.addIssue({ code: "custom", path: ["birthDate"], message: "Couldn't understand that date and time" });
    }
  });

export type BirthProfilePayload = z.infer<typeof birthProfileSchema>;

/** Reference IDs generated for saved moments look like LM-7K2F-9QXA. */
export const MOMENT_ID_RE = /^LM-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

export const momentSchema = z.object({
  occasion: z
    .string()
    .trim()
    .min(1, "Give this moment a name")
    .max(60, "Keep the occasion under 60 characters"),
  note: z
    .string()
    .trim()
    .max(160, "Keep the note under 160 characters")
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  date: z.string().regex(DATE_RE, "Choose a date for this moment"),
  time: z
    .string()
    .regex(TIME_RE, "Enter the time as HH:MM")
    .nullable()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export type MomentPayload = z.infer<typeof momentSchema>;

export const deleteMomentSchema = z.object({
  identifier: z.string().trim().regex(MOMENT_ID_RE, "Unknown moment ID"),
});

/** First readable message from a Zod error. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the details you entered";
}
