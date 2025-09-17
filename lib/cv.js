const axios = require("axios");
const fs = require("fs");
const path = require("path");

async function downloadMediaToFile(mediaUrl, filename) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  const { data } = await axios.get(mediaUrl, {
    responseType: "arraybuffer",
    auth: { username: TWILIO_ACCOUNT_SID, password: TWILIO_AUTH_TOKEN },
    timeout: 20000
  });
  const outPath = path.join(__dirname, "..", "storage", "cvs", filename);
  fs.writeFileSync(outPath, data);
  return outPath;
}

async function extractTextFromPdf(filePath) {
  const pdfParse = require("pdf-parse");
  const dataBuffer = fs.readFileSync(filePath);
  const res = await pdfParse(dataBuffer);
  return res.text || "";
}

module.exports = { downloadMediaToFile, extractTextFromPdf };
