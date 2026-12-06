
const XLSX = require("xlsx");
const fs = require("fs");

// ==========================================
// 1. TOPIC AND CLASS DEFINITIONS
// ==========================================

const topics = [
  // Bible Investigation Class (BIC)
  { title: "New Life", position: 1, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Jesus Christ, the Lord", position: 2, classTitle: "Bible Investigation Class (BIC)" },
  { title: "The Abundant Life", position: 3, classTitle: "Bible Investigation Class (BIC)" },
  { title: "The Disciple", position: 4, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Claiming the Promises", position: 5, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Claiming the Promises 2", position: 6, classTitle: "Bible Investigation Class (BIC)" },

  // Basic Foundation Course
  { title: "Problem of Sin", position: 8, classTitle: "Basic Foundation Course" },
  { title: "Plan of Salvation", position: 9, classTitle: "Basic Foundation Course" },
  { title: "Assurance of Salvation", position: 10, classTitle: "Basic Foundation Course" },
  { title: "Water Baptism", position: 11, classTitle: "Basic Foundation Course" },
  { title: "Baptism of the Holy Spirit", position: 12, classTitle: "Basic Foundation Course" },

  // CDC 1
  { title: "Stewardship of Believers", position: 14, classTitle: "CDC 1" },
  { title: "How to Study the Bible", position: 15, classTitle: "CDC 1" },
  { title: "Facing Life's Challenges", position: 16, classTitle: "CDC 1" },
  { title: "Christian Life & Daily strength", position: 17, classTitle: "CDC 1" },
  { title: "Learning A Soul Winning Plan", position: 18, classTitle: "CDC 1" },
  { title: "Locating Evangelism prospects & prayer for them", position: 19, classTitle: "CDC 1" },
  { title: "Cultivate your prospects & present Christ to them", position: 20, classTitle: "CDC 1" },

  // CDC 2 (Membership)
  { title: "Stewardship of Believers", position: 22, classTitle: "CDC 2 (Membership)" },
  { title: "How to Study the Bible", position: 23, classTitle: "CDC 2 (Membership)" },
  { title: "Facing Life's Challenges", position: 24, classTitle: "CDC 2 (Membership)" },
  { title: "Christian Life & Daily strength", position: 25, classTitle: "CDC 2 (Membership)" },
  { title: "Learning A Soul Winning Plan", position: 26, classTitle: "CDC 2 (Membership)" },
  { title: "Locating Evangelism prospects & prayer for them", position: 27, classTitle: "CDC 2 (Membership)" },
  { title: "Cultivate your prospects & present Christ to them", position: 28, classTitle: "CDC 2 (Membership)" },
  { title: "The Holy Scriptures", position: 29, classTitle: "CDC 2 (Membership)" },
  { title: "The Eternal Godhead", position: 30, classTitle: "CDC 2 (Membership)" },
  { title: "The Fall of Man", position: 31, classTitle: "CDC 2 (Membership)" },
  { title: "The Plan of Redemption", position: 32, classTitle: "CDC 2 (Membership)" },
  { title: "Salvation Through Grace", position: 33, classTitle: "CDC 2 (Membership)" },
  { title: "Repentance and Acceptance", position: 34, classTitle: "CDC 2 (Membership)" },
  { title: "The New Birth", position: 35, classTitle: "CDC 2 (Membership)" },
  { title: "Daily Christian Living", position: 36, classTitle: "CDC 2 (Membership)" },
  { title: "Baptism and the Lord's Supper", position: 37, classTitle: "CDC 2 (Membership)" },
  { title: "The Baptism of the Holy Spirit", position: 38, classTitle: "CDC 2 (Membership)" },
  { title: "The Spirit Filled Life", position: 39, classTitle: "CDC 2 (Membership)" },
  { title: "The Gifts and Fruit of the Holy Spirit", position: 40, classTitle: "CDC 2 (Membership)" },
  { title: "Moderation", position: 41, classTitle: "CDC 2 (Membership)" },
  { title: "Divine Healing", position: 42, classTitle: "CDC 2 (Membership)" },
  { title: "The Second Coming of Christ", position: 43, classTitle: "CDC 2 (Membership)" },
  { title: "Church Relationship", position: 44, classTitle: "CDC 2 (Membership)" },
  { title: "Civil Government", position: 45, classTitle: "CDC 2 (Membership)" },
  { title: "The Final Judgment", position: 46, classTitle: "CDC 2 (Membership)" },
  { title: "Heaven", position: 47, classTitle: "CDC 2 (Membership)" },
  { title: "Hell", position: 48, classTitle: "CDC 2 (Membership)" },
  { title: "Spirit Evangelism", position: 49, classTitle: "CDC 2 (Membership)" },
  { title: "Tithes and Offerings", position: 50, classTitle: "CDC 2 (Membership)" },
  { title: "Condition for Membership", position: 51, classTitle: "CDC 2 (Membership)" },
  { title: "Foursquare History", position: 52, classTitle: "CDC 2 (Membership)" },
  { title: "Workers in Training Class", position: 53, classTitle: "CDC 2 (Membership)" },

  // CDC 3 (WIT)
  { title: "Christian Leadership", position: 55, classTitle: "CDC 3 (WIT)" },
  { title: "Mentoring & Discipleship", position: 56, classTitle: "CDC 3 (WIT)" },
  { title: "Understanding people", position: 57, classTitle: "CDC 3 (WIT)" },
  { title: "Spiritual Maturity, Growth & Development", position: 58, classTitle: "CDC 3 (WIT)" },
  { title: "Building Team work", position: 59, classTitle: "CDC 3 (WIT)" },
  { title: "Discipline", position: 60, classTitle: "CDC 3 (WIT)" },
  { title: "Records & Record keeping", position: 61, classTitle: "CDC 3 (WIT)" },
  { title: "Spiritual gift & Manifestation of the Spirit", position: 62, classTitle: "CDC 3 (WIT)" },
  { title: "Review & Evaluation", position: 63, classTitle: "CDC 3 (WIT)" },
  { title: "Teaching Ministry", position: 64, classTitle: "CDC 3 (WIT)" },
  { title: "Prayer Ministry", position: 65, classTitle: "CDC 3 (WIT)" },
  { title: "Mission & Evangelism", position: 66, classTitle: "CDC 3 (WIT)" },
  { title: "Children Ministry", position: 67, classTitle: "CDC 3 (WIT)" },
  { title: "Teens Ministry", position: 68, classTitle: "CDC 3 (WIT)" },
  { title: "Youth Ministry", position: 69, classTitle: "CDC 3 (WIT)" },
  { title: "Singles Ministry", position: 70, classTitle: "CDC 3 (WIT)" },
  { title: "Ushering/Protocol Ministry", position: 71, classTitle: "CDC 3 (WIT)" },
  { title: "Love ministry", position: 72, classTitle: "CDC 3 (WIT)" },
  { title: "Music Ministry", position: 73, classTitle: "CDC 3 (WIT)" },
  { title: "Telephone Counselling Ministry", position: 74, classTitle: "CDC 3 (WIT)" },
  { title: "Counselling", position: 75, classTitle: "CDC 3 (WIT)" },
  { title: "Prison Ministry", position: 76, classTitle: "CDC 3 (WIT)" },
  { title: "Remand Home Ministry", position: 77, classTitle: "CDC 3 (WIT)" },
  { title: "Hospital/Visitation Ministry", position: 78, classTitle: "CDC 3 (WIT)" },
  { title: "Schools Ministry", position: 79, classTitle: "CDC 3 (WIT)" },
  { title: "Market Ministry", position: 80, classTitle: "CDC 3 (WIT)" },
  { title: "Old People's Ministry", position: 81, classTitle: "CDC 3 (WIT)" },
  { title: "Ministry to the Physically Challenged People", position: 82, classTitle: "CDC 3 (WIT)" },
];

// ==========================================
// 1. CONFIGURATION 
// ==========================================

const inputFile = "topic.xlsx";

const outputExcel = "latest_student_topics.xlsx";
const outputCSV = "latest_student_topics.csv";
const unresolvedCSV = "unresolved_evaluations.csv";
const invalidPhonesCSV = "invalid_phone_numbers.csv";

const topicColumns = [
  "topic1",
  "topic2",
  "topic3",
  "topic4",
  "topic5",
];

const classAbbreviations = {
  "Bible Investigation Class (BIC)": "BIC",
  "Basic Foundation Course": "BFC",
  "CDC 1": "CDC 1",
  "CDC 2 (Membership)": "CDC 2",
  "CDC 3 (WIT)": "CDC 3",
};

// Class progression
const classRanks = {
  "Bible Investigation Class (BIC)": 1,
  "Basic Foundation Course": 2,
  "CDC 1": 3,
  "CDC 2 (Membership)": 4,
  "CDC 3 (WIT)": 5,
};

// ==========================================
// 2. LOAD EXCEL FILE
// ==========================================

// raw: true prevents Excel's display formatting
// from unnecessarily converting values to formatted strings.

const workbook = XLSX.readFile(inputFile, {
  cellDates: true,
});

const sheet = workbook.Sheets[workbook.SheetNames[0]];

const rawData = XLSX.utils.sheet_to_json(sheet, {
  defval: "",
  raw: true,
});

// Normalize header whitespace
const data = rawData.map((row) => {
  const normalizedRow = {};

  for (const [key, value] of Object.entries(row)) {
    normalizedRow[key.trim()] = value;
  }

  return normalizedRow;
});

console.log("Total Excel rows:", data.length);

// ==========================================
// 3. NORMALIZE PHONE NUMBERS
// ==========================================

const normalizePhone = (phone) => {
  if (phone === null || phone === undefined || phone === "") {
    return { phone: null, reason: "Empty phone number" };
  }

  let value = String(phone).trim();

  // Expand scientific notation where the original
  // numeric value can still be represented safely.
  if (/e[+-]?\d+$/i.test(value)) {
    const numericValue = Number(value);

    if (!Number.isSafeInteger(numericValue)) {
      return {
        phone: null,
        reason: "Scientific notation cannot be safely expanded",
      };
    }

    value = String(numericValue);
  }

  // Remove common formatting characters
  const original = value;

  value = value.replace(/[\s\-()]/g, "");

  // Convert Nigerian international format to local format
  if (value.startsWith("+234")) {
    value = "0" + value.slice(4);
  } else if (value.startsWith("234") && value.length === 13) {
    value = "0" + value.slice(3);
  }

  // Only digits are accepted
  if (!/^\d+$/.test(value)) {
    return {
      phone: null,
      reason: `Contains invalid characters: ${original}`,
    };
  }

  // Already normalized
  if (value.startsWith("0") && value.length === 11) {
    return { phone: value, reason: null };
  }

  // Add leading zero to 10-digit numbers
  if (value.length === 10) {
    return { phone: "0" + value, reason: null };
  }

  return {
    phone: null,
    reason: `Unexpected phone number length: ${value.length}`,
  };
};

// ==========================================
// 4. PARSE TIMESTAMPS
// Format: MM/DD/YYYY HH:mm:ss
// ==========================================

const parseTimestamp = (timestamp) => {
  if (!timestamp) return NaN;

  // JavaScript Date object
  if (timestamp instanceof Date) {
    return timestamp.getTime();
  }

  // Excel serial date
  if (typeof timestamp === "number") {
    const parsed = XLSX.SSF.parse_date_code(timestamp);

    if (!parsed) return NaN;

    return new Date(
      parsed.y,
      parsed.m - 1,
      parsed.d,
      parsed.H,
      parsed.M,
      parsed.S
    ).getTime();
  }

  const value = String(timestamp).trim();

  // MM/DD/YYYY HH:mm:ss
  const match = value.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );

  if (!match) return NaN;

  const [
    ,
    month,
    day,
    year,
    hours = "0",
    minutes = "0",
    seconds = "0",
  ] = match;

  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hours),
    Number(minutes),
    Number(seconds)
  );

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return NaN;
  }

  return date.getTime();
};

