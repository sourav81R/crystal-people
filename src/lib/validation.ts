import { z } from "zod";

const monthPattern = /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/;
const score = z.number().int().min(1).max(5);

export const reviewSchema = z
  .object({
    employee_id: z.string().uuid(),
    review_month: z.string().regex(monthPattern),
    output_quality: score,
    attendance: score,
    teamwork: score,
    comment: z.string().trim().min(1).max(2000),
  })
  .strict();

export const reviewUpdateSchema = reviewSchema
  .omit({ employee_id: true, review_month: true })
  .extend({ expected_revision: z.number().int().positive().optional() })
  .strict();

/** Manager → Review Copilot. Notes are the manager's own shorthand observations. */
export const aiFeedbackSchema = reviewSchema
  .pick({ employee_id: true, review_month: true, output_quality: true, attendance: true, teamwork: true })
  .extend({ notes: z.string().trim().max(1000).optional().default("") })
  .strict();

const bullet = z.string().trim().min(1).max(300);

export const consistencyFlagSchema = z
  .object({
    dimension: z.enum(["output_quality", "attendance", "teamwork", "overall"]),
    message: z.string().trim().min(1).max(300),
  })
  .strict();

export const aiResponseSchema = z
  .object({
    draft_comment: z.string().trim().min(1).max(2000),
    strengths: z.array(bullet).max(3),
    improvement_areas: z.array(bullet).max(3),
    action_plan: z.array(bullet).max(3),
    consistency_flags: z.array(consistencyFlagSchema).max(3).default([]),
  })
  .strict();

export const LANGUAGES = { en: "English", hi: "हिंदी", bn: "বাংলা" } as const;
export type Language = keyof typeof LANGUAGES;

/** Employee → "Explain my feedback". */
export const explainRequestSchema = z
  .object({
    review_id: z.string().uuid(),
    language: z.enum(["en", "hi", "bn"]),
  })
  .strict();

export const explainResponseSchema = z
  .object({
    summary: z.string().trim().min(1).max(800),
    doing_well: z.array(bullet).max(3),
    focus_next_month: z.array(bullet).min(1).max(3),
  })
  .strict();

export type AiDraft = z.infer<typeof aiResponseSchema>;
export type Explanation = z.infer<typeof explainResponseSchema>;

const shortText = (max: number) => z.string().trim().min(1).max(max);

/** Manager → "Add team member". Role is always employee; managers are created by an admin. */
export const inviteSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email().max(254),
    job_title: shortText(80),
    department: shortText(80),
    site: shortText(80),
  })
  .strict();
