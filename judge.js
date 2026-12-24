const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const problems = {
  sum: { title: "Add Two Numbers", statement: "Print the sum of two integers.", tests: [
    { input: "2 3", expected: "5" }, { input: "-4 10", expected: "6" }, { input: "0 0", expected: "0" } ] },
  max: { title: "Largest of Three", statement: "Print the largest of three integers.", tests: [
    { input: "1 9 4", expected: "9" }, { input: "-5 -2 -8", expected: "-2" }, { input: "7 7 7", expected: "7" } ] },
  reverse: { title: "Reverse a Word", statement: "Read one word and print it reversed.", tests: [
    { input: "hello", expected: "olleh" }, { input: "a", expected: "a" }, { input: "Java", expected: "avaJ" } ] },
};

function inDocker(dir, command, input = "") {
  return new Promise((resolve, reject) => {
    const name = "judge-" + require("crypto").randomUUID();
    const mode = command.includes("javac") ? "rw" : "ro";
    const child = spawn("docker", [
      "run", "--rm", "-i", "--name", name,
      "--user", `${process.getuid()}:${process.getgid()}`,
      "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
      "--read-only", "--tmpfs", "/tmp", "--memory-swap", "256m", "--network", "none", "--memory", "256m",
      "--cpus", "1", "--pids-limit", "64",
      "-v", `${dir}:/code:${mode}`, "-w", "/code",
      command.includes("python3") ? "python:3.12-slim" : "eclipse-temurin:21-jdk", "sh", "-c", command,
    ]);

    let stdout = "";
    child.stdout.on("data", (data) => {
      if (stdout.length < 10000) stdout += data;
    });
    let stderr = "";
    child.stderr.on("data", (data) => (stderr = (stderr + data).slice(-10000)));
    child.stdin.on("error", () => {});
    child.stdin.end(input);

    child.on("error", reject);
    const watchdog = setTimeout(() => spawn("docker", ["rm", "-f", name]), 30000);
    child.on("close", (status) => {
      clearTimeout(watchdog);
      resolve({ status, stdout, stderr });
    });
  });
}

async function judge(code, id, report = () => {}, language = "java") {
  const py = language === "python";
  const tests = problems[id].tests;
  const dir = fs.mkdtempSync(path.join(__dirname, "job-"));
  try {
    fs.writeFileSync(path.join(dir, py ? "main.py" : "Main.java"), code);
    await report("Compiling");
    const compile = await inDocker(dir, py ? 'timeout 20 python3 -c "compile(open(\'main.py\').read(), \'main.py\', \'exec\')"' : "timeout 20 javac Main.java");
    if (compile.status !== 0) return "Compile Error";

    const times = [];
    for (let i = 0; i < tests.length; i++) {
      await report(`Running test ${i + 1} of ${tests.length}`);
      const run = await inDocker(dir, 's=$(date +%s%N); timeout 5 ' + (py ? "python3 main.py" : "java -Xmx192m Main") + '; c=$?; echo "TIME $(( ($(date +%s%N) - s) / 1000000 ))" >&2; exit $c', tests[i].input);
      const where = ` on test ${i + 1}`;
      if (run.status === 137 || run.stderr.includes("MemoryError")) return "Memory Limit Exceeded" + where;
      times.push((run.stderr.match(/TIME (\d+)\s*$/)?.[1] ?? "?") + " ms");
      if (run.status === 124) return "Time Limit Exceeded" + where;
      if (run.status !== 0) return "Runtime Error" + where;
      if (run.stdout.trim() !== tests[i].expected) return "Wrong Answer" + where;
    }
    return `Accepted (${times.join(", ")})`;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const big = 100000;
problems.twosum = {
  title: "Two Sum",
  statement: "Input: n, then n integers, then a target. Print the two indices (from 0) whose values add up to the target, smaller first.",
  tests: [
    { input: "4 2 7 11 15 9", expected: "0 1" },
    { input: "3 3 2 4 6", expected: "1 2" },
    { input: [big, ...Array.from({ length: big }, (_, i) => i + 1), 2 * big - 1].join(" "), expected: (big - 2) + " " + (big - 1) },
  ],
};

module.exports = judge;
module.exports.problems = problems;
