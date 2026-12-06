import { pipeline, FeatureExtractionPipeline } from "@huggingface/transformers";

let extractor: FeatureExtractionPipeline | null = null;

const getExtractor = async (): Promise<FeatureExtractionPipeline> => {
  if (!extractor) {
    extractor = (await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
      {
        dtype: "q8",
      },
    )) as FeatureExtractionPipeline;
  }

  return extractor;
};

// Load the model before the server starts accepting requests
export const initializeSemanticModel = async () => {
  await getExtractor();
  console.log("Semantic model loaded successfully");
};

interface AnswerCheckResult {
  isCorrect: boolean;
  score: number;
}

export const checkAnswer = async (
  submittedAnswer: string,
  acceptableAnswers: string[],
  threshold = 0.75,
): Promise<AnswerCheckResult> => {
  if (!submittedAnswer.trim() || !acceptableAnswers.length) {
    return {
      isCorrect: false,
      score: 0,
    };
  }

  const extractor = await getExtractor();

  // Generate embeddings for the submitted answer and all acceptable answers
  const output = await extractor([submittedAnswer, ...acceptableAnswers], {
    pooling: "mean",
    normalize: true,
  });

  const embeddings = output.tolist() as number[][];

  const submittedEmbedding = embeddings[0]!;

  // Since embeddings are normalized, their dot product is cosine similarity
  const similarities = embeddings.slice(1).map((expectedEmbedding) => {
    return submittedEmbedding.reduce(
      (total, value, index) => total + value * expectedEmbedding[index]!,
      0,
    );
  });

  // Use the highest similarity against any acceptable answer
  const bestSimilarity = Math.max(...similarities);

  // Clamp the score between 0 and 1
  const score = Math.max(0, Math.min(bestSimilarity, 1));

  return {
    isCorrect: score >= threshold,
    score: Number(score.toFixed(4)),
  };
};