// ==========================================
// 5. GET RIGHTMOST NON-EMPTY TOPIC
// ==========================================

const getLatestTopic = (row) => {
  for (let i = topicColumns.length - 1; i >= 0; i--) {
    const topic = row[topicColumns[i]];

    if (topic !== null && String(topic).trim() !== "") {
      return String(topic).trim();
    }
  }

  return null;
};

// ==========================================
// 6. NORMALIZE TOPIC TITLES
// ==========================================

const normalizeTopicTitle = (topic) => {
  return String(topic)
    .toLowerCase()
    .trim()
    .replace(/^the\s+/, "")
    .replace(/[^\w\s&]/g, "")
    .replace(/\s+/g, " ");
};

// Handle known spelling variations
const topicAliases = {
  "plans of salvation": "plan of salvation",
  "plan if salvation": "plan of salvation",
  "problems of sin": "problem of sin",
  "problem of sins": "problem of sin",
};

const getTopicKey = (topic) => {
  const normalized = normalizeTopicTitle(topic);

  return topicAliases[normalized] || normalized;
};

// ==========================================
// 7. BUILD TOPIC-CLASS LOOKUP
// ==========================================

const topicClassMap = new Map();

for (const topic of topics) {
  const key = getTopicKey(topic.title);

  if (!topicClassMap.has(key)) {
    topicClassMap.set(key, []);
  }

  topicClassMap.get(key).push(topic.classTitle);
}

