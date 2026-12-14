import type { CodeLanguage } from '../dsa/types';

export interface PlaygroundTemplate {
  id: string;
  title: string;
  language: CodeLanguage;
  code: string;
  stdin: string;
}

export const PLAIN_STARTERS: Record<CodeLanguage, { code: string; stdin: string }> = {
  python: {
    code: `# Plain Python 3 Playground
print("Hello, DSA Visualizer!")
`,
    stdin: '',
  },
  java: {
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, DSA Visualizer!");
    }
}`,
    stdin: '',
  },
};

export const PLAYGROUND_TEMPLATES: PlaygroundTemplate[] = [
  {
    id: 'py-two-sum',
    title: 'Two Sum (HashMap O(n))',
    language: 'python',
    stdin: '2 7 11 15\n9',
    code: `import sys

nums = list(map(int, sys.stdin.readline().split()))
target = int(sys.stdin.readline().strip())

seen = {}
for i, val in enumerate(nums):
    need = target - val
    if need in seen:
        print(f"Indices: [{seen[need]}, {i}] -> {nums[seen[need]]} + {val} = {target}")
        break
    seen[val] = i`,
  },
  {
    id: 'py-dijkstra',
    title: "Dijkstra's Shortest Path",
    language: 'python',
    stdin: '',
    code: `import heapq

graph = {
    'A': [('B', 4), ('C', 2)],
    'B': [('C', 1), ('D', 5)],
    'C': [('D', 8), ('E', 10)],
    'D': [('E', 2), ('F', 6)],
    'E': [('F', 3)],
    'F': []
}

dist = {node: float('inf') for node in graph}
dist['A'] = 0
pq = [(0, 'A')]

while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    for v, w in graph[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))

for node, d in dist.items():
    print(f"Shortest distance A -> {node}: {d}")`,
  },
  {
    id: 'java-binary-search',
    title: 'Binary Search + Scanner',
    language: 'java',
    stdin: '6\n10 22 35 47 58 72\n47',
    code: `import java.util.*;

public class Main {
    static int binarySearch(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] arr = new int[n];
        for (int i = 0; i < n; i++) arr[i] = sc.nextInt();
        int target = sc.nextInt();
        int idx = binarySearch(arr, target);
        System.out.println("Found " + target + " at index: " + idx);
    }
}`,
  },
  {
    id: 'java-quicksort',
    title: 'QuickSort & Collections',
    language: 'java',
    stdin: '',
    code: `import java.util.*;

public class Main {
    static void quickSort(int[] arr, int low, int high) {
        if (low >= high) return;
        int pivot = arr[high];
        int i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                int tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = tmp;
        int p = i + 1;
        quickSort(arr, low, p - 1);
        quickSort(arr, p + 1, high);
    }

    public static void main(String[] args) {
        int[] nums = {38, 14, 72, 9, 45, 21};
        quickSort(nums, 0, nums.length - 1);
        System.out.println("Sorted: " + Arrays.toString(nums));
    }
}`,
  },
];
