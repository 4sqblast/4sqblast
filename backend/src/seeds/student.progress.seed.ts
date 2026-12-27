import * as fs from "fs";
import * as path from "path";
import * as XLSX from "xlsx";
import StudentProgress from "../models/attendance/student.progress.model";
import { Types } from "mongoose";
import { topics } from "../seeds/topic.seed";
import { evaluations } from "../seeds/class.evaluation.seed";

interface SeedProgress {
  studentPhone: string;
  itemKey: string;
  itemType: "Topic" | "ClassEvaluation";
}

interface SpreadsheetRow {
  topics: readonly string[];
  phone: string;
}

interface CurriculumTopic {
  title: string;
  classTitle: string;
}

interface CurriculumEvaluation {
  title: string;
  classTitle: string;
}

const createProgressBar = (
  current: number,
  total: number,
  width = 25,
): string => {
  const percentage = total > 0 ? Math.min((current / total) * 100, 100) : 100;

  const filled = Math.round((percentage / 100) * width);

  return `[${"█".repeat(filled)}${"░".repeat(width - filled)}]`;
};

const loadSpreadsheetRows = (): SpreadsheetRow[] => {
  const inputFile = path.resolve(process.cwd(), "progress.xlsx");

  if (!fs.existsSync(inputFile)) {
    throw new Error(
      `[StudentProgressSeed] Spreadsheet not found: ${inputFile}. ` +
        "Place progress.xlsx in the backend project root before running this seed.",
    );
  }

  const workbook = XLSX.readFile(inputFile, { cellDates: false });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error(
      "[StudentProgressSeed] The spreadsheet contains no worksheets.",
    );
  }

  const worksheet = workbook.Sheets[firstSheetName]!;
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: "",
    raw: false,
  });

  const requiredColumns = [
    "topics1",
    "topics2",
    "topics3",
    "topics4",
    "topics5",
    "phone",
  ];

  if (records.length === 0) {
    throw new Error(
      "[StudentProgressSeed] The spreadsheet has no student rows.",
    );
  }

  const actualColumns = Object.keys(records[0]!).map((column) =>
    column.trim().toLowerCase(),
  );

  const missingColumns = requiredColumns.filter(
    (column) => !actualColumns.includes(column),
  );

  if (missingColumns.length > 0) {
    throw new Error(
      `[StudentProgressSeed] Missing spreadsheet columns: ${missingColumns.join(", ")}`,
    );
  }

  return records.map((record) => {
    const normalizedRecord = new Map(
      Object.entries(record).map(([key, value]) => [
        key.trim().toLowerCase(),
        value,
      ]),
    );

    return {
      topics: ["topics1", "topics2", "topics3", "topics4", "topics5"].map(
        (column) => String(normalizedRecord.get(column) ?? "").trim(),
      ),

      phone: String(normalizedRecord.get("phone") ?? "").trim(),
    };
  });
};

const normalizeTitle = (value: unknown): string =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/^the\s+/, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");

const topicAliases: Record<string, string> = {
  "problems of sin": "problem of sin",
  "problem of sins": "problem of sin",
  "problems of sins": "problem of sin",
  "plan if salvation": "plan of salvation",
  "plans of salvation": "plan of salvation",
  "claiming promises": "claiming the promises",
  "calming the promises": "claiming the promises",
  "baptism of the holy spirit": "baptism of the holy spirit",
  "spiritual gifts and manifestation of the spirit":
    "spiritual gift and manifestation of the spirit",
  "spiritual gift": "spiritual gift and manifestation of the spirit",
  "baptism and the lords supper": "baptism and the lords supper",
};

const getTopicLookupKey = (value: unknown): string => {
  const normalized = normalizeTitle(value);
  return topicAliases[normalized] ?? normalized;
};

