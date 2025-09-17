// index.js
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const { classifyLink } = require("./lib/classify");
const { fetchJobText } = require("./lib/scrape");
const { summarizeJob, generateCoverLetter } = require("./lib/openai");
const { getUser, setUser } = require("./lib/storage");
const { downloadMediaToFile, extractTextFromPdf } = require("./lib/cv");

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.get("/", (_, res) => res.status(200).send("OK"));

const TWILIO_BASE = "https://api.twilio.com/2010-04-01";
const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_WHATSAPP_NUMBER,
  PORT
} = process.env;

async function twilioReply(to, body) {
  try {
    const params = new URLSearchParams({
      To: to,
      From: TWILIO_WHATSAPP_NUMBER,
      Body: body
    });
    await axios.post(
      `${TWILIO_BASE}/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      params,
      {
        auth: { username: TWILIO_ACCOUNT_SID, password: TWILIO_AUTH_TOKEN },
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 15000
      }
    );
  } catch (e) {
    console.error("twilioReply error:", e?.response?.data || e.message);
  }
}

app.post("/webhook/whatsapp", async (req, res) => {
  const from = req.body.From;
  const body = (req.body.Body || "").trim();
  const numMedia = parseInt(req.body.NumMedia || "0", 10);

  try {
    let user = getUser(from) || { profile: {}, cvPath: null, cvText: "" };

    if (numMedia > 0) {
      const mediaUrl = req.body.MediaUrl0;
      const contentType = req.body.MediaContentType0 || "";
      if (contentType.includes("pdf")) {
        await twilioReply(from, "📄 CV received. Processing…");
        const filename = `${from.replace(/[^0-9]/g, "")}.pdf`;
        const filePath = await downloadMediaToFile(mediaUrl, filename);
        const text = await extractTextFromPdf(filePath);
        setUser(from, { cvPath: filePath, cvText: text });
        await twilioReply(
          from,
          "✅ CV saved. Send your *profile* like:\nProfile: 5y backend, Python, AWS, EU permit"
        );
      } else {
        await twilioReply(from, "Please upload your CV as a PDF.");
      }
      return res.sendStatus(200);
    }

    if (/^profile:/i.test(body)) {
      const profile = body.replace(/^profile:/i, "").trim();
      setUser(from, { profile: { freeform: profile } });
      await twilioReply(from, "✅ Profile saved. Now send me a job link.");
      return res.sendStatus(200);
    }

    if (/^ok$/i.test(body)) {
      const { lastLink } = getUser(from) || {};
      if (!lastLink) {
        await twilioReply(from, "I don’t have a link yet. Send a job link.");
        return res.sendStatus(200);
      }
      await twilioReply(from, "🔎 Parsing the job page…");
      const jobText = await fetchJobText(lastLink);
      const summary = await summarizeJob(jobText);
      await twilioReply(from, `📝 Job summary:\n${summary}`);

      user = getUser(from) || {};
      const cover = await generateCoverLetter(
        user.cvText || "",
        user.profile || {},
        jobText || ""
      );
      await twilioReply(from, `✉️ Tailored cover letter:\n\n${cover}`);
      return res.sendStatus(200);
    }

    if (/^https?:\/\//i.test(body)) {
      const link = body;
      const type = classifyLink(link);

      if (type === "LINKEDIN") {
        await twilioReply(
          from,
          "🔗 This looks like a LinkedIn Easy Apply role. Please apply directly on LinkedIn.\n\nType 'ok' if you still want a summary + tailored cover letter."
        );
        setUser(from, { lastLink: link, lastType: type });
        return res.sendStatus(200);
      }

      if (type === "WORKDAY") {
        await twilioReply(
          from,
          "🔐 This role requires a Workday/company account. I can’t apply on your behalf.\n\nType 'ok' if you still want a summary + tailored cover letter."
        );
        setUser(from, { lastLink: link, lastType: type });
        return res.sendStatus(200);
      }

      await twilioReply(from, "🔎 Parsing the job page…");
      const jobText = await fetchJobText(link);
      const summary = await summarizeJob(jobText);
      await twilioReply(from, `📝 Job summary:\n${summary}`);

      user = getUser(from) || {};
      const cover = await generateCoverLetter(
        user.cvText || "",
        user.profile || {},
        jobText || ""
      );
      await twilioReply(from, `✉️ Tailored cover letter:\n\n${cover}`);
      return res.sendStatus(200);
    }

    await twilioReply(
      from,
      "👋 Send me:\n• Your CV as a PDF\n• Your profile starting with 'Profile:'\n• A job link\n\nRules:\n• LinkedIn Easy Apply → apply on LinkedIn\n• Workday/login required → I can’t apply\n• Other public pages → I’ll summarize & draft a tailored cover letter"
    );
    return res.sendStatus(200);
  } catch (err) {
    console.error("Webhook error:", err);
    await twilioReply(from, "⚠️ Sorry, something went wrong.");
    return res.sendStatus(200);
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server on http://localhost:${process.env.PORT || 3000}`);
});
