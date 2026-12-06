import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/database";

// Seed functions
import seedTeachers from "./teacher.seed";
import seedClasses from "./class.seed";
import seedTopics from "./topic.seed";
import seedClassEvaluations from "./class.evaluation.seed";
import seedObjectiveQuestions from "./objective.question.seed";
import seedOptions from "./option.seed";
import seedTheoryQuestions from "./theory.question.seed";
import seedStudents from "./student.seed";
import seedStudentProgress from "./student.progress.seed";

const seedDatabase = async (): Promise<void> => {
  let exitCode = 0;

  try {
    console.log("Starting database seeding...");

    // Connect to MongoDB
    await connectDB();

    // 1. Teachers
    const teacherMap = await seedTeachers();

    // 2. Classes
    const classMap = await seedClasses(teacherMap);

    // 3. Topics
    const topicMap = await seedTopics(classMap);

    // 4. Class evaluations
    const evaluationMap = await seedClassEvaluations(classMap);

    // 5. Objective questions
    const questionMap = await seedObjectiveQuestions(evaluationMap);

    // 6. Options
    await seedOptions(questionMap);

    // 7. Theory questions
    await seedTheoryQuestions(evaluationMap);

    // 8. Students
    const studentMap = await seedStudents();

    // 9. Student progress
    await seedStudentProgress(studentMap, topicMap, evaluationMap);

    console.log("--------------------------------");
    console.log("Database seeding completed!");
    console.log("--------------------------------");
  } catch (error) {
    console.error("Database seeding failed:", error);
    exitCode = 1;
  } finally {
    await mongoose.disconnect();
    process.exitCode = exitCode;
  }
};

seedDatabase();


