import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Editor from "@monaco-editor/react";

const starter = `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // write your code here
    }
}`;

const pyStarter = "# read with input(), print the answer\n";

function App() {
  const [language, setLanguage] = useState("java");
  const [problems, setProblems] = useState({});
  const [id, setId] = useState("sum");
  const [code, setCode] = useState(starter);
  const [verdict, setVerdict] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);

  const loadHistory = () => fetch("/submissions").then((r) => r.json()).then(setHistory);

  useEffect(() => {
    fetch("/problems").then((r) => r.json()).then(setProblems);
    loadHistory();
  }, []);

  async function submit() {
    setBusy(true);
    setVerdict("Submitting...");
    const fail = (message) => {
      setVerdict(message);
      setBusy(false);
    };
    try {
      const res = await fetch("/submit?problem=" + id + "&language=" + language, { method: "POST", headers: { "Content-Type": "text/plain" }, body: code });
      const { jobId, error } = await res.json();
      if (!jobId) return fail(error || "Could not submit");
      const source = new EventSource("/status/" + jobId);
      source.onmessage = (e) => {
        const { status, done } = JSON.parse(e.data);
        setVerdict(status);
        if (done) {
          source.close();
          setBusy(false);
          loadHistory();
        }
      };
      source.onerror = () => {
        source.close();
        fail("Connection lost");
      };
    } catch {
      fail("Could not reach the server");
    }
  }

  const color = (v) => (v.startsWith("Accepted") ? "#4ade80" : "#f87171");

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1>Mini Judge</h1>
      <select value={id} disabled={busy} onChange={(e) => { setId(e.target.value); setCode(language === "python" ? pyStarter : starter); setVerdict(""); }}>
        {Object.entries(problems).map(([key, p]) => <option key={key} value={key}>{p.title}</option>)}
      </select>
      <select value={language} disabled={busy} onChange={(e) => { setLanguage(e.target.value); setCode(e.target.value === "python" ? pyStarter : starter); setVerdict(""); }}>
        <option value="java">Java</option>
        <option value="python">Python</option>
      </select>
      <p>{problems[id]?.statement} {language === "java" && "Keep the class name Main."}</p>
      <Editor height="360px" language={language} theme="vs-dark" value={code} onChange={(v) => setCode(v ?? "")} />
      <button onClick={submit} disabled={busy} style={{ marginTop: 12, padding: "8px 24px" }}>Submit</button>
      <h2 style={{ color: busy ? "#facc15" : color(verdict) }}>{verdict}</h2>
      <h3>Recent submissions</h3>
      <ul>
        {history.map((h) => (
          <li key={h._id}>{h.problem}: <span style={{ color: color(h.verdict) }}>{h.verdict}</span> ({new Date(h.createdAt).toLocaleString()})</li>
        ))}
      </ul>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
