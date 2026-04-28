import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

async function testGeminiSchedule() {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const prompt = `
      I am a student needing a study schedule. I have 4 hours available each day.
      Here are my current pending assignments and upcoming deadlines:
      [{"title": "Math homework"}]

      Please generate a day-by-day study schedule for the next 7 days.
      Format the response purely as a JSON object (no markdown, no code blocks) matching this structure:
      {
        "schedule": [
          {
            "day": "Monday",
            "tasks": [
               { "timeRange": "10:00 AM - 12:00 PM", "description": "Work on Physics Assignment", "subject": "Physics" }
            ]
          }
        ]
      }`;

    console.log("Generating with model gemini-2.5-flash...");
    const result = await model.generateContent(prompt);
    console.log('Result Success.');
    console.log(result.response.text());
  } catch (error) {
    console.error('Error:', error);
  }
}

testGeminiSchedule();
