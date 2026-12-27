import ClassEvaluation from "../models/assessment/class.evaluation.model";
import ObjectiveQuestion from "../models/assessment/objective.question.model";
import TheoryQuestion from "../models/assessment/theory.question.model";
import Option from "../models/assessment/option.model";
import Student from "../models/student.model";
import StudentProgress from "../models/attendance/student.progress.model";
import EvaluationRetakeRequest from "../models/attendance/evaluation.retake.request.model";

import { checkAnswer } from "../utils/semantic.matcher";

const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  return shuffled;
};

export const getClassEvaluation = async (evaluationId: string) => {
  // 1. Find evaluation
  const evaluation = await ClassEvaluation.findById(evaluationId)
    .select("title position open class")
    .populate({
      path: "class",
      select: "title",
    })
    .lean();

  if (!evaluation) {
    throw new Error("Class evaluation not found");
  }

  // 2. Fetch objective and theory questions
  const [objectiveQuestions, theoryQuestions] = await Promise.all([
    ObjectiveQuestion.find({ classEvaluation: evaluationId })
      .select("_id question")
      .lean(),

    TheoryQuestion.find({ classEvaluation: evaluationId })
      .select("_id question")
      .lean(),
  ]);

  // 3. Fetch options, including whether each option is correct
  const objectiveQuestionIds = objectiveQuestions.map(
    (question) => question._id,
  );

  const options = await Option.find({
    objectiveQuestion: { $in: objectiveQuestionIds },
  })
    .select("_id text objectiveQuestion isCorrect")
    .lean();

  // 4. Attach options and determine the answer selection type
  const questionsWithOptions = shuffleArray(
    objectiveQuestions.map((question) => {
      const questionOptions = options.filter(
        (option) =>
          option.objectiveQuestion.toString() === question._id.toString(),
      );

      const correctOptionCount = questionOptions.filter(
        (option) => option.isCorrect === true,
      ).length;

      return {
        ...question,
        options: shuffleArray(questionOptions),
        answerType: correctOptionCount === 1 ? "single" : "multiple",
      };
    }),
  );

  // 5. Shuffle theory questions
  const shuffledTheoryQuestions = shuffleArray(theoryQuestions);

  return {
    evaluation,
    objectiveQuestions: questionsWithOptions,
    theoryQuestions: shuffledTheoryQuestions,
  };
};

interface ScoreClassEvaluationData {
  studentPhoneNumber: string;
  evaluationId: string;

  objectiveAnswers: {
    questionId: string;
    selectedOptionIds: string[];
  }[];

  theoryAnswers: {
    questionId: string;
    submittedAnswer: string;
  }[];
}

