import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkAnswer } from "../semantic.matcher";

describe("Semantic Matcher", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should reject an empty submitted answer", async () => {
    const result = await checkAnswer("", ["acceptable answer"]);

    expect(result.isCorrect).toBe(false);
  });

  it("should reject an empty list of acceptable answers", async () => {
    const result = await checkAnswer("some answer", []);

    expect(result.isCorrect).toBe(false);
  });
});
