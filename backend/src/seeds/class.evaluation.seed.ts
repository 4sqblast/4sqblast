import ClassEvaluation from "../models/assessment/class.evaluation.model";
import { Types } from "mongoose";

export const evaluations = [
  {
    title: "Bible Investigation Class (BIC) Assessment",
    position: 7,
    open: false,
    classTitle: "Bible Investigation Class (BIC)",
  },
  {
    title: "Basic Foundation Course Assessment",
    position: 13,
    open: false,
    classTitle: "Basic Foundation Course",
  },
  {
    title: "CDC 1 Assessment",
    position: 21,
    open: false,
    classTitle: "CDC 1",
  },
  {
    title: "CDC 2 (Membership) Assessment",
    position: 54,
    open: false,
    classTitle: "CDC 2 (Membership)",
  },
  {
    title: "CDC 3 (WIT) Assessment",
    position: 83,
    open: false,
    classTitle: "CDC 3 (WIT)",
  },
];

const seedClassEvaluations = async (
  classMap: Map<string, Types.ObjectId>,
): Promise<Map<string, Types.ObjectId>> => {
  const evaluationMap = new Map<string, Types.ObjectId>();

  for (const evaluation of evaluations) {
    const classId = classMap.get(evaluation.classTitle);

    if (!classId) {
      throw new Error(`Class not found: ${evaluation.classTitle}`);
    }

    const doc = await ClassEvaluation.findOneAndUpdate(
      { title: evaluation.title, class: classId },
      {
        $set: {
          title: evaluation.title,
          position: evaluation.position,
          open: evaluation.open,
          class: classId,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    if (!doc) {
      throw new Error(`Failed to seed evaluation: ${evaluation.title}`);
    }

    evaluationMap.set(
      `${evaluation.classTitle}:${evaluation.title}`,
      doc._id,
    );
  }

  console.log("Class evaluations seeded successfully");
  return evaluationMap;
};

export default seedClassEvaluations;