
import OpenAI from 'openai';
import type { z } from 'zod';

export const live = () => !!process.env.GROQ_API_KEY;

function getClient() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error(
      'GROQ_API_KEY is missing. Check your .env file.'
    );
  }

  return new OpenAI({
    apiKey,
    baseURL: 'https://api.groq.com/openai/v1',
  });
}

export async function askJson<T>(
  schema: z.ZodType<T>,
  model: string,
  system: string,
  user: string,
  temperature?: number
) {
  const client = getClient();
  let problem = '';

  for (let attempt = 0; attempt < 3; attempt++) {

    // Send the request to Groq.
    // API errors are allowed to surface directly.
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: system,
        },
        {
          role: 'user',
          content: user + problem,
        },
      ],
      response_format: {
        type: 'json_object',
      },
      max_completion_tokens: 16000,
      ...(temperature === undefined ? {} : { temperature }),
    });

    const text = response.choices[0]?.message?.content ?? '';

    try {
      if (!text.trim()) {
        throw new Error('The model returned an empty response.');
      }

      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');

      if (start === -1 || end === -1) {
        throw new Error('The model did not return valid JSON.');
      }

      const data = schema.parse(
        JSON.parse(text.slice(start, end + 1))
      );

      return {
        data,
        temperatureApplied: temperature !== undefined,
      };

    } catch (error: any) {
      problem = `

Your previous response was invalid:
${String(error.message).slice(0, 600)}

Correct the response and return valid JSON matching the requested structure.
`;
    }
  }

  throw new Error(
    'The model did not return valid output after 3 attempts.'
  );
}
