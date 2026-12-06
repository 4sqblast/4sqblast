import StudentProgress from "../models/attendance/student.progress.model";
import { Types } from "mongoose";
import { studentLatestTopics } from "../student-latest-topics";
import { topics } from "../seeds/topic.seed";
import { evaluations } from "../seeds/class.evaluation.seed";

interface SeedProgress {
  studentPhone: string;
  itemKey: string;
  itemType: "Topic" | "ClassEvaluation";
}

// Normalize text to make matching case-insensitive
// and ignore differences in extra whitespace.
const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

// Map alternative topic names from the student CSV
// to the actual topic titles in the curriculum.
const topicAliases: Record<string, string> = {
  "the problem of sin": "Problem of Sin",
  "the plan of salvation": "Plan of Salvation",
  "plans of salvation": "Plan of Salvation",
  "assurance of salvation": "Assurance of Salvation",
  "claiming the promises": "Claiming the Promises",
  "claiming the promises 2": "Claiming the Promises 2",
  "the baptism of the holy spirit": "The Baptism of the Holy Spirit",
  "spiritual gifts & manifestation of the spirit":
    "Spiritual gift & Manifestation of the Spirit",
  "spiritual gifts and manifestation of the spirit":
    "Spiritual gift & Manifestation of the Spirit",
  "spiritual gift": "Spiritual gift & Manifestation of the Spirit",
  "teaching ministry": "Teaching Ministry",
};

// Map the evaluation labels used in the student CSV
// to their corresponding curriculum evaluation titles.
const evaluationAliases: Record<string, string> = {
  "evaluation (test) bic": "Bible Investigation Class (BIC) Assessment",
  "evaluation (test) bfc": "Basic Foundation Course Assessment",
  "evaluation (test) cdc 2": "CDC 2 (Membership) Assessment",
};

// Build a lookup of topics using their normalized titles.
// Some topics appear in more than one class, so when a title
// occurs multiple times, retain its latest curriculum occurrence.
const topicLookup = new Map<string, (typeof topics)[number]>();

for (const topic of topics) {
  const key = normalize(topic.title);
  const existing = topicLookup.get(key);

  if (!existing || topic.position > existing.position) {
    topicLookup.set(key, topic);
  }
}

// Add alternative student CSV names to the topic lookup.
for (const [alias, actualTitle] of Object.entries(topicAliases)) {
  const actual = topicLookup.get(normalize(actualTitle));

  if (actual) {
    topicLookup.set(normalize(alias), actual);
  }
}

// Build a lookup for class evaluations using their normalized titles.
const evaluationLookup = new Map(
  evaluations.map((evaluation) => [normalize(evaluation.title), evaluation]),
);

// Keep track of student records whose latest topic
// could not be matched to a curriculum topic or evaluation.
const unmatchedStudents: {
  studentPhone: string;
  latestTopic: string;
}[] = [];

// Generate progress records for every student.
// A student's latest recorded item determines the curriculum
// position up to which their topics and evaluations are included.
const progress: SeedProgress[] = studentLatestTopics.flatMap(
  ({ studentPhone, latestTopic }) => {
    const key = normalize(latestTopic);

    // First, check whether the latest recorded item is an evaluation.
    const evaluationTitle = evaluationAliases[key];

    const latestEvaluation = evaluationTitle
      ? evaluationLookup.get(normalize(evaluationTitle))
      : undefined;

    // If it is not an evaluation, try matching it to a topic.
    const latestTopicRecord = latestEvaluation
      ? undefined
      : topicLookup.get(key);

    // The matched topic or evaluation determines the cutoff position.
    const latestItem = latestEvaluation ?? latestTopicRecord;

    // If no matching curriculum item exists, record it for manual review.
    if (!latestItem) {
      unmatchedStudents.push({
        studentPhone,
        latestTopic,
      });

      return [];
    }

    const cutoffPosition = latestItem.position;

    // Include all topics at or before the student's latest position.
    const completedTopics = topics
      .filter((topic) => topic.position <= cutoffPosition)
      .map((topic) => ({
        studentPhone,
        itemKey: `${topic.classTitle}:${topic.title}`,
        itemType: "Topic" as const,
        position: topic.position,
      }));

    // Include all evaluations at or before the student's latest position.
    const completedEvaluations = evaluations
      .filter((evaluation) => evaluation.position <= cutoffPosition)
      .map((evaluation) => ({
        studentPhone,
        itemKey: `${evaluation.classTitle}:${evaluation.title}`,
        itemType: "ClassEvaluation" as const,
        position: evaluation.position,
      }));

    // Combine topics and evaluations, sort them by curriculum position,
    // and remove the temporary position field before seeding.
    return [...completedTopics, ...completedEvaluations]
      .sort((a, b) => a.position - b.position)
      .map(({ position, ...record }) => record);
  },
);

