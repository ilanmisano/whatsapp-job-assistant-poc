const axios = require("axios");
const cheerio = require("cheerio");

async function fetchJobText(url) {
  try {
    const { data } = await axios.get(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml"
      },
      timeout: 12000
    });

    const $ = cheerio.load(data);
    const candidates = [
      "section",
      "article",
      "[data-qa]",
      ".job, .job-details, .content, .description, #job, #description"
    ];
    let text = "";
    candidates.forEach((sel) => {
      $(sel).each((_, el) => (text += $(el).text() + "\n"));
    });
    text = text || $("body").text();
    text = text.replace(/\s+\n/g, "\n").replace(/\n{2,}/g, "\n\n").trim();
    return text.slice(0, 25000);
  } catch (e) {
    return "";
  }
}

module.exports = { fetchJobText };
