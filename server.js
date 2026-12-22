const express = require("express");
const judge = require("./judge");

const app = express();
app.use(express.text());
app.use(express.static("public"));

app.post("/submit", (req, res) => {
  if (typeof req.body !== "string") return res.status(400).json({ error: "Send code as text/plain" });
  res.json({ verdict: judge(req.body) });
});

app.listen(3000, "127.0.0.1", () => console.log("Judge running on http://localhost:3000"));
