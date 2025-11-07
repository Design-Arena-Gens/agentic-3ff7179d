const QWEN_ENDPOINT = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';

export type ScriptRequest = {
  idea: string;
  style: string;
  voice: string;
  duration: string;
  aspectRatio: string;
};

export async function generateScriptWithQwen(input: ScriptRequest): Promise<string> {
  const apiKey = process.env.QWEN_API_KEY;
  if (!apiKey) {
    throw new Error('QWEN_API_KEY is not configured.');
  }

  const creativePrompt = buildPrompt(input);

  const response = await fetch(QWEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.QWEN_MODEL ?? 'qwen-plus',
      input: {
        prompt: creativePrompt
      },
      parameters: {
        result_format: 'text',
        temperature: 0.8,
        top_p: 0.8
      }
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to call Qwen API (${response.status}): ${errorBody}`);
  }

  const data = (await response.json()) as {
    output?: {
      text?: string;
      choices?: Array<{
        message?: {
          content?: Array<{ text?: string }> | string;
        };
        text?: string;
      }>;
    };
  };

  const text = extractQwenText(data);
  if (!text) {
    throw new Error('Qwen API returned an empty response.');
  }

  return text.trim();
}

function buildPrompt({ idea, style, voice, duration, aspectRatio }: ScriptRequest): string {
  return [
    'You are a senior cinematic storyteller collaborating with an AI video studio named MovieFlow.',
    'Craft a compelling shooting script for a short-form video in screenplay format.',
    'Respond with numbered scenes. Each scene should include: a brief scene description, key actions, camera directions, and narration or dialogue if relevant.',
    'Keep the pacing tailored to the requested duration.',
    'Close with a short call-to-action and sound design notes.',
    '',
    `Concept: ${idea}`,
    `Visual Style References: ${style}`,
    `Narration & Audio Direction: ${voice}`,
    `Target Duration: ${duration} seconds`,
    `Aspect Ratio: ${aspectRatio}`
  ].join('\n');
}

function extractQwenText(payload: {
  output?: {
    text?: string;
    choices?: Array<{
      message?: {
        content?: Array<{ text?: string }> | string;
      };
      text?: string;
    }>;
  };
}): string | undefined {
  if (!payload?.output) {
    return undefined;
  }
  if (payload.output.text) {
    return payload.output.text;
  }
  const [first] = payload.output.choices ?? [];
  if (!first) {
    return undefined;
  }
  if (typeof first.text === 'string') {
    return first.text;
  }
  const content = first.message?.content;
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content.map((item) => item?.text ?? '').join('\n');
  }
  return undefined;
}
