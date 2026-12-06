import { z } from "zod";

export const createStudentSchema = z.object({
  firstname: z.string().trim().min(1, "First name is required"),
  lastname: z.string().trim().min(1, "Last name is required"),
  phone: z.string().trim().min(10, "phone number is required"),
  address: z.string().trim().min(1, "Address is required"),
  dob: z.coerce.date().max(new Date(), "Date of birth cannot be in the future"),
  status: z.string().trim().min(1, "status is required"),
});


export type CreateStudentData = z.infer<typeof createStudentSchema>;