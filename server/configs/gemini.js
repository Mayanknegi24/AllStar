import axios from "axios";

const DEFAULT_GEMINI_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
];

const stripCodeFences = (text) =>
    text
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

export const hasGeminiKey = () => Boolean(process.env.GEMINI_API_KEY?.trim());

/**
 * Calls Google Gemini generateContent REST API with JSON response mode
 * and falls back across active model IDs on transient 404/503/timeout errors.
 */
export const callGeminiJson = async (prompt, { temperature = 0.6, timeout = 12000 } = {}) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;

    const configuredModel = process.env.GEMINI_MODEL?.trim();
    const models = configuredModel
        ? [configuredModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== configuredModel)]
        : DEFAULT_GEMINI_MODELS;

    let lastError = null;

    for (const model of models) {
        try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const response = await axios.post(
                endpoint,
                {
                    contents: [{ role: "user", parts: [{ text: prompt }] }],
                    generationConfig: {
                        responseMimeType: "application/json",
                        temperature,
                    },
                },
                { timeout }
            );

            const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!rawText) {
                throw new Error(`Empty response from ${model}`);
            }

            return {
                data: JSON.parse(stripCodeFences(rawText)),
                model,
            };
        } catch (error) {
            lastError = error;
            const status = error.response?.status;
            // Do not retry other models on invalid API key / auth errors
            if (status === 400 || status === 401 || status === 403) {
                break;
            }
        }
    }

    throw lastError || new Error("Gemini request failed");
};

