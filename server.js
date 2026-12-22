const express = require("express");
const { Queue, Worker, QueueEvents } = require("bullmq");
const judge = require("./judge");
const { MongoClient } = require("mongodb");
const submissions = new MongoClient("mongodb://127.0.0.1:27018").db("judge").collection("submissions");

const connection = { host: "127.0.0.1", port: 6380 };
const queue = new Queue("submissions", { connection });
const events = new QueueEvents("submissions", { connection });
new Worker("submissions", (job) => judge(job.data.code, job.data.id), { connection, concurrency: 2 });

const app = express();
app.use(express.text({ limit: "50kb" }));
app.use(express.static("public"));
app.get("/submissions", async (req, res) => {
  res.json(await submissions.find({}, { projection: { code: 0 } }).sort({ createdAt: -1 }).limit(10).toArray());
});
app.get("/problems", (req, res) => res.json(judge.problems));

app.post("/submit", async (req, res) => {
  if (typeof req.body !== "string") return res.status(400).json({ error: "Send code as text/plain" });
  const id = req.query.problem;
  if (!Object.hasOwn(judge.problems, id)) return res.status(400).json({ error: "Unknown problem" });
  try {
    const job = await queue.add("judge", { code: req.body, id });
    const verdict = await job.waitUntilFinished(events);
    await submissions.insertOne({ problem: id, code: req.body, verdict, createdAt: new Date() });
    res.json({ verdict });
  } catch {
    res.status(500).json({ error: "Judging failed" });
  }
});

app.listen(3000, "127.0.0.1", () => console.log("Judge running on http://localhost:3000"));
