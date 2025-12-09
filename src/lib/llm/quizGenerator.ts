export interface QuizTerm {
  id: string;
  baseForm: string;
  translatedSample?: string;
}

export interface GeneratedQuestion {
  vocabTermId: string;
  questionType: "meaning-mc";
  prompt: string;
  options: Record<string, string>;
  correctOption: "A" | "B" | "C" | "D";
}

export interface GenerateQuizInput {
  terms: QuizTerm[];
  numQuestions?: number;
}

export interface GenerateQuizOutput {
  questions: GeneratedQuestion[];
  model: string;
  debugMode: boolean;
}

// Common wrong answer templates for mock mode
const WRONG_ANSWERS_POOL = [
  "một hành động không liên quan",
  "trạng thái tĩnh lặng",
  "sự kết thúc đột ngột",
  "quá trình chậm chạp",
  "điều kiện bất lợi",
  "sự thay đổi nhỏ",
  "tình huống phức tạp",
  "kết quả không mong đợi",
  "sự khởi đầu mới",
  "trạng thái cân bằng",
];

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getRandomWrongAnswers(count: number, excludeText: string): string[] {
  const filtered = WRONG_ANSWERS_POOL.filter(
    (a) => !a.toLowerCase().includes(excludeText.toLowerCase())
  );
  return shuffleArray(filtered).slice(0, count);
}

/**
 * Generate quiz questions from vocabulary terms
 * Currently uses mock mode, ready for LLM integration
 */
export async function generateQuizFromTerms(
  input: GenerateQuizInput
): Promise<GenerateQuizOutput> {
  const { terms } = input;
  const numQuestions = Math.min(input.numQuestions ?? 10, terms.length);

  // Check for OpenAI API key for future LLM integration
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey) {
    // TODO: Implement real LLM-based quiz generation
    // For now, fall through to mock mode
  }

  // Mock mode: generate simple multiple choice questions
  const selectedTerms = shuffleArray(terms).slice(0, numQuestions);

  const questions: GeneratedQuestion[] = selectedTerms.map((term) => {
    const correctAnswer =
      term.translatedSample || `nghĩa của "${term.baseForm}"`;

    const wrongAnswers = getRandomWrongAnswers(3, term.baseForm);

    // Randomly assign correct answer to A, B, C, or D
    const options: Record<string, string> = {};
    const shuffledOptions = shuffleArray([correctAnswer, ...wrongAnswers]);
    const optionKeys: ("A" | "B" | "C" | "D")[] = ["A", "B", "C", "D"];

    let correctOption: "A" | "B" | "C" | "D" = "A";

    shuffledOptions.forEach((opt, idx) => {
      options[optionKeys[idx]] = opt;
      if (opt === correctAnswer) {
        correctOption = optionKeys[idx];
      }
    });

    return {
      vocabTermId: term.id,
      questionType: "meaning-mc" as const,
      prompt: `Từ "${term.baseForm}" trong tiếng Anh có nghĩa gần nhất là gì?`,
      options,
      correctOption,
    };
  });

  return {
    questions,
    model: "mock-quiz-generator",
    debugMode: true,
  };
}

/**
 * Check if quiz generator is in mock mode
 */
export function isQuizGeneratorMockMode(): boolean {
  return !process.env.OPENAI_API_KEY;
}
