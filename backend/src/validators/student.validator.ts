import { z } from "zod";

export const createStudentSchema = z.object({
  firstname: z.string().trim().min(1, "First name is required"),
  lastname: z.string().trim().min(1, "Last name is required"),
  phone: z.string().trim().min(10, "phone number is required"),
  address: z.string().trim().min(1, "Address is required"),
  dob: z
    .string()
    .trim()
    .min(1, "Date of birth is required")
    .regex(
      /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
      "Date of birth must be day and month only (MM-DD)",
    ),
  status: z.string().trim().min(1, "status is required"),
});

export type CreateStudentData = z.infer<typeof createStudentSchema>;