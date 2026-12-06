import Option from "../models/assessment/option.model";
import { Types } from "mongoose";

const options = [
  // ==========================================
  // BIBLE INVESTIGATION CLASS (BIC)
  // ==========================================
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What is eternal life?",
    options: [
      { text: "Getting baptized", isCorrect: false },
      { text: "Knowing God and Jesus personally", isCorrect: true },
      { text: "Living by the Golden rule", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Why do only a very few people live a genuine Christian life?",
    options: [
      { text: "They are sinner", isCorrect: false },
      { text: "They won’t come to Jesus", isCorrect: true },
      { text: "They don’t understand.", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Where do we find the truth about Jesus?",
    options: [
      { text: "In newspapers and religious books", isCorrect: false },
      { text: "By believing what people say", isCorrect: false },
      { text: "In the bible", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:People without Christ in their hearts prefer evil to good; Why?",
    options: [
      { text: "Because they can’t help it", isCorrect: false },
      { text: "Because they choose not to come to the light of Jesus and be saved.", isCorrect: true },
      { text: "Because there is a greater pleasure in evil", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Jesus claimed to be?",
    options: [
      { text: "30 years", isCorrect: false },
      { text: "About the same age as Abraham", isCorrect: false },
      { text: "Ageless or eternal", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Who does Jesus say wrote about him?",
    options: [
      { text: "Moses", isCorrect: true },
      { text: "Isaiah", isCorrect: false },
      { text: "David", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Why did God send Jesus to us?",
    options: [
      { text: "To save the world", isCorrect: true },
      { text: "To judge the world", isCorrect: false },
      { text: "To condemn the world", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Why did they seek to kill Jesus?",
    options: [
      { text: "Blasphemy", isCorrect: true },
      { text: "Healing", isCorrect: false },
      { text: "He claimed equality with God", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What does Jesus promise those who know the truth? (John 8:32)",
    options: [
      { text: "Freedom", isCorrect: true },
      { text: "Eternal life", isCorrect: false },
      { text: "Happiness", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What does the Good Shepherd promise his sheep in John 10:11?",
    options: [
      { text: "Abundance", isCorrect: false },
      { text: "Protection", isCorrect: false },
      { text: "Lay down his life for them", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Where are we sent?",
    options: [
      { text: "To church", isCorrect: false },
      { text: "To the pastors", isCorrect: false },
      { text: "Into the world", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:How may we be treated by others if we follow the Lord?",
    options: [
      { text: "With honor and respect", isCorrect: false },
      { text: "With persecution", isCorrect: true },
      { text: "With wealth and prosperity", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What is Jesus’ promise to those who serve him?",
    options: [
      { text: "Eternal damnation", isCorrect: false },
      { text: "Fame", isCorrect: false },
      { text: "Honor from the Father", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Tick all of the phrases that define 'New Life'.",
    options: [
      { text: "Dead to sin and alive in Christ", isCorrect: true },
      { text: "A life in Christ Jesus", isCorrect: true },
      { text: "Fame", isCorrect: false },
      { text: "Spiritual rebirth", isCorrect: true },
      { text: "Abundance", isCorrect: false },
      { text: "Accepting Jesus Christ as your Lord and Savior", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Jesus promises eternal life to those who _______.",
    options: [
      { text: "Believe in him", isCorrect: true },
      { text: "Love one another", isCorrect: false },
      { text: "Obey his commandments", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What are three of the blessings to be claimed by those who truly believe in Jesus Christ?",
    options: [
      { text: "Tribulations", isCorrect: false },
      { text: "Light", isCorrect: true },
      { text: "Money", isCorrect: false },
      { text: "Eternal Life", isCorrect: true },
      { text: "We will know when he will come", isCorrect: false },
      { text: "Peace", isCorrect: true },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:What is the first work of the Holy Spirit in anyone's life (John 16:8)?",
    options: [
      { text: "To convict of sin", isCorrect: true },
      { text: "To heal", isCorrect: false },
      { text: "To help pass exams", isCorrect: false },
      { text: "To do miracles", isCorrect: false },
    ],
  },
  {
    questionKey: "Bible Investigation Class (BIC):Bible Investigation Class (BIC) Assessment:Who is a Disciple?",
    options: [
      { text: "A follower of the world", isCorrect: false },
      { text: "A church goer", isCorrect: false },
      { text: "A follower of God", isCorrect: true },
      { text: "A mentee", isCorrect: false },
    ],
  },

  // ==========================================
  // BASIC FOUNDATION COURSE
  // ==========================================
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:With the new birth, we join the Christian family, True/False",
    options: [
      { text: "True", isCorrect: true },
      { text: "False", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Who is able to take away our sin?",
    options: [
      { text: "Mary the mother of Jesus", isCorrect: false },
      { text: "Angel Gabriel", isCorrect: false },
      { text: "Jesus Christ alone", isCorrect: true },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Only believers can receive salvation, True/False. (Rom. 10:13)",
    options: [
      { text: "True", isCorrect: true },
      { text: "False", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:There are several ways to salvation, True/False (Acts 4:12)",
    options: [
      { text: "True", isCorrect: false },
      { text: "False", isCorrect: true },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Choose 3 consequences of sin from the options below.",
    options: [
      { text: "It grieves God", isCorrect: true },
      { text: "It gives us wisdom", isCorrect: false },
      { text: "It condemns", isCorrect: true },
      { text: "It brings everlasting punishment", isCorrect: true },
      { text: "It opens our eyes", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Who planned Salvation? (Eph. 2:8-9)",
    options: [
      { text: "God the Father", isCorrect: true },
      { text: "God the Son", isCorrect: false },
      { text: "God the Holy Spirit", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Why do we need salvation? - Rom. 3:23, John 14:6 (Choose 2)",
    options: [
      { text: "Because we have all sinned", isCorrect: true },
      { text: "Because salvation is the only way to Heaven", isCorrect: true },
      { text: "Because we can have it", isCorrect: false },
      { text: "So we can be a member of the church", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:What are the roles of Christian living after salvation? (Choose all that apply)",
    options: [
      { text: "Daily prayer", isCorrect: true },
      { text: "Daily Bible reading", isCorrect: true },
      { text: "Passing your exam", isCorrect: false },
      { text: "Witnessing", isCorrect: true },
      { text: "Going to a Bible-believing church", isCorrect: true },
      { text: "Respecting others", isCorrect: true },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:Why is Water Baptism important? (Matt. 28:19)",
    options: [
      { text: "Because Jesus commanded it", isCorrect: true },
      { text: "So give everyone the opportunity to learn to swim", isCorrect: false },
      { text: "To show the church that we are now renewed", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:What is the meaning of Water Baptism?",
    options: [
      { text: "Burying the past", isCorrect: false },
      { text: "The death, burial and resurrection of Jesus Christ", isCorrect: true },
      { text: "Looking up to Jesus", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:What is the pattern of water Baptism?",
    options: [
      { text: "Immersion", isCorrect: true },
      { text: "Sprinkling", isCorrect: false },
      { text: "Holy water", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:What is the evidence of baptism in the Holy Spirit?",
    options: [
      { text: "Preaching the gospel to all Nations", isCorrect: false },
      { text: "Speaking in Tongues", isCorrect: true },
      { text: "Healing the sick", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:How can you receive the baptism of the Holy Spirit? (select all that apply)",
    options: [
      { text: "Be born-again", isCorrect: true },
      { text: "Ask in faith", isCorrect: true },
      { text: "Focus on God", isCorrect: true },
      { text: "Trust that he freely gives", isCorrect: true },
      { text: "Do nothing", isCorrect: false },
    ],
  },
  {
    questionKey: "Basic Foundation Course:Basic Foundation Course Assessment:List 4 steps to salvation (Rom 10:17, Acts 16:31, 1 John 1:9, John 1:12)",
    options: [
      { text: "Hear the Gospel", isCorrect: true },
      { text: "Accept Jesus as your personal Lord & Saviour", isCorrect: true },
      { text: "Believe in Jesus Christ", isCorrect: true },
      { text: "Be friends with people who know God", isCorrect: false },
      { text: "Confess Him as your Lord & Saviour", isCorrect: true },
      { text: "Attend Church", isCorrect: false },
    ],
  },
];


const seedOptions = async (
  questionMap: Map<string, Types.ObjectId>,
): Promise<void> => {
  for (const questionData of options) {
    const questionId = questionMap.get(questionData.questionKey);

    if (!questionId) {
      throw new Error(
        `Objective question not found: ${questionData.questionKey}`,
      );
    }

    for (const option of questionData.options) {
      await Option.findOneAndUpdate(
        {
          text: option.text,
          objectiveQuestion: questionId,
        },
        {
          $set: {
            text: option.text,
            isCorrect: option.isCorrect,
            objectiveQuestion: questionId,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
        },
      );
    }
  }

  console.log("Options seeded successfully");
};

export default seedOptions;

