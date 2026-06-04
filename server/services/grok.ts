import OpenAI from 'openai';

// Groq API with Meta's Llama 4 Scout model (multimodal — supports image input)
const LLAMA_SCOUT_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export async function analyzeScreenshot(
    apiKey: string,
    base64Image: string,
    mimeType: string = 'image/png'
): Promise<string> {
    const client = new OpenAI({
        apiKey,
        baseURL: GROQ_BASE_URL,
    });

    const response = await client.chat.completions.create({
        model: LLAMA_SCOUT_MODEL,
        messages: [
            {
                role: 'system',
                content: `You are a QA engineer analyzing a screenshot of a software bug. 
Provide a structured analysis:
1. **Summary**: A one-line summary of the issue visible in the screenshot
2. **Steps to Reproduce**: What appears to have led to this state (inferred from the UI)
3. **Expected Behavior**: What should have happened
4. **Actual Behavior**: What is actually shown in the screenshot
5. **Environment**: Any visible OS, browser, or app version info
6. **Severity**: Critical / Major / Minor / Cosmetic

Be concise and factual. Only describe what you can see.`,
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: {
                            url: `data:${mimeType};base64,${base64Image}`,
                        },
                    },
                    {
                        type: 'text',
                        text: 'Analyze this screenshot and describe the bug or issue shown. Provide a structured bug report.',
                    },
                ],
            },
        ],
        max_tokens: 1024,
    });

    const analysis = response.choices[0]?.message?.content;
    if (!analysis) {
        throw new Error('No analysis returned from Llama Scout');
    }

    return analysis;
}
