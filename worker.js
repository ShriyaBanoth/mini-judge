const { Worker } = require("bullmq");
const { MongoClient } = require("mongodb");
const judge = require("./judge");

const submissions = new MongoClient("mongodb://127.0.0.1:27018").db("judge").collection("submissions");

new Worker("submissions", async (job) => {
  const { code, id, language } = job.data;
  console.log("Judging job", job.id);
  const verdict = await judge(code, id, (step) => job.updateProgress(step), language);
  await submissions.insertOne({ problem: id, language, code, verdict, createdAt: new Date() });
  return verdict;
}, { connection: { host: "127.0.0.1", port: 6380 }, concurrency: 2 });

console.log("Worker ready");
