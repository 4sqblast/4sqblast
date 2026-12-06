import TheoryQuestion from "../models/assessment/theory.question.model";
import { Types } from "mongoose";

const questions = [
  {
    question: "Explain what faith means to you.",
    acceptableAnswers: [
      "Trusting God",
      "Believing in God",
      "Having confidence in God",
    ],
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
];

const seedTheoryQuestions = async (
  evaluationMap: Map<string, Types.ObjectId>,
): Promise<void> => {
  for (const question of questions) {
    const evaluationId = evaluationMap.get(question.evaluationKey);

    if (!evaluationId) {
      throw new Error(`Evaluation not found: ${question.evaluationKey}`);
    }

    await TheoryQuestion.findOneAndUpdate(
      {
        question: question.question,
        classEvaluation: evaluationId,
      },
      {
        $set: {
          question: question.question,
          acceptableAnswers: question.acceptableAnswers,
          classEvaluation: evaluationId,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );
  }

  console.log("Theory questions seeded successfully");
};

export default seedTheoryQuestions;