export const scoreClassEvaluation = async (data: ScoreClassEvaluationData) => {
  // 1. Find student
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");

  if (!student) {
    throw new Error("Student not found");
  }

  // 2. Find evaluation
  const evaluation = await ClassEvaluation.findById(data.evaluationId).select(
    "_id title",
  );

  if (!evaluation) {
    throw new Error("Class evaluation not found");
  }

  // 2b. Retake control: if the student already has an attempt (completed or
  // not) on this evaluation, a retake requires an approved admin request.
  const existingAttempt = await StudentProgress.findOne({
    student: student._id,
    item: evaluation._id,
    itemType: "ClassEvaluation",
  }).lean();

  if (existingAttempt) {
    const retakeRequest = await EvaluationRetakeRequest.findOne({
      student: student._id,
      evaluation: evaluation._id,
      status: "approved",
    }).lean();

    if (!retakeRequest) {
      throw new Error(
        "You have already attempted this evaluation. A retake request must be approved by an admin before you can retake it.",
      );
    }

    // Consume the approved request so it cannot be reused indefinitely.
    await EvaluationRetakeRequest.findOneAndUpdate(
      { _id: retakeRequest._id },
      { status: "consumed", reviewedAt: new Date() },
    );
  }

  // 3. Fetch all questions belonging to the evaluation
  const [objectiveQuestions, theoryQuestions] = await Promise.all([
    ObjectiveQuestion.find({
      classEvaluation: evaluation._id,
    }).select("_id question"),

    TheoryQuestion.find({
      classEvaluation: evaluation._id,
    }).select("_id question acceptableAnswers"),
  ]);

  const totalObjectiveQuestions = objectiveQuestions.length;
  const totalTheoryQuestions = theoryQuestions.length;

  // Theory questions carry twice the mark of objective questions
  const maximumScore = totalObjectiveQuestions + totalTheoryQuestions * 2;

  if (maximumScore === 0) {
    throw new Error("This evaluation has no questions");
  }

  let earnedScore = 0;

  // Per-question review (correct/incorrect only, never the correct answers).
  const questionResults: {
    questionId: string;
    type: "objective" | "theory";
    correct: boolean;
    score: number;
    maxScore: number;
    selectedOptionIds?: string[];
    submittedAnswer?: string;
  }[] = [];

  // 4. Mark objective questions (1 mark each)
  const objectiveQuestionMap = new Map(
    objectiveQuestions.map((question) => [question._id.toString(), question]),
  );

  const submittedObjectiveIds = new Set<string>();

  const selectedOptionIds = data.objectiveAnswers.flatMap(
    (answer) => answer.selectedOptionIds,
  );

  const options = await Option.find({
    _id: { $in: selectedOptionIds },
  }).select("_id objectiveQuestion isCorrect");

  const optionMap = new Map(
    options.map((option) => [option._id.toString(), option]),
  );

  for (const answer of data.objectiveAnswers) {
    const question = objectiveQuestionMap.get(answer.questionId);

    if (!question) {
      throw new Error("Invalid objective question supplied");
    }

    if (submittedObjectiveIds.has(answer.questionId)) {
      throw new Error("Duplicate objective question answer supplied");
    }

    submittedObjectiveIds.add(answer.questionId);

    // Retrieve all selected options
    const selectedOptions = answer.selectedOptionIds.map((optionId) =>
      optionMap.get(optionId),
    );

    // Ensure every selected option exists and belongs to this question
    if (
      selectedOptions.some(
        (option) =>
          !option || option.objectiveQuestion.toString() !== answer.questionId,
      )
    ) {
      throw new Error("Invalid option selected for objective question");
    }

    // Award a mark only if at least one option was selected
    // and every selected option is correct
    const isCorrect =
      selectedOptions.length > 0 &&
      selectedOptions.every((option) => option!.isCorrect);

    if (isCorrect) {
      earnedScore += 1;
    }

    questionResults.push({
      questionId: answer.questionId,
      type: "objective",
      correct: isCorrect,
      score: isCorrect ? 1 : 0,
      maxScore: 1,
      selectedOptionIds: answer.selectedOptionIds,
    });
  }
  // 5. Mark theory questions (2 marks each)
  const theoryQuestionMap = new Map(
    theoryQuestions.map((question) => [question._id.toString(), question]),
  );

  const submittedTheoryIds = new Set<string>();

  const theoryResults = await Promise.all(
    data.theoryAnswers.map(async (answer) => {
      const question = theoryQuestionMap.get(answer.questionId);

      if (!question) {
        throw new Error("Invalid theory question supplied");
      }

      if (submittedTheoryIds.has(answer.questionId)) {
        throw new Error("Duplicate theory question answer supplied");
      }

      submittedTheoryIds.add(answer.questionId);

      let score = 0;

      if (answer.submittedAnswer.trim()) {
        const result = await checkAnswer(
          answer.submittedAnswer,
          question.acceptableAnswers,
        );

        // Only award marks if similarity meets the threshold
        if (result.isCorrect) {
          const similarity = Math.max(0, Math.min(result.score, 1));
          score = similarity * 2;
        }
      }

      const correct = score > 0;
      earnedScore += score;

      questionResults.push({
        questionId: answer.questionId,
        type: "theory",
        correct,
        score: Number(score.toFixed(2)),
        maxScore: 2,
        submittedAnswer: answer.submittedAnswer || "",
      });

      return score;
    }),
  );

  earnedScore += theoryResults.reduce((total, score) => total + score, 0);

  // 6. Calculate percentage and determine pass/fail
  const evaluationScore = Number(
    ((earnedScore / maximumScore) * 100).toFixed(2),
  );

  const evaluationPassed = evaluationScore >= 40;

  // 7. Create or update student progress
  const update = evaluationPassed
    ? {
        $set: {
          completed: true,
          completedAt: new Date(),
          evaluationPassed: true,
          evaluationScore,
          questionResults,
        },
      }
    : {
        $set: {
          completed: false,
          evaluationPassed: false,
          evaluationScore,
          questionResults,
        },
        $unset: {
          completedAt: 1,
        },
      };

  const studentProgress = await StudentProgress.findOneAndUpdate(
    {
      student: student._id,
      item: evaluation._id,
      itemType: "ClassEvaluation",
    },
    update,
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  // 8. Return evaluation result
  return {
    evaluation: {
      id: evaluation._id,
      title: evaluation.title,
    },
    score: {
      earned: Number(earnedScore.toFixed(2)),
      maximum: maximumScore,
      percentage: evaluationScore,
    },
    passed: evaluationPassed,
    questionResults,
    studentProgress,
  };
};