const normalizePhone = (value: unknown): string | null => {
  let raw = String(value ?? "").trim();

  if (!raw || /^(?:-|nil|none|null|n\/a)$/i.test(raw)) {
    return null;
  }

  if (/^\d+(?:\.\d+)?e[+-]?\d+$/i.test(raw)) {
    const numeric = Number(raw);

    if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
      return null;
    }

    raw = String(numeric);
  }

  raw = raw.replace(/^o(?=\d)/i, "0");

  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("234") && digits.length === 13) {
    digits = `0${digits.slice(3)}`;
  } else if (digits.length === 10) {
    digits = `0${digits}`;
  }

  return /^0\d{10}$/.test(digits) ? digits : null;
};

const isEvaluationEntry = (value: string): boolean =>
  /\b(evaluation|assessment|exam|test|revision|review)\b/i.test(value);

const getExplicitEvaluationClass = (
  value: string,
  curriculumEvaluations: readonly CurriculumEvaluation[],
): string | null => {
  const normalized = normalizeTitle(value);

  const fullClass = curriculumEvaluations.find((evaluation) =>
    normalized.includes(normalizeTitle(evaluation.classTitle)),
  );

  if (fullClass) {
    return fullClass.classTitle;
  }

  const abbreviation = normalized.match(
    /\b(bic|bfc|cdc\s*1|cdc\s*2|cdc\s*3)\b/i,
  )?.[1];

  if (!abbreviation) {
    return null;
  }

  const key = abbreviation.toLowerCase().replace(/\s+/g, "");

  const matched = curriculumEvaluations.find((evaluation) => {
    const className = normalizeTitle(evaluation.classTitle);

    if (key === "bic") {
      return className.includes("bible investigation class");
    }

    if (key === "bfc") {
      return className === "basic foundation course";
    }

    if (key === "cdc1") {
      return className === "cdc 1";
    }

    if (key === "cdc2") {
      return className.includes("cdc 2");
    }

    if (key === "cdc3") {
      return className.includes("cdc 3");
    }

    return false;
  });

  return matched?.classTitle ?? null;
};

const splitPhoneValues = (value: string): string[] =>
  value
    .split(/[\/;,]/)
    .map((part) => part.trim())
    .filter(Boolean);

