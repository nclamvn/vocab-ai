export interface TranslateInput {
  text: string;
  context?: string;
  sourceLang?: string;
  targetLang?: string;
}

export interface TranslateOutput {
  translatedText: string;
  model: string;
  debugMode: boolean;
}

/**
 * Translate text using LLM
 * Falls back to mock mode if no API key is configured
 */
export async function translateText(
  input: TranslateInput
): Promise<TranslateOutput> {
  const { text, context, sourceLang = "en", targetLang = "vi" } = input;

  // Check if OpenAI API key is available
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    // Mock mode - return simulated translation
    return mockTranslate(text, sourceLang, targetLang);
  }

  // Real OpenAI translation
  try {
    return await openaiTranslate(text, context, sourceLang, targetLang, apiKey);
  } catch (error) {
    console.error("OpenAI translation failed, falling back to mock:", error);
    return mockTranslate(text, sourceLang, targetLang);
  }
}

/**
 * Mock translation for development/demo
 */
function mockTranslate(
  text: string,
  sourceLang: string,
  targetLang: string
): TranslateOutput {
  // Simple mock translations for common words (for demo purposes)
  const mockDict: Record<string, string> = {
    // Common tech/AI words
    artificial: "nhân tạo",
    intelligence: "trí tuệ",
    machine: "máy",
    learning: "học",
    data: "dữ liệu",
    model: "mô hình",
    algorithm: "thuật toán",
    network: "mạng",
    neural: "thần kinh",
    deep: "sâu",
    training: "huấn luyện",
    prediction: "dự đoán",
    feature: "đặc trưng",
    compute: "tính toán",
    performance: "hiệu suất",
  };

  // Check if text is a single word in our dict
  const lowerText = text.toLowerCase().trim();
  if (mockDict[lowerText]) {
    return {
      translatedText: mockDict[lowerText],
      model: "mock-local",
      debugMode: true,
    };
  }

  // For phrases/sentences, add a mock Vietnamese translation marker
  const mockTranslation = `[${targetLang}] ${text}`;

  return {
    translatedText: mockTranslation,
    model: "mock-local",
    debugMode: true,
  };
}

/**
 * Real OpenAI translation
 */
async function openaiTranslate(
  text: string,
  context: string | undefined,
  sourceLang: string,
  targetLang: string,
  apiKey: string
): Promise<TranslateOutput> {
  const langNames: Record<string, string> = {
    en: "English",
    vi: "Vietnamese",
    zh: "Chinese",
    ja: "Japanese",
    ko: "Korean",
  };

  const sourceLanguage = langNames[sourceLang] || sourceLang;
  const targetLanguage = langNames[targetLang] || targetLang;

  const systemPrompt = `You are a professional translator. Translate the given text from ${sourceLanguage} to ${targetLanguage}.
Rules:
- Provide ONLY the translation, no explanations
- Keep the translation natural and contextually appropriate
- For technical terms, use commonly accepted translations
- Preserve the tone and style of the original`;

  const userPrompt = context
    ? `Context: "${context}"

Translate this specific text: "${text}"`
    : `Translate: "${text}"`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const data = await response.json();
  const translatedText = data.choices?.[0]?.message?.content?.trim();

  if (!translatedText) {
    throw new Error("Empty response from OpenAI");
  }

  return {
    translatedText,
    model: "openai:gpt-4o-mini",
    debugMode: false,
  };
}

/**
 * Check if translation service is in mock mode
 */
export function isTranslationMockMode(): boolean {
  return !process.env.OPENAI_API_KEY;
}
