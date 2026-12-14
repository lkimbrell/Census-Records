const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data", "census.json");

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readRecords() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]\n", "utf8");
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeRecords(records) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2) + "\n", "utf8");
}

function normalizeRecord(body, id) {
  const address = body.address && typeof body.address === "object" ? body.address : {};
  return {
    id: id || String(Date.now()),
    numberOfPeople: Number(body.numberOfPeople ?? body.numberOfPeopleAtAddress ?? body.people),
    address: {
      street: String(address.street ?? body.addressStreet ?? body.street ?? "").trim(),
      city: String(address.city ?? body.city ?? "").trim(),
      state: String(address.state ?? body.state ?? "").trim(),
      zipCode: String(address.zipCode ?? address.zip ?? body.zipCode ?? body.zip ?? "").trim()
    },
    year: String(body.year ?? "").trim(),
    censusTaker: String(body.censusTaker ?? body.taker ?? "").trim()
  };
}

function validateRecord(record) {
  const errors = [];
  if (!Number.isInteger(record.numberOfPeople) || record.numberOfPeople < 1) {
    errors.push("Number of people must be a positive whole number.");
  }
  if (!record.address.street) errors.push("Street address is required.");
  if (!record.address.city) errors.push("City is required.");
  if (!record.address.state) errors.push("State is required.");
  if (!record.address.zipCode) errors.push("Zip code is required.");
  if (!/^\d{4}$/.test(record.year)) errors.push("Year must be a four-digit number.");
  if (!record.censusTaker) errors.push("Census taker name is required.");
  return errors;
}

app.get(["/", "/census", "/census-records"], (req, res) => {
  res.render("index", { records: readRecords() });
});

app.get(["/census/create", "/census-create"], (req, res) => {
  res.render("form", {
    record: null,
    action: "/census",
    method: "POST",
    errors: []
  });
});

app.post(["/census", "/census/create", "/census-create"], (req, res) => {
  const record = normalizeRecord(req.body);
  const errors = validateRecord(record);
  if (errors.length) {
    return res.status(400).render("form", {
      record,
      action: "/census",
      method: "POST",
      errors
    });
  }

  const records = readRecords();
  records.push(record);
  writeRecords(records);

  if (req.accepts(["html", "json"]) === "json") {
    return res.status(201).json(record);
  }
  res.redirect("/census");
});

app.get(["/census/:id/edit", "/census-edit/:id"], (req, res) => {
  const record = readRecords().find((item) => item.id === req.params.id);
  if (!record) return res.status(404).send("Census record not found");
  res.render("form", {
    record,
    action: `/census/${record.id}`,
    method: "PUT",
    errors: []
  });
});

function updateRecord(req, res) {
  const records = readRecords();
  const index = records.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).send("Census record not found");
  }

  const record = normalizeRecord(req.body, req.params.id);
  const errors = validateRecord(record);
  if (errors.length) {
    return res.status(400).render("form", {
      record,
      action: `/census/${record.id}`,
      method: "PUT",
      errors
    });
  }

  records[index] = record;
  writeRecords(records);
  if (req.accepts(["html", "json"]) === "json") {
    return res.json(record);
  }
  res.redirect("/census");
}

app.put(["/census/:id", "/census/:id/update"], updateRecord);
app.post(["/census/:id", "/census/:id/update", "/census-edit/:id"], updateRecord);

function deleteRecord(req, res) {
  const records = readRecords();
  const remaining = records.filter((item) => item.id !== req.params.id);
  if (remaining.length === records.length) {
    return res.status(404).send("Census record not found");
  }
  writeRecords(remaining);
  if (req.accepts(["html", "json"]) === "json") {
    return res.status(204).send();
  }
  res.redirect("/census");
}

app.delete(["/census/:id", "/census/:id/delete"], deleteRecord);
app.post(["/census/:id/delete", "/census-delete/:id"], deleteRecord);

app.listen(PORT, () => {
  console.log(`Census Records app listening on http://localhost:${PORT}`);
});

module.exports = app;