// ==========================================
// 8. EVALUATION IDENTIFICATION
// ==========================================

const isEvaluationTest = (topic) => {
  return (
    /^evaluation\b/i.test(topic) ||
    /^test$/i.test(topic) ||
    /\bevaluation\s*\(\s*test\s*\)/i.test(topic)
  );
};

// Preserve an evaluation that already has a class
const getExistingEvaluationClass = (topic) => {
  const match = topic.match(
    /(?:^|\s)(BIC|BFC|CDC\s*1|CDC\s*2|CDC\s*3)\s*$/i
  );

  if (!match) return null;

  const abbreviation = match[1].toUpperCase().replace(/\s+/g, " ");

  return abbreviation;
};

// ==========================================
// 9. DETERMINE EVALUATION CLASS
// ==========================================

const getEvaluationClass = (previousRecords) => {
  const confirmedClasses = new Set();

  // Only use topics that uniquely identify a class.
  // Shared topics alone cannot establish a class.

  for (const record of previousRecords) {
    const key = getTopicKey(record.topic);

    const classes = topicClassMap.get(key);

    if (classes && classes.length === 1) {
      confirmedClasses.add(classes[0]);
    }
  }

  if (confirmedClasses.size === 0) {
    return null;
  }

  // Select the most advanced class supported
  // by the student's previous submissions.

  return Array.from(confirmedClasses).sort(
    (a, b) => classRanks[b] - classRanks[a]
  )[0];
};

