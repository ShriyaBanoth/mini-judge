const box = document.getElementById("code");
const holder = document.createElement("div");
holder.style.cssText = "height:350px;border:1px solid #ccc";
box.after(holder);
const base = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs";
const loader = document.createElement("script");
loader.src = base + "/loader.js";
loader.onload = () => {
  require.config({ paths: { vs: base } });
  require(["vs/editor/editor.main"], () => {
    const editor = monaco.editor.create(holder, { value: box.value, language: "java", automaticLayout: true });
    editor.onDidChangeModelContent(() => (box.value = editor.getValue()));
    box.style.display = "none";
  });
};
document.body.appendChild(loader);
