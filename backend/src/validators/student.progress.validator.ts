import { z } from "zod";

export const createStudentProgressSchema = z.object({
  studentPhoneNumber: z
    .string()
    .trim()
    .min(10, "Valid phone number is required"),
  itemId: z.string().trim(),
  completed: z.boolean(),
});