export default async function seedStudentProgress(
  studentMap: Map<string, Types.ObjectId>,
  topicMap: Map<string, Types.ObjectId>,
  evaluationMap: Map<string, Types.ObjectId>,
): Promise<void> {
  const startTime = Date.now();

  const spreadsheetRows = loadSpreadsheetRows();

  console.log(
    `[StudentProgressSeed] Loaded ${spreadsheetRows.length} rows from progress.xlsx`,
  );

  const curriculumTopics = topics as CurriculumTopic[];
  const curriculumEvaluations = evaluations as CurriculumEvaluation[];

  // Build topic lookup.
  const topicLookup = new Map<string, CurriculumTopic[]>();

  for (const topic of curriculumTopics) {
    const key = getTopicLookupKey(topic.title);
    const matches = topicLookup.get(key) ?? [];

    matches.push(topic);
    topicLookup.set(key, matches);
  }

  // Build evaluation lookup by class.
  const evaluationByClass = new Map<string, CurriculumEvaluation>();

  for (const evaluation of curriculumEvaluations) {
    evaluationByClass.set(evaluation.classTitle, evaluation);
  }

  const pending = new Map<string, SeedProgress>();

  const unresolvedTopics: Array<{
    row: number;
    phone: string;
    topic: string;
  }> = [];

  const unresolvedEvaluations: Array<{
    row: number;
    phone: string;
    evaluation: string;
  }> = [];

  const invalidPhones: Array<{
    row: number;
    phone: string;
  }> = [];

  const missingStudents = new Set<string>();

  /*
   * Stores the most recent recognised curriculum topic's class
   * for EACH student across the entire spreadsheet.
   *
   * Evaluation entries and unrecognised entries do not overwrite
   * this history.
   */
  const lastTopicClassByStudent = new Map<string, string>();

  let rowsProcessed = 0;
  let matchedTopicEntries = 0;
  let matchedEvaluationEntries = 0;
  let duplicateAssessmentEntries = 0;

  // Process spreadsheet rows in their existing order.
  for (let rowIndex = 0; rowIndex < spreadsheetRows.length; rowIndex++) {
    const row = spreadsheetRows[rowIndex]!;
    const rawPhones = splitPhoneValues(row.phone);

    if (rawPhones.length === 0) {
      invalidPhones.push({
        row: rowIndex + 2,
        phone: row.phone,
      });
    } else {
      const normalizedPhones = rawPhones
        .map(normalizePhone)
        .filter((phone): phone is string => Boolean(phone));

      if (normalizedPhones.length === 0) {
        invalidPhones.push({
          row: rowIndex + 2,
          phone: row.phone,
        });
      } else {
        rowsProcessed++;

        for (const phone of normalizedPhones) {
          const studentId = studentMap.get(phone);

          if (!studentId) {
            missingStudents.add(phone);
            continue;
          }

          const studentKey = studentId.toString();

          // Retrieve this student's most recent recognised class.
          let precedingClassTitle =
            lastTopicClassByStudent.get(studentKey) ?? null;

          // Process topics1 through topics5 in their original order.
          for (const rawTopic of row.topics) {
            const cell = rawTopic.trim();

            if (!cell) {
              continue;
            }

            /*
             * Check for a recognised curriculum topic first.
             * This prevents genuine topics such as
             * "Review & Evaluation" from being treated as assessments.
             */
            const candidates = topicLookup.get(getTopicLookupKey(cell));

            const isRecognisedTopic =
              Boolean(candidates) && candidates!.length === 1;

            /*
             * EVALUATION CLASSIFICATION
             *
             * Use an explicitly mentioned class when available.
             * Otherwise, use the student's most recent recognised
             * curriculum topic's class.
             */
            if (isEvaluationEntry(cell) && !isRecognisedTopic) {
              const classTitle =
                getExplicitEvaluationClass(cell, curriculumEvaluations) ??
                precedingClassTitle;

              if (!classTitle) {
                unresolvedEvaluations.push({
                  row: rowIndex + 2,
                  phone,
                  evaluation: cell,
                });

                continue;
              }

              const evaluation = evaluationByClass.get(classTitle);

              if (!evaluation) {
                unresolvedEvaluations.push({
                  row: rowIndex + 2,
                  phone,
                  evaluation: cell,
                });

                continue;
              }

              const itemId = evaluationMap.get(
                `${evaluation.classTitle}:${evaluation.title}`,
              );

              if (!itemId) {
                unresolvedEvaluations.push({
                  row: rowIndex + 2,
                  phone,
                  evaluation: cell,
                });

                continue;
              }

              const itemKey = `${studentKey}:ClassEvaluation:${itemId.toString()}`;

              // Avoid duplicate assessment records.
              if (pending.has(itemKey)) {
                duplicateAssessmentEntries++;
                continue;
              }

              pending.set(itemKey, {
                studentPhone: phone,
                itemKey: `${evaluation.classTitle}:${evaluation.title}`,
                itemType: "ClassEvaluation",
              });

              matchedEvaluationEntries++;

              // Keep the previous class for subsequent evaluations.
              continue;
            }

            // NORMAL TOPIC MATCHING.
            if (!isRecognisedTopic) {
              unresolvedTopics.push({
                row: rowIndex + 2,
                phone,
                topic: cell,
              });

              // Do not discard the student's previous class.
              continue;
            }

            const topic = candidates![0]!;

            const itemId = topicMap.get(`${topic.classTitle}:${topic.title}`);

            if (!itemId) {
              unresolvedTopics.push({
                row: rowIndex + 2,
                phone,
                topic: cell,
              });

              continue;
            }

            /*
             * A recognised curriculum topic updates the student's
             * backtracking history.
             */
            precedingClassTitle = topic.classTitle;

            lastTopicClassByStudent.set(studentKey, topic.classTitle);

            const itemKey = `${studentKey}:Topic:${itemId.toString()}`;

            if (pending.has(itemKey)) {
              continue;
            }

            pending.set(itemKey, {
              studentPhone: phone,
              itemKey: `${topic.classTitle}:${topic.title}`,
              itemType: "Topic",
            });

            matchedTopicEntries++;
          }
        }
      }
    }

    // Spreadsheet processing percentage.
    const currentRow = rowIndex + 1;
    const totalRows = spreadsheetRows.length;

    if (currentRow % 25 === 0 || currentRow === totalRows) {
      const percentage =
        totalRows > 0 ? ((currentRow / totalRows) * 100).toFixed(1) : "100.0";

      console.log(
        `[StudentProgressSeed] Processing ${createProgressBar(
          currentRow,
          totalRows,
        )} ${percentage}% | Rows: ${currentRow}/${totalRows} | ` +
          `Topics: ${matchedTopicEntries} | ` +
          `Evaluations: ${matchedEvaluationEntries}`,
      );
    }
  }

  // Upsert all prepared student progress records.
  let upsertedCount = 0;
  let failedCount = 0;

  const totalPending = pending.size;
  let upsertIndex = 0;

  for (const progress of pending.values()) {
    upsertIndex++;

    try {
      const studentId = studentMap.get(progress.studentPhone);

      if (!studentId) {
        failedCount++;
        continue;
      }

      const itemId =
        progress.itemType === "Topic"
          ? topicMap.get(progress.itemKey)
          : evaluationMap.get(progress.itemKey);

      if (!itemId) {
        failedCount++;
        continue;
      }

      const filter = {
        student: studentId,
        item: itemId,
        itemType: progress.itemType,
      };

      const update =
        progress.itemType === "ClassEvaluation"
          ? {
              $set: {
                completed: true,
                evaluationPassed: true,
                evaluationScore: 0,
              },
            }
          : {
              $set: {
                completed: true,
              },
            };

      await StudentProgress.findOneAndUpdate(filter, update, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      });

      upsertedCount++;
    } catch (error) {
      failedCount++;

      console.error(
        `\n[StudentProgressSeed] Failed for ${progress.studentPhone} ` +
          `(${progress.itemType}, ${progress.itemKey}):`,
        error,
      );
    }

    // Database-saving percentage.
    if (upsertIndex % 25 === 0 || upsertIndex === totalPending) {
      const percentage =
        totalPending > 0
          ? ((upsertIndex / totalPending) * 100).toFixed(1)
          : "100.0";

      console.log(
        `[StudentProgressSeed] Saving ${createProgressBar(
          upsertIndex,
          totalPending,
        )} ${percentage}% | ` +
          `${upsertIndex}/${totalPending} | ` +
          `Saved: ${upsertedCount} | Failed: ${failedCount}`,
      );
    }
  }

  // Final summary.
  const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log("\n========== STUDENT PROGRESS SEED SUMMARY ==========");

  console.log("Spreadsheet rows processed:", rowsProcessed);
  console.log("Unique progress records prepared:", pending.size);
  console.log("Unique progress records upserted:", upsertedCount);
  console.log("Matched topic entries:", matchedTopicEntries);
  console.log("Matched evaluation entries:", matchedEvaluationEntries);
  console.log(
    "Repeated assessment entries ignored:",
    duplicateAssessmentEntries,
  );
  console.log("Students not found in studentMap:", missingStudents.size);
  console.log("Invalid phone rows:", invalidPhones.length);
  console.log("Unmatched topic entries:", unresolvedTopics.length);
  console.log("Unresolved evaluation entries:", unresolvedEvaluations.length);
  console.log("Failed database operations:", failedCount);
  console.log("Elapsed time:", `${elapsedSeconds}s`);
  console.log("Student progress seeding finished.");

  if (missingStudents.size) {
    console.warn("Students not found:", [...missingStudents]);
  }

  if (invalidPhones.length) {
    console.warn("Invalid phone rows:", invalidPhones);
  }

  if (unresolvedTopics.length) {
    console.warn("Unmatched topics:", unresolvedTopics);
  }

  if (unresolvedEvaluations.length) {
    console.warn("Evaluations needing manual review:", unresolvedEvaluations);
  }
}
