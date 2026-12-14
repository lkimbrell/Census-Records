const test = require("node:test");
const assert = require("node:assert/strict");

test("package uses a start script and port 3000 default", () => {
  const pkg = require("../package.json");
  const server = require("fs").readFileSync(require("path").join(__dirname, "..", "server.js"), "utf8");
  assert.equal(pkg.scripts.start, "node server.js");
  assert.match(server, /process\.env\.PORT \|\| 3000/);
});

test("Census form includes every required field", () => {
  const form = require("fs").readFileSync(require("path").join(__dirname, "..", "views", "form.ejs"), "utf8");
  for (const field of ["street", "city", "state", "zipCode", "numberOfPeople", "year", "censusTaker"]) {
    assert.match(form, new RegExp(`name="${field}"`));
  }
});