// ==========================================
// 10. COLLECT ALL SUBMISSIONS
// ==========================================

const studentRecords = new Map();

const invalidPhoneRows = [];

let invalidPhoneCount = 0;
let emptyTopicCount = 0;
let invalidTimestampCount = 0;
let multiplePhoneRows = 0;

for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
  const row = data[rowIndex];

  const topic = getLatestTopic(row);

  if (!topic) {
    emptyTopicCount++;
    continue;
  }

  const timestamp = parseTimestamp(row.Timestamp);

  if (Number.isNaN(timestamp)) {
    invalidTimestampCount++;
    continue;
  }

  if (!row.phone) {
    invalidPhoneCount++;

    invalidPhoneRows.push({
      row: rowIndex + 2,
      raw_phone: "",
      reason: "Empty phone number",
    });

    continue;
  }

  // Some records contain multiple phone numbers
  const phoneParts = String(row.phone).split(/[\/;,]/);

  if (phoneParts.length > 1) {
    multiplePhoneRows++;
  }

  for (const phonePart of phoneParts) {
    const normalized = normalizePhone(phonePart);

    if (!normalized.phone) {
      invalidPhoneCount++;

      invalidPhoneRows.push({
        row: rowIndex + 2,
        raw_phone: phonePart,
        reason: normalized.reason,
      });

      continue;
    }

    const phone = normalized.phone;

    if (!studentRecords.has(phone)) {
      studentRecords.set(phone, []);
    }

    studentRecords.get(phone).push({
      topic,
      timestamp,
      rowIndex,
    });
  }
}

// ==========================================
// 11. DETERMINE LATEST TOPIC PER STUDENT
// ==========================================

const latestRecords = new Map();

const unresolvedEvaluations = [];

