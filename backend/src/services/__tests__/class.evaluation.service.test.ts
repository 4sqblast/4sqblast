
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Types } from "mongoose";

import Student from "../../models/student.model";
import Class from "../../models/attendance/class.model";
import ClassEvaluation from "../../models/assessment/class.evaluation.model";
import ObjectiveQuestion from "../../models/assessment/objective.question.model";
import TheoryQuestion from "../../models/assessment/theory.question.model";
import Option from "../../models/assessment/option.model";
import Teacher from "../../models/attendance/teacher.model";
import StudentProgress from "../../models/attendance/student.progress.model";

vi.mock("../../utils/semantic.matcher", () => ({
  checkAnswer: vi.fn(),
}));

import { checkAnswer } from "../../utils/semantic.matcher";

import {
  getClassEvaluation,
  scoreClassEvaluation,
} from "../class.evaluation.service";

describe("Class Evaluation Service", () => {
  let studentPhone: string;
  let evaluationId: Types.ObjectId;
  let objectiveQuestionId: Types.ObjectId;
  let correctOptionId: Types.ObjectId;
  let incorrectOptionId: Types.ObjectId;
  let theoryQuestionId: Types.ObjectId;

  beforeEach(async () => {
    studentPhone = "08012345678";

    await Student.create({
      firstname: "David",
      lastname: "James",
      phone: studentPhone,
      address: "Lagos",
      dob: new Date("2010-05-15"),
      status: "active",
    });

    const teacher = await Teacher.create({
      name: "John Doe",
    });

    const classDoc = await Class.create({
      title: "Junior Class",
      position: 1,
      teachers: [teacher._id],
    });

    const evaluation = await ClassEvaluation.create({
      title: "Faith Assessment",
      position: 1,
      open: true,
      class: classDoc._id,
    });

    evaluationId = evaluation._id;

    const objective = await ObjectiveQuestion.create({
      question: "What is faith?",
      classEvaluation: evaluationId,
    });

    objectiveQuestionId = objective._id;

    const correctOption = await Option.create({
      text: "Trust in God",
      isCorrect: true,
      objectiveQuestion: objectiveQuestionId,
    });

    correctOptionId = correctOption._id;

    const incorrectOption = await Option.create({
      text: "Doubt in God",
      isCorrect: false,
      objectiveQuestion: objectiveQuestionId,
    });

    incorrectOptionId = incorrectOption._id;

    const theory = await TheoryQuestion.create({
      question: "Explain faith",
      acceptableAnswers: ["Trusting God", "Believing in God"],
      classEvaluation: evaluationId,
    });

    theoryQuestionId = theory._id;

    vi.mocked(checkAnswer).mockReset();
  });

  describe("getClassEvaluation", () => {
    it("should retrieve evaluation with objective and theory questions", async () => {
      const result = await getClassEvaluation(
        evaluationId.toString(),
      );

      expect(result.evaluation.title).toBe("Faith Assessment");
      expect(result.objectiveQuestions).toHaveLength(1);
      expect(result.theoryQuestions).toHaveLength(1);

      expect(result.objectiveQuestions[0]?.options).toHaveLength(2);
    });

    it("should reject an invalid evaluation ID", async () => {
      await expect(
        getClassEvaluation(new Types.ObjectId().toString()),
      ).rejects.toThrow("Class evaluation not found");
    });

    it("should return an empty question list when evaluation has no questions", async () => {
      await ObjectiveQuestion.deleteMany({});
      await TheoryQuestion.deleteMany({});

      const result = await getClassEvaluation(
        evaluationId.toString(),
      );

      expect(result.objectiveQuestions).toHaveLength(0);
      expect(result.theoryQuestions).toHaveLength(0);
    });
  });

  describe("scoreClassEvaluation", () => {
    const createSubmission = (
      selectedOptionId: string,
      submittedAnswer = "Trusting God",
    ) => ({
      studentPhoneNumber: "08012345678",
      evaluationId: "",
      objectiveAnswers: [
        {
          questionId: "",
          selectedOptionId,
        },
      ],
      theoryAnswers: [
        {
          questionId: "",
          submittedAnswer,
        },
      ],
    });

    it("should score a correct submission and pass the student", async () => {
      vi.mocked(checkAnswer).mockResolvedValue({
        isCorrect: true,
        score: 1,
      });

      const submission = createSubmission(correctOptionId.toString());

      submission.evaluationId = evaluationId.toString();
      submission.objectiveAnswers[0]!.questionId =
        objectiveQuestionId.toString();
      submission.theoryAnswers[0]!.questionId =
        theoryQuestionId.toString();

      const result = await scoreClassEvaluation(submission);

      // Objective: 1 mark
      // Theory: 2 marks
      // Maximum: 3 marks

      expect(result.score.earned).toBe(3);
      expect(result.score.maximum).toBe(3);
      expect(result.score.percentage).toBe(100);
      expect(result.passed).toBe(true);
      expect(result.studentProgress.completed).toBe(true);
    });

    it("should fail when the student scores below 40%", async () => {
      vi.mocked(checkAnswer).mockResolvedValue({
        isCorrect: false,
        score: 0.3,
      });

      const submission = createSubmission(incorrectOptionId.toString());

      submission.evaluationId = evaluationId.toString();
      submission.objectiveAnswers[0]!.questionId =
        objectiveQuestionId.toString();
      submission.theoryAnswers[0]!.questionId =
        theoryQuestionId.toString();

      const result = await scoreClassEvaluation(submission);

      expect(result.score.earned).toBe(0);
      expect(result.score.percentage).toBe(0);
      expect(result.passed).toBe(false);
      expect(result.studentProgress.completed).toBe(false);
    });

    it("should reject an unknown student", async () => {
      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: "08000000000",
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [],
          theoryAnswers: [],
        }),
      ).rejects.toThrow("Student not found");
    });

    it("should reject an unknown evaluation", async () => {
      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: new Types.ObjectId().toString(),
          objectiveAnswers: [],
          theoryAnswers: [],
        }),
      ).rejects.toThrow("Class evaluation not found");
    });

    it("should reject an evaluation with no questions", async () => {
      await ObjectiveQuestion.deleteMany({});
      await TheoryQuestion.deleteMany({});

      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [],
          theoryAnswers: [],
        }),
      ).rejects.toThrow("This evaluation has no questions");
    });

    it("should reject an invalid objective question", async () => {
      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [
            {
              questionId: new Types.ObjectId().toString(),
              selectedOptionId: correctOptionId.toString(),
            },
          ],
          theoryAnswers: [],
        }),
      ).rejects.toThrow("Invalid objective question supplied");
    });

    it("should reject an option belonging to another question", async () => {
      const anotherQuestion = await ObjectiveQuestion.create({
        question: "Another question?",
        classEvaluation: evaluationId,
      });

      const anotherOption = await Option.create({
        text: "Another answer",
        isCorrect: true,
        objectiveQuestion: anotherQuestion._id,
      });

      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [
            {
              questionId: objectiveQuestionId.toString(),
              selectedOptionId: anotherOption._id.toString(),
            },
          ],
          theoryAnswers: [],
        }),
      ).rejects.toThrow(
        "Invalid option selected for objective question",
      );
    });

    it("should reject duplicate objective answers", async () => {
      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [
            {
              questionId: objectiveQuestionId.toString(),
              selectedOptionId: correctOptionId.toString(),
            },
            {
              questionId: objectiveQuestionId.toString(),
              selectedOptionId: incorrectOptionId.toString(),
            },
          ],
          theoryAnswers: [],
        }),
      ).rejects.toThrow(
        "Duplicate objective question answer supplied",
      );
    });

    it("should reject duplicate theory answers", async () => {
      await expect(
        scoreClassEvaluation({
          studentPhoneNumber: studentPhone,
          evaluationId: evaluationId.toString(),
          objectiveAnswers: [],
          theoryAnswers: [
            {
              questionId: theoryQuestionId.toString(),
              submittedAnswer: "Trusting God",
            },
            {
              questionId: theoryQuestionId.toString(),
              submittedAnswer: "Believing God",
            },
          ],
        }),
      ).rejects.toThrow(
        "Duplicate theory question answer supplied",
      );
    });

    it("should not call semantic matching for an empty theory answer", async () => {
      const result = await scoreClassEvaluation({
        studentPhoneNumber: studentPhone,
        evaluationId: evaluationId.toString(),
        objectiveAnswers: [],
        theoryAnswers: [
          {
            questionId: theoryQuestionId.toString(),
            submittedAnswer: "   ",
          },
        ],
      });

      expect(checkAnswer).not.toHaveBeenCalled();
      expect(result.score.earned).toBe(0);
    });
  });
});
