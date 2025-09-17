const OpenAI = require("openai");
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function summarizeJob(jobText) {
  if (!jobText) return "I couldn't access the job details (requires login or blocked).";
  const prompt = `Summarize this job in 5 bullets (Title, Company if visible, Key Responsibilities, Required Skills, Must-haves). Keep it concise:\n\n${jobText}`;
  const res = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2
  });
  return res.choices[0].message.content.trim();
}

async function generateCoverLetter(cvText, userProfile, jobText) {
  const prompt = `Write a tailored cover letter (150–200 words) in first person.\nUse the candidate profile and CV highlights to match the job's must-haves with concrete examples.\n\nCANDIDATE PROFILE:\n${JSON.stringify(userProfile, null, 2)}\n\nCV HIGHLIGHTS (raw text):\n${(cvText || "").slice(0, 8000)}\n\nJOB DESCRIPTION (raw text):\n${(jobText || "").slice(0, 8000)}\n`;
  const res = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4
  });
  return res.choices[0].message.content.trim();
}

module.exports = { summarizeJob, generateCoverLetter };