// Log the number of progress records generated.
console.log("Generated progress records:", progress.length);

// Display unmatched student records for manual correction.
if (unmatchedStudents.length) {
  console.warn("Students requiring manual topic mapping:", unmatchedStudents);
}

// Seed the generated progress records into the database.
// Individual failures are logged without interrupting the remaining records.
const seedStudentProgress = async (
  studentMap: Map<string, Types.ObjectId>,
  topicMap: Map<string, Types.ObjectId>,
  evaluationMap: Map<string, Types.ObjectId>,
): Promise<void> => {
  let successful = 0;

  const failed: {
    studentPhone: string;
    itemKey: string;
    error: string;
  }[] = [];

  const total = progress.length;

  console.log("\n========== STUDENT PROGRESS SEEDING ==========");
  console.log(`Total records to process: ${total}`);

  for (let i = 0; i < total; i++) {
    const record = progress[i]!;

    try {
      // Find the student using their phone number.
      const studentId = studentMap.get(record.studentPhone);

      if (!studentId) {
        throw new Error(`Student not found: ${record.studentPhone}`);
      }

      // Resolve the corresponding topic or evaluation document ID.
      const itemId =
        record.itemType === "Topic"
          ? topicMap.get(record.itemKey)
          : evaluationMap.get(record.itemKey);

      if (!itemId) {
        throw new Error(`${record.itemType} not found: ${record.itemKey}`);
      }

      // Update existing records or create new ones.
      // Topics are marked completed.
      // Evaluations are marked completed and passed.
      // Scores remain zero because actual assessment scores are unavailable.
      await StudentProgress.findOneAndUpdate(
        {
          student: studentId,
          item: itemId,
          itemType: record.itemType,
        },
        {
          $set: {
            student: studentId,
            item: itemId,
            itemType: record.itemType,
            completed: true,
            evaluationPassed: record.itemType === "ClassEvaluation",
            evaluationScore: 0,
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
        },
      );

      successful++;
    } catch (error) {
      // Record the failure and continue with the next progress entry.
      failed.push({
        studentPhone: record.studentPhone,
        itemKey: record.itemKey,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Show progress every 10 records and on the final record.
    if ((i + 1) % 10 === 0 || i + 1 === total) {
      const percentage =
        total > 0 ? (((i + 1) / total) * 100).toFixed(1) : "100.0";

      console.log(
        `Processed: ${i + 1}/${total} (${percentage}%) | ` +
          `Successful: ${successful} | Failed: ${failed.length}`,
      );
    }
  }

  console.log("\n========== SEEDING SUMMARY ==========");
  console.log(`Total records: ${total}`);
  console.log(`Successfully processed: ${successful}`);
  console.log(`Failed records: ${failed.length}`);
  console.log("=====================================");

  if (failed.length) {
    console.error("Failed student progress records:", failed);
  }

  console.log("\nStudent progress seeding finished.");
};

export default seedStudentProgress;
