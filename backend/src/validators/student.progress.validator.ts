import { z } from "zod";

export const createStudentProgressSchema = z
  .object({
    studentPhoneNumber: z.string().trim().min(10, "Valid phone number is required"),
    itemId: z.string().trim().min(1, "Topic ID is required"),
    completed: z.boolean(),
    // Required by the service when completed=true and item is a Topic.
    teacherId: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.completed && !data.teacherId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["teacherId"],
        message: "Select the teacher who took this topic",
      });
    }
  });

export const updateStudentProgressSchema = z.object({
  studentPhoneNumber: z.string().trim().min(10),
  progress: z.array(
    z.object({
      progressId: z.string().trim().min(1),
      completed: z.boolean(),
    }),
  ).min(1, "At least one progress update is required"),
});

export type CreateStudentProgressData = z.infer<
  typeof createStudentProgressSchema
>;
export type UpdateStudentProgressData = z.infer<
  typeof updateStudentProgressSchema
>;
