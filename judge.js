const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const tests = [
  { input: "2 3", expected: "5" },
  { input: "-4 10", expected: "6" },
  { input: "0 0", expected: "0" },
];

function inDocker(dir, command, input = "") {
  return spawnSync("docker", [
    "run", "--rm", "-i", "--network", "none", "--memory", "256m",
    "--cpus", "1", "--pids-limit", "64",
    "-v", `${dir}:/code`, "-w", "/code",
    "eclipse-temurin:21-jdk", "sh", "-c", command,
  ], { input, encoding: "utf8" });
}

function judge(code) {
  const dir = fs.mkdtempSync(path.join(__dirname, "job-"));
  try {
    fs.writeFileSync(path.join(dir, "Main.java"), code);
    if (inDocker(dir, "timeout 20 javac Main.java").status !== 0) return "Compile Error";

    for (let i = 0; i < tests.length; i++) {
      const run = inDocker(dir, "timeout 5 java Main", tests[i].input);
      const where = ` on test ${i + 1}`;
      if (run.status === 124) return "Time Limit Exceeded" + where;
      if (run.status !== 0) return "Runtime Error" + where;
      if (run.stdout.trim() !== tests[i].expected) return "Wrong Answer" + where;
    }
    return "Accepted";
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = judge;
