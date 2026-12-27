
import mongoose from "mongoose";
import dotenv from "dotenv";

import seedStudentProgress from "./student.progress.seed";
import Student from "../models/student.model";
import Topic from "../models/attendance/topic.model";
import Class from "../models/attendance/class.model";
import ClassEvaluation from "../models/assessment/class.evaluation.model";

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI;

function logStage(message: string) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(` ${message}`);
  console.log(`${"=".repeat(60)}`);
}

async function runStudentProgressSeed() {
  const startTime = Date.now();

  try {
    if (!MONGO_URI) {
      throw new Error("MONGODB_URI is not defined");
    }

    logStage("STUDENT PROGRESS SEED STARTED");

    console.log("[1/6] Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✓ Connected to MongoDB");

    console.log("\n[2/6] Loading students...");
    const students = await Student.find({}, "_id phone").lean();
    console.log(`✓ Loaded ${students.length} students`);

    console.log("\n[3/6] Loading topics...");
    const topics = await Topic.find({}, "_id title class").lean();
    console.log(`✓ Loaded ${topics.length} topics`);

    console.log("\n[4/6] Loading classes...");
    const classes = await Class.find({}, "_id title").lean();
    console.log(`✓ Loaded ${classes.length} classes`);

    console.log("\n[5/6] Loading evaluations...");
    const evaluations = await ClassEvaluation.find(
      {},
      "_id title class",
    ).lean();
    console.log(`✓ Loaded ${evaluations.length} evaluations`);

    console.log("\nPreparing lookup maps...");

    const classMap = new Map(
      classes.map((c) => [c._id.toString(), c.title]),
    );

    const studentMap = new Map(
      students.map((student) => [student.phone, student._id]),
    );

    const topicMap = new Map(
      topics.map((topic) => [
        `${classMap.get(topic.class.toString())}:${topic.title}`,
        topic._id,
      ]),
    );

    const evaluationMap = new Map(
      evaluations.map((evaluation) => [
        `${classMap.get(evaluation.class.toString())}:${evaluation.title}`,
        evaluation._id,
      ]),
    );

    console.log("✓ Lookup maps prepared");
    console.log(`  Students: ${studentMap.size}`);
    console.log(`  Topics: ${topicMap.size}`);
    console.log(`  Evaluations: ${evaluationMap.size}`);

    logStage("STARTING STUDENT PROGRESS PROCESSING");

    await seedStudentProgress(studentMap, topicMap, evaluationMap);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

    logStage("STUDENT PROGRESS SEED COMPLETED");

    console.log(`Total execution time: ${elapsed} seconds`);
    console.log("✓ Database connection will now close.");
  } catch (error) {
    console.error("\n❌ STUDENT PROGRESS SEED FAILED:");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("\nMongoDB connection closed.");
  }
}

runStudentProgressSeed();
