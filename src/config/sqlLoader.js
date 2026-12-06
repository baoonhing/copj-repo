/* global __dirname */
const fs = require("fs");
const path = require("path");

const QUERIES_DIR = path.resolve(__dirname, "../../database/queries");
const cache = new Map();

function loadSqlQueries(fileName) {
  if (cache.has(fileName)) {
    return cache.get(fileName);
  }

  const filePath = path.join(QUERIES_DIR, fileName);
  const content = fs.readFileSync(filePath, "utf8");
  const queries = {};

  let currentName = null;
  let buffer = [];

  for (const line of content.split(/\r?\n/)) {
    const match = /^\s*--\s*@name:\s*([A-Za-z0-9_]+)\s*$/.exec(line);
    if (match) {
      if (currentName) {
        queries[currentName] = buffer.join("\n").trim();
      }
      currentName = match[1];
      buffer = [];
    } else if (currentName) {
      buffer.push(line);
    }
  }

  if (currentName) {
    queries[currentName] = buffer.join("\n").trim();
  }

  cache.set(fileName, queries);
  return queries;
}

module.exports = {
  loadSqlQueries,
};
