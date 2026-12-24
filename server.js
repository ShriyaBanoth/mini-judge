const express = require("express");
const { Queue, QueueEvents } = require("bullmq");
const { MongoClient } = require("mongodb");
const judge = require("./judge");
const Redis = require("ioredis");

const connection = { host: "127.0.0.1", port: 6380 };
const queue = new Queue("submissions", { connection });
const events = new QueueEvents("submissions", { connection });
events.setMaxListeners(0);
const redis = new Redis(connection);
const LIMIT = Number(process.env.RATE_LIMIT || 5);
const submissions = new MongoClient("mongodb://127.0.0.1:27018").db("judge").collection("submissions");

const app = express();
app.use(express.text({ limit: "50kb" }));
app.use(express.static("public"));

app.get("/problems", (req, res) => res.json(Object.fromEntries(Object.entries(judge.problems).map(([id, { title, statement }]) => [id, { title, statement }]))));

app.get("/submissions", async (req, res) => {
  res.json(await submissions.find({}, { projection: { code: 0 } }).sort({ createdAt: -1 }).limit(10).toArray());
});

app.post("/submit", async (req, res) => {
  const id = req.query.problem;
  if (typeof req.body !== "string" || !Object.hasOwn(judge.problems, id)) return res.status(400).json({ error: "Bad request" });
  const key = "rate:" + req.ip;
  const [, [, count]] = await redis.multi().set(key, 0, "EX", 60, "NX").incr(key).exec();
  if (count > LIMIT) return res.status(429).json({ error: "Too many submissions, wait a minute" });
  const language = req.query.language === "python" ? "python" : "java";
  const job = await queue.add("judge", { code: req.body, id, language });
  res.json({ jobId: job.id });
});

app.get("/status/:jobId", async (req, res) => {
  const { jobId } = req.params;
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  let updated = false;
  const send = (status, done = false) => {
    if (res.writableEnded) return;
    updated = true;
    res.write(`data: ${JSON.stringify({ status, done })}\n\n`);
    if (done) res.end();
  };
  const listeners = {
    progress: (e) => e.jobId === jobId && send(e.data),
    completed: (e) => e.jobId === jobId && send(e.returnvalue, true),
    failed: (e) => e.jobId === jobId && send("Judging failed", true),
  };
  for (const name in listeners) events.on(name, listeners[name]);
  res.on("close", () => {
    for (const name in listeners) events.off(name, listeners[name]);
  });

  const job = await queue.getJob(jobId);
  if (!job) return send("Unknown job", true);
  const state = await job.getState();
  if (state === "completed") send((await queue.getJob(jobId)).returnvalue, true);
  else if (state === "failed") send("Judging failed", true);
  else if (!updated) send(typeof job.progress === "string" ? job.progress : "Queued");
});

app.listen(3000, "127.0.0.1", () => console.log("Judge running on http://localhost:3000"));