let evaluationCount = 0;
let resolvedEvaluationCount = 0;
let unresolvedEvaluationCount = 0;

for (const [phone, records] of studentRecords) {
  // Sort chronologically
  records.sort(
    (a, b) => a.timestamp - b.timestamp || a.rowIndex - b.rowIndex
  );

  const latestRecord = records[records.length - 1];

  let latestTopic = latestRecord.topic;

  if (isEvaluationTest(latestTopic)) {
    evaluationCount++;

    // If the evaluation already has a class, preserve it
    const existingClass = getExistingEvaluationClass(latestTopic);

    if (existingClass) {
      latestTopic = `Evaluation (Test) ${existingClass}`;
      resolvedEvaluationCount++;
    } else {
      // Look at all previous submissions
      const previousRecords = records.slice(0, -1);

      const classTitle = getEvaluationClass(previousRecords);

      if (classTitle) {
        const abbreviation = classAbbreviations[classTitle];

        latestTopic = `Evaluation (Test) ${abbreviation}`;

        resolvedEvaluationCount++;
      } else {
        latestTopic = "Evaluation (Test)";

        unresolvedEvaluationCount++;

        unresolvedEvaluations.push({
          phone,
          latest_topic: latestRecord.topic,
          previous_topics: previousRecords
            .map((record) => record.topic)
            .join(" | "),
        });
      }
    }
  }

  latestRecords.set(phone, {
    phone,
    latest_topic: latestTopic,
  });
}

// ==========================================
// 12. PREPARE FINAL OUTPUT
// ==========================================

const result = Array.from(latestRecords.values()).sort(
  (a, b) => a.phone.localeCompare(b.phone)
);

// ==========================================
// 13. EXPORT EXCEL
// ==========================================

const outputWorkbook = XLSX.utils.book_new();

const outputSheet = XLSX.utils.json_to_sheet(result);

XLSX.utils.book_append_sheet(
  outputWorkbook,
  outputSheet,
  "Latest Topics"
);

XLSX.writeFile(outputWorkbook, outputExcel);

// ==========================================
// 14. EXPORT CSV
// ==========================================

const csv = XLSX.utils.sheet_to_csv(outputSheet);

fs.writeFileSync(outputCSV, csv, "utf8");

// ==========================================
// 15. EXPORT UNRESOLVED EVALUATIONS
// ==========================================

const unresolvedSheet = XLSX.utils.json_to_sheet(
  unresolvedEvaluations,
  {
    header: ["phone", "latest_topic", "previous_topics"],
  }
);

const unresolvedData = XLSX.utils.sheet_to_csv(unresolvedSheet);

fs.writeFileSync(unresolvedCSV, unresolvedData, "utf8");

// ==========================================
// 16. EXPORT INVALID PHONE NUMBERS
// ==========================================

const invalidSheet = XLSX.utils.json_to_sheet(
  invalidPhoneRows,
  {
    header: ["row", "raw_phone", "reason"],
  }
);

const invalidData = XLSX.utils.sheet_to_csv(invalidSheet);

fs.writeFileSync(invalidPhonesCSV, invalidData, "utf8");

// ==========================================
// 17. PROCESSING SUMMARY
// ==========================================

console.log("\n========== PROCESSING SUMMARY ==========");

console.log("Total Excel rows:", data.length);
console.log("Unique phone numbers:", latestRecords.size);

console.log("Rows skipped (empty topic):", emptyTopicCount);
console.log("Rows skipped (invalid timestamp):", invalidTimestampCount);

console.log("Invalid phone entries:", invalidPhoneCount);
console.log("Rows containing multiple phone numbers:", multiplePhoneRows);

console.log("\n--- EVALUATION SUMMARY ---");

console.log("Evaluation tests identified:", evaluationCount);
console.log("Evaluation classes resolved:", resolvedEvaluationCount);
console.log("Evaluation classes unresolved:", unresolvedEvaluationCount);

console.log("\n--- OUTPUT SUMMARY ---");

console.log("Final records:", result.length);

console.log("========================================");

console.log("\nFiles generated:");

console.log(`1. ${outputExcel}`);
console.log(`2. ${outputCSV}`);
console.log(`3. ${unresolvedCSV}`);
console.log(`4. ${invalidPhonesCSV}`);
