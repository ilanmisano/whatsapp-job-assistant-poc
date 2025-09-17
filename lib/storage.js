const fs = require("fs");
const path = require("path");
const DB_PATH = path.join(__dirname, "..", "data", "users.json");

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}
function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
function getUser(phone) {
  const db = loadDB();
  return db[phone] || null;
}
function setUser(phone, data) {
  const db = loadDB();
  db[phone] = { ...(db[phone] || {}), ...data };
  saveDB(db);
}

module.exports = { getUser, setUser };
