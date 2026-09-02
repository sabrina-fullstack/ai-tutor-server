import dotenv from "dotenv";
dotenv.config();

import { GoogleGenAI, Type } from "@google/genai";
import { NewTask } from "../types/Task";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY as string,
});

export async function askLLM(message: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: message,
  });

  return response.text as string;
}

export async function extractTask(message: string): Promise<NewTask> {
  const today = new Date().toISOString().split("T")[0];

  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",

    contents: message,

    config: {
      systemInstruction: `
        Today's date is ${today}.

        You extract structured task data from user requests.

        Rules:

        1. title must be short and clear.

        2. priority must be:
           low, medium or high.

        3. If priority is not specified,
           use medium.

        4. category must be:
           study, work, personal or other.

        5. Infer the category from context.

        6. If no category can be inferred,
           use other.
      `,

      responseMimeType: "application/json",

      responseSchema: {
        type: Type.OBJECT,

        properties: {
          title: {
            type: Type.STRING,
          },

          priority: {
            type: Type.STRING,
            enum: ["low", "medium", "high"],
          },

          category: {
            type: Type.STRING,
            enum: ["study", "work", "personal", "other"],
          },

          dueDate: {
            type: Type.STRING,
            nullable: true,
          },

          estimatedMinutes: {
            type: Type.NUMBER,
          },
        },

        required: ["title", "priority", "category", "estimatedMinutes"],
      },
    },
  });

  const task = JSON.parse(response.text as string);

  return task;
}
