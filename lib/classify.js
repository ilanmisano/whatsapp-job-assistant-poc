const URL_PATTERNS = {
  LINKEDIN: /(^https?:\/\/)?(www\.)?linkedin\.com\/jobs\/(view|search|collections|easy-apply)/i,
  WORKDAY: /workday|myworkdayjobs\.com/i
};

function classifyLink(url) {
  if (URL_PATTERNS.LINKEDIN.test(url)) return "LINKEDIN";
  if (URL_PATTERNS.WORKDAY.test(url)) return "WORKDAY";
  return "OTHER";
}

module.exports = { classifyLink };
