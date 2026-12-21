import { RotateCcw } from "lucide-react";
import JavaRunner from "../components/JavaRunner";
import { useLocal } from "../lib/store";

const TEMPLATES = {
  "Blank snippet": `// Snippet mode: just write statements. Imports and main() are added for you.
int[] a = {5, 2, 8, 1};
Arrays.sort(a);
System.out.println(Arrays.toString(a));
`,
  "LeetCode style": `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(Arrays.toString(new Solution().twoSum(new int[]{2, 7, 11, 15}, 9)));
    }
}
`,
  "Full program": `import java.util.*;

public class Main {
    static int lowerBound(int[] a, int key) {
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] < key) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    public static void main(String[] args) {
        int[] a = {1, 2, 2, 2, 5};
        System.out.println(lowerBound(a, 2));
        System.out.println(lowerBound(a, 3));
    }
}
`,
  "Fast input (simulated)": `String input = "3\\n10 20 30\\n";
BufferedReader br = new BufferedReader(new StringReader(input));   // System.in in a real contest
int n = Integer.parseInt(br.readLine().trim());
StringTokenizer st = new StringTokenizer(br.readLine());
long sum = 0;
for (int i = 0; i < n; i++) sum += Integer.parseInt(st.nextToken());
System.out.println(sum);
`,
};

export default function Playground() {
  const [code, setCode] = useLocal("playground", TEMPLATES["Blank snippet"]);
  return (
    <article className="section playground">
      <p className="crumbs">
        <a href="#/">Parts</a> / Playground
      </p>
      <h1>Playground</h1>
      <p className="lede small">
        Your own scratch file. It’s saved in this browser. Write a full program with <code>main</code>, or just statements and the runner wraps them for
        you (standard imports are already added).
      </p>
      <div className="pg-bar">
        <label>
          Start from{" "}
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) setCode(TEMPLATES[e.target.value]);
            }}
          >
            <option value="">Choose a template…</option>
            {Object.keys(TEMPLATES).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <JavaRunner
        id="playground"
        className="pg"
        code={code}
        onCodeChange={setCode}
        title="Main.java"
        actions={
          <button type="button" className="jr-chip" onClick={() => setCode(TEMPLATES["Blank snippet"])}>
            <RotateCcw size={12} /> Reset
          </button>
        }
      />
      <p className="hint small">
        There is no keyboard input in the browser runner: <code>System.in</code> is empty. Simulate input with a <code>StringReader</code> as in the
        “Fast input” template.
      </p>
    </article>
  );
}
