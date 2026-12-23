const code = `import java.util.Scanner;
public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    System.out.println(sc.nextInt() + sc.nextInt());
  }
}`;
const N = 20;
const start = Date.now();
const run = async () => {
  const t = Date.now();
  const res = await fetch("http://localhost:3000/submit?problem=sum", { method: "POST", headers: { "Content-Type": "text/plain" }, body: code });
  const { verdict } = await res.json();
  return { verdict, seconds: (Date.now() - t) / 1000 };
};
Promise.all(Array.from({ length: N }, run)).then((r) => {
  const times = r.map((x) => x.seconds).sort((a, b) => a - b);
  console.log("accepted:", r.filter((x) => x.verdict === "Accepted").length + "/" + N);
  console.log("total s:", (Date.now() - start) / 1000);
  console.log("median s:", (times[N / 2 - 1] + times[N / 2]) / 2, "max s:", times[N - 1]);
});
