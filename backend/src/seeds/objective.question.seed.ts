import ObjectiveQuestion from "../models/assessment/objective.question.model";
import { Types } from "mongoose";


const questions = [
  // Bible Investigation Class (BIC)
  {
    question: "What is eternal life?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Why do only a very few people live a genuine Christian life?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Where do we find the truth about Jesus?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "People without Christ in their hearts prefer evil to good; Why?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Jesus claimed to be?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Who does Jesus say wrote about him?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Why did God send Jesus to us?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Why did they seek to kill Jesus?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "What does Jesus promise those who know the truth? (John 8:32)",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "What does the Good Shepherd promise his sheep in John 10:11?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Where are we sent?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "How may we be treated by others if we follow the Lord?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "What is Jesus’ promise to those who serve him?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Tick all of the phrases that define 'New Life'.",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Jesus promises eternal life to those who _______.",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "What are three of the blessings to be claimed by those who truly believe in Jesus Christ?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "What is the first work of the Holy Spirit in anyone's life (John 16:8)?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },
  {
    question: "Who is a Disciple?",
    evaluationKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment",
  },

  // Basic Foundation Course
  {
    question: "With the new birth, we join the Christian family, True/False",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Who is able to take away our sin?",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Only believers can receive salvation, True/False. (Rom. 10:13)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "There are several ways to salvation, True/False (Acts 4:12)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Choose 3 consequences of sin from the options below.",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Who planned Salvation? (Eph. 2:8-9)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Why do we need salvation? - Rom. 3:23, John 14:6 (Choose 2)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "What are the roles of Christian living after salvation? (Choose all that apply)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "Why is Water Baptism important? (Matt. 28:19)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "What is the meaning of Water Baptism?",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "What is the pattern of water Baptism?",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "What is the evidence of baptism in the Holy Spirit?",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "How can you receive the baptism of the Holy Spirit? (select all that apply)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
  {
    question: "List 4 steps to salvation (Rom 10:17, Acts 16:31, 1 John 1:9, John 1:12)",
    evaluationKey: "Basic Foundation Course:Basic Foundation Course Assessment",
  },
];


const seedObjectiveQuestions = async (
  evaluationMap: Map<string, Types.ObjectId>,
): Promise<Map<string, Types.ObjectId>> => {
  const questionMap = new Map<string, Types.ObjectId>();

  for (const question of questions) {
    const evaluationId = evaluationMap.get(question.evaluationKey);

    if (!evaluationId) {
      throw new Error(`Evaluation not found: ${question.evaluationKey}`);
    }

    const doc = await ObjectiveQuestion.findOneAndUpdate(
      {
        question: question.question,
        classEvaluation: evaluationId,
      },
      {
        $set: {
          question: question.question,
          classEvaluation: evaluationId,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );

    if (!doc) throw new Error("Failed to seed objective question");

    questionMap.set(`${question.evaluationKey}:${question.question}`, doc._id);
  }

  console.log("Objective questions seeded successfully");
  return questionMap;
};

export default seedObjectiveQuestions;



