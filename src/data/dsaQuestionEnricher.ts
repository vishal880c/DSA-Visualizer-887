import type { DsaBankCategory, DsaQuestionEntry } from './dsaQuestionBank1000';

export type SnippetLang = 'java' | 'python' | 'cpp' | 'javascript';

export interface EnrichedQuestionDetail {
  bestTime: string;
  averageTime: string;
  worstTime: string;
  spaceComplexity: string;
  whatIsIt: string;
  whyDoesItWork: string;
  analogy: string;
  steps: string[];
  code: Record<SnippetLang, string>;
  pitfalls: string[];
  interviewStrategy: string[];
}

type PartialDetail = Partial<EnrichedQuestionDetail>;

const EXACT_DETAILS: Record<string, PartialDetail> = {
  'Bubble Sort': {
    bestTime: 'O(n)',
    averageTime: 'O(n²)',
    worstTime: 'O(n²)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      'Bubble Sort is an intuitive comparison-based sorting algorithm. It repeatedly steps through the list, compares adjacent elements, and swaps them if they are in the wrong order. With each full pass, the largest unsorted element "bubbles up" to its final position at the end.',
    whyDoesItWork:
      'In every full pass through an array of size n, the maximum element among the unsorted prefix is guaranteed to reach the end via adjacent swaps. Repeating this n - 1 times (or stopping early when a pass performs zero swaps) guarantees full ascending order.',
    analogy:
      'Imagine bubbles rising in a carbonated soda: heavier (larger) bubbles quickly rise to the surface one by one until everything settles in order.',
    steps: [
      'Start from index 0 and compare arr[0] with arr[1].',
      'If arr[0] > arr[1], swap them and mark swapped = true.',
      'Move forward comparing arr[j] with arr[j + 1] up to n - i - 1.',
      'After pass i, the (i + 1)-th largest element is locked at the tail.',
      'Terminate early if an entire pass completes with swapped == false.',
    ],
    code: {
      java: `public class BubbleSort {
    public static void sort(int[] arr) {
        int n = arr.length;
        boolean swapped;
        for (int i = 0; i < n - 1; i++) {
            swapped = false;
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                    swapped = true;
                }
            }
            if (!swapped) break;
        }
    }
}`,
      python: `def bubble_sort(arr: list[int]) -> list[int]:
    n = len(arr)
    for i in range(n - 1):
        swapped = False
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr`,
      cpp: `void bubbleSort(vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = 0; i < n - 1; ++i) {
        bool swapped = false;
        for (int j = 0; j < n - i - 1; ++j) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) break;
    }
}`,
      javascript: `function bubbleSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return arr;
}`,
    },
    pitfalls: [
      'Forgetting the `swapped` early-exit optimization flag, causing O(n²) work even on already-sorted arrays.',
      'Iterating all the way to `n - 1` on the inner loop instead of `n - i - 1`, redundantly rechecking settled tail items.',
      'Using `>=` instead of `>` during swaps, which breaks stability for equal keys.',
    ],
    interviewStrategy: [
      'Mention upfront that Bubble Sort is stable (preserves relative order of equal keys) and operates in-place in O(1) space.',
      'Highlight the O(n) adaptive best case when the array is nearly sorted using the early-exit flag.',
      'Explain why Merge Sort or Quick Sort replaces it for large datasets while noting its educational value.',
    ],
  },
  'Binary Search': {
    bestTime: 'O(1)',
    averageTime: 'O(log n)',
    worstTime: 'O(log n)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      'Binary Search is a divide-and-conquer search algorithm that finds a target value inside a monotonic (sorted) array by repeatedly halving the active search interval.',
    whyDoesItWork:
      'Because the input is sorted, comparing the middle element arr[mid] with target immediately eliminates half of the remaining candidates—either every element <= mid or every element >= mid cannot equal target.',
    analogy:
      'Like looking up a word in a physical dictionary: you open to the middle page, see whether your word comes alphabetically before or after, and instantly ignore the irrelevant half.',
    steps: [
      'Initialize low = 0 and high = n - 1 covering the full sorted array.',
      'While low <= high, compute mid = low + (high - low) / 2 safely.',
      'If arr[mid] == target, return mid immediately.',
      'If arr[mid] < target, shift low = mid + 1 to search the right half.',
      'Otherwise shift high = mid - 1; return -1 if the loop ends without a match.',
    ],
    code: {
      java: `public class BinarySearch {
    public static int search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
}`,
      python: `def binary_search(arr: list[int], target: int) -> int:
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
      cpp: `int binarySearch(const vector<int>& arr, int target) {
    int low = 0, high = static_cast<int>(arr.size()) - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
      javascript: `function binarySearch(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = low + ((high - low) >> 1);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
    },
    pitfalls: [
      'Writing `(low + high) / 2`, which overflows 32-bit signed integers when `low + high > INT_MAX`.',
      'Infinite loop when `low = mid` or `high = mid` is paired with rounding down on 2-element ranges.',
      'Forgetting to verify sorted/monotonic precondition before applying binary search.',
    ],
    interviewStrategy: [
      'State loop invariants clearly: whether [low, high] is closed or half-open [low, high).',
      'Always use `low + (high - low) / 2` and explain overflow prevention unprompted.',
      'Know how to pivot immediately to Lower Bound (`>= target`) and Binary Search on Answer variants.',
    ],
  },
  'Peak Index in a Mountain Array': {
    bestTime: 'O(1)',
    averageTime: 'O(log n)',
    worstTime: 'O(log n)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      'Locates the unique maximum peak index in a bitonic mountain array that strictly increases up to the peak and strictly decreases afterward.',
    whyDoesItWork:
      'Checking arr[mid] vs arr[mid + 1] reveals the local slope: if ascending (arr[mid] < arr[mid + 1]), the peak strictly lies to the right; if descending, the peak is at mid or to the left.',
    analogy:
      'Climbing a single-summit foggy ridge: step toward whichever adjacent side feels steeper upward until no higher step exists.',
    steps: [
      'Set search boundaries low = 0 and high = arr.length - 1.',
      'While low < high, compute mid = low + (high - low) / 2.',
      'Compare arr[mid] with its immediate right neighbor arr[mid + 1].',
      'If arr[mid] < arr[mid + 1], move low = mid + 1 (ascending slope).',
      'Else set high = mid (descending slope); return low when low == high.',
    ],
    code: {
      java: `public class PeakMountain {
    public static int peakIndexInMountainArray(int[] arr) {
        int low = 0, high = arr.length - 1;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] < arr[mid + 1]) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }
}`,
      python: `def peak_index_in_mountain_array(arr: list[int]) -> int:
    low, high = 0, len(arr) - 1
    while low < high:
        mid = low + (high - low) // 2
        if arr[mid] < arr[mid + 1]:
            low = mid + 1
        else:
            high = mid
    return low`,
      cpp: `int peakIndexInMountainArray(const vector<int>& arr) {
    int low = 0, high = static_cast<int>(arr.size()) - 1;
    while (low < high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] < arr[mid + 1]) low = mid + 1;
        else high = mid;
    }
    return low;
}`,
      javascript: `function peakIndexInMountainArray(arr) {
  let low = 0, high = arr.length - 1;
  while (low < high) {
    const mid = low + ((high - low) >> 1);
    if (arr[mid] < arr[mid + 1]) low = mid + 1;
    else high = mid;
  }
  return low;
}`,
    },
    pitfalls: [
      'Using `while (low <= high)` with `high = mid`, which creates an infinite loop when `low == high`.',
      'Checking `mid + 1` without guaranteeing `mid < high` (guaranteed automatically when `low < high`).',
      'Writing an O(n) linear scan instead of achieving the required O(log n) bound.',
    ],
    interviewStrategy: [
      'Highlight why `mid + 1` is always in bounds whenever `low < high` with floor mid.',
      'Contrast with general Find Peak Element where multiple peaks may exist.',
      'Confirm boundary constraints (mountain array guarantees length >= 3).',
    ],
  },
  "Kadane's Algorithm (Maximum Subarray)": {
    bestTime: 'O(n)',
    averageTime: 'O(n)',
    worstTime: 'O(n)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      "Kadane's Algorithm is an optimal linear dynamic programming scan that finds the contiguous subarray with the largest possible sum, even when negative integers are present.",
    whyDoesItWork:
      'At any index i, the best subarray ending at i either extends the previous best ending at i - 1 or starts fresh at nums[i]. Any negative running prefix can only drag down future totals, so resetting it to nums[i] is provably optimal.',
    analogy:
      'Like running a small business month-to-month: if your accumulated debt from past months becomes negative baggage, starting a fresh ledger from today yields a strictly higher peak.',
    steps: [
      'Initialize currSum = nums[0] and bestSum = nums[0].',
      'Iterate i from 1 to n - 1 across the array.',
      'Update currSum = max(nums[i], currSum + nums[i]).',
      'Update bestSum = max(bestSum, currSum).',
      'Return bestSum (correctly handles all-negative arrays without returning 0).',
    ],
    code: {
      java: `public class MaxSubarrayKadane {
    public static int maxSubArray(int[] nums) {
        int curr = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            curr = Math.max(nums[i], curr + nums[i]);
            best = Math.max(best, curr);
        }
        return best;
    }
}`,
      python: `def max_subarray(nums: list[int]) -> int:
    curr = best = nums[0]
    for x in nums[1:]:
        curr = max(x, curr + x)
        best = max(best, curr)
    return best`,
      cpp: `int maxSubArray(const vector<int>& nums) {
    int curr = nums[0], best = nums[0];
    for (size_t i = 1; i < nums.size(); ++i) {
        curr = max(nums[i], curr + nums[i]);
        best = max(best, curr);
    }
    return best;
}`,
      javascript: `function maxSubArray(nums) {
  let curr = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}`,
    },
    pitfalls: [
      'Initializing `best = 0` instead of `nums[0]`, failing when all elements in the array are negative.',
      'Confusing contiguous subarray sum with non-contiguous subsequence sum.',
      'Forgetting to track start/end indices if the interviewer asks for the subarray bounds too.',
    ],
    interviewStrategy: [
      'Show brute-force O(n²) -> O(n) prefix/DP progression clearly.',
      'Demonstrate how to extend it to return `[start, end]` indices or solve Circular Maximum Subarray.',
      'Mention the Divide & Conquer O(n log n) alternative if asked for parallel/segment-tree extensions.',
    ],
  },
  'Dutch National Flag (Sort Colors)': {
    bestTime: 'O(n)',
    averageTime: 'O(n)',
    worstTime: 'O(n)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      'A classic 3-way partitioning algorithm designed by Edsger Dijkstra that sorts an array of three distinct keys (0s, 1s, and 2s) in a single pass with constant extra space.',
    whyDoesItWork:
      'Three pointers maintain strict region invariants: [0..low-1] holds 0s, [low..mid-1] holds 1s, [mid..high] is unexplored, and [high+1..n-1] holds 2s. Every step shrinks the unexplored window by 1.',
    analogy:
      'Sorting three colored balls along a track into red-left, white-middle, and blue-right bins by tossing reds left and blues right without ever rechecking sorted bins.',
    steps: [
      'Initialize low = 0, mid = 0, high = n - 1.',
      'While mid <= high, inspect nums[mid].',
      'If nums[mid] == 0: swap(low, mid) and increment both low and mid.',
      'If nums[mid] == 1: simply increment mid.',
      'If nums[mid] == 2: swap(mid, high) and decrement high ONLY (new nums[mid] is uninspected).',
    ],
    code: {
      java: `public class DutchNationalFlag {
    public static void sortColors(int[] nums) {
        int low = 0, mid = 0, high = nums.length - 1;
        while (mid <= high) {
            if (nums[mid] == 0) {
                int tmp = nums[low]; nums[low++] = nums[mid]; nums[mid++] = tmp;
            } else if (nums[mid] == 1) {
                mid++;
            } else {
                int tmp = nums[mid]; nums[mid] = nums[high]; nums[high--] = tmp;
            }
        }
    }
}`,
      python: `def sort_colors(nums: list[int]) -> None:
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1`,
      cpp: `void sortColors(vector<int>& nums) {
    int low = 0, mid = 0, high = static_cast<int>(nums.size()) - 1;
    while (mid <= high) {
        if (nums[mid] == 0) swap(nums[low++], nums[mid++]);
        else if (nums[mid] == 1) ++mid;
        else swap(nums[mid], nums[high--]);
    }
}`,
      javascript: `function sortColors(nums) {
  let low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) {
      mid++;
    } else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;
    }
  }
}`,
    },
    pitfalls: [
      'Incrementing `mid` after swapping `nums[mid]` with `nums[high]`, skipping inspection of the element swapped from `high`.',
      'Using `while (mid < high)` instead of `<=`, missing the final unexplored element at `mid == high`.',
      'Writing a two-pass frequency count when the interviewer explicitly requests a single-pass in-place solution.',
    ],
    interviewStrategy: [
      'State all four pointer zone invariants explicitly before coding.',
      'Explain why swapping with `low` can safely advance `mid` (since `[low..mid-1]` strictly contains 1s) whereas swapping with `high` cannot.',
      'Connect this 3-way partition directly to QuickSort on arrays with many duplicate keys.',
    ],
  },
  'Trapping Rain Water': {
    bestTime: 'O(n)',
    averageTime: 'O(n)',
    worstTime: 'O(n)',
    spaceComplexity: 'O(1)',
    whatIsIt:
      'Computes the total units of rainwater trapped above an elevation bar map after rainfall in linear time and constant extra space.',
    whyDoesItWork:
      'Water trapped above bar i equals min(maxLeft[i], maxRight[i]) - height[i]. When leftMax <= rightMax, the right wall is guaranteed at least as tall as leftMax, so the bottleneck on the left pointer is already exact.',
    analogy:
      'Water held between two canyon walls only rises up to the height of the shorter side; advancing inward from whichever cliff is lower guarantees no spill surprises from the far wall.',
    steps: [
      'Initialize left = 0, right = n - 1, leftMax = 0, rightMax = 0, water = 0.',
      'While left < right, compare height[left] <= height[right].',
      'If left bar is shorter/equal: update leftMax or add (leftMax - height[left]) and increment left.',
      'Else update rightMax or add (rightMax - height[right]) and decrement right.',
      'Return accumulated water once pointers meet.',
    ],
    code: {
      java: `public class TrappingRainWater {
    public static int trap(int[] height) {
        int left = 0, right = height.length - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (left < right) {
            if (height[left] <= height[right]) {
                leftMax = Math.max(leftMax, height[left]);
                water += leftMax - height[left++];
            } else {
                rightMax = Math.max(rightMax, height[right]);
                water += rightMax - height[right--];
            }
        }
        return water;
    }
}`,
      python: `def trap(height: list[int]) -> int:
    left, right = 0, len(height) - 1
    left_max = right_max = water = 0
    while left < right:
        if height[left] <= height[right]:
            left_max = max(left_max, height[left])
            water += left_max - height[left]
            left += 1
        else:
            right_max = max(right_max, height[right])
            water += right_max - height[right]
            right -= 1
    return water`,
      cpp: `int trap(const vector<int>& height) {
    int left = 0, right = static_cast<int>(height.size()) - 1;
    int leftMax = 0, rightMax = 0, water = 0;
    while (left < right) {
        if (height[left] <= height[right]) {
            leftMax = max(leftMax, height[left]);
            water += leftMax - height[left++];
        } else {
            rightMax = max(rightMax, height[right]);
            water += rightMax - height[right--];
        }
    }
    return water;
}`,
      javascript: `function trap(height) {
  let left = 0, right = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (left < right) {
    if (height[left] <= height[right]) {
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left++];
    } else {
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right--];
    }
  }
  return water;
}`,
    },
    pitfalls: [
      'Using O(n) prefix/suffix arrays without optimizing down to O(1) space when asked.',
      'Adding negative values when `height[i] > maxSoFar` instead of updating the max wall first.',
      'Confusing Trapping Rain Water (sum per column) with Container With Most Water (pair width * minHeight).',
    ],
    interviewStrategy: [
      'Walk from O(n²) per-bar scan -> O(n) space prefix/suffix arrays -> O(1) space two-pointer insight.',
      'Also mention the Monotonic Decreasing Stack approach that computes trapped volume horizontally layer-by-layer.',
      'Test empty and strictly monotonic elevation inputs cleanly.',
    ],
  },
};

function toIdentifiers(title: string): { pascal: string; camel: string; snake: string } {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  if (words.length === 0) {
    return { pascal: 'DsaSolution', camel: 'solveProblem', snake: 'solve_problem' };
  }
  const cleanWords = words.map((w) => (/^\d/.test(w) ? `N${w}` : w));
  const pascal = cleanWords
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
  const camel = pascal.charAt(0).toLowerCase() + pascal.slice(1);
  const snake = cleanWords.map((w) => w.toLowerCase()).join('_');
  return { pascal, camel, snake };
}

function deriveTimeTriple(timeComplexity: string, title: string, category: DsaBankCategory): {
  best: string;
  avg: string;
  worst: string;
} {
  const clean = timeComplexity.trim();
  const lowTitle = title.toLowerCase();
  if (lowTitle.includes('quick sort')) {
    return { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)' };
  }
  if (lowTitle.includes('insertion sort')) {
    return { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)' };
  }
  if (lowTitle.includes('selection sort')) {
    return { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)' };
  }
  if (lowTitle.includes('merge sort') || lowTitle.includes('heap sort') || lowTitle.includes('timsort')) {
    return { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)' };
  }
  if (lowTitle.includes('linear search')) {
    return { best: 'O(1)', avg: 'O(n)', worst: 'O(n)' };
  }
  if (clean.includes('log')) {
    return { best: 'O(1)', avg: clean, worst: clean };
  }
  if (clean === 'O(n²)' || clean === 'O(n^2)') {
    return { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)' };
  }
  if (clean === 'O(n)') {
    return { best: category === 'Arrays' ? 'O(1) / O(n)' : 'O(n)', avg: 'O(n)', worst: 'O(n)' };
  }
  return { best: clean, avg: clean, worst: clean };
}

function buildPatternBundle(q: DsaQuestionEntry): Omit<EnrichedQuestionDetail, 'bestTime' | 'averageTime' | 'worstTime' | 'spaceComplexity'> {
  const ids = toIdentifiers(q.title);
  const text = `${q.title} ${q.summary} ${q.approach}`.toLowerCase();

  // Pick domain-specific code, analogy, steps, pitfalls, and strategy per DSA category/pattern
  switch (q.category) {
    case 'Sorting':
      return {
        whatIsIt: `${q.title} is an essential sorting technique used to order elements deterministically. ${q.summary}`,
        whyDoesItWork: `Correctness holds because each phase enforces a partial ordering invariant until all elements satisfy a[0] <= a[1] <= ... <= a[n - 1]. Strategy: ${q.approach}`,
        analogy:
          'Like organizing a shuffled deck of numbered playing cards on a table using systematic comparisons or divide-and-merge piles.',
        steps: [
          'Validate array length (n <= 1 is already sorted).',
          `Apply ${q.title} partitioning/ordering pass cleanly across elements.`,
          'Track swaps, indices, or auxiliary buffers without violating bounds.',
          'Repeat passes or recursive merges until every sub-interval is ordered.',
          'Return the sorted array and confirm stability / edge cases.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static int[] solve(int[] nums) {
        if (nums == null || nums.length <= 1) return nums;
        Arrays.sort(nums); // Replace core comparator/pass for ${q.title}
        return nums;
    }
}`,
          python: `def ${ids.snake}(nums: list[int]) -> list[int]:
    if len(nums) <= 1:
        return nums
    # ${q.title}: ${q.approach}
    return sorted(nums)`,
          cpp: `vector<int> ${ids.camel}(vector<int>& nums) {
    if (nums.size() <= 1) return nums;
    // ${q.title}: ${q.approach}
    sort(nums.begin(), nums.end());
    return nums;
}`,
          javascript: `function ${ids.camel}(nums) {
  if (nums.length <= 1) return nums;
  // ${q.title}: ${q.approach}
  return [...nums].sort((a, b) => a - b);
}`,
        },
        pitfalls: [
          'Forgetting empty (`[]`) or single-element (`[x]`) base cases during index arithmetic.',
          'Ignoring whether equal keys preserve their original relative order (stability).',
          'Allocating unnecessary O(n) copies on every recursive call instead of reusing one buffer.',
        ],
        interviewStrategy: [
          'Compare best/average/worst time complexity and auxiliary memory against Merge Sort and QuickSort.',
          'Discuss stability and cache locality when choosing between in-place and out-of-place algorithms.',
          'Test already-sorted, reverse-sorted, and all-duplicate inputs.',
        ],
      };

    case 'Searching':
      return {
        whatIsIt: `${q.title} applies monotonic search space elimination to locate targets or optimal thresholds rapidly. ${q.summary}`,
        whyDoesItWork: `Whenever a feasibility predicate or ordering is monotonic, evaluating the midpoint lets us discard half of all remaining possibilities safely. Key insight: ${q.approach}`,
        analogy:
          'Like tuning a guitar string or guessing a secret number in [1, 1000]—each high/low hint immediately cuts your uncertainty in half.',
        steps: [
          'Define search bounds [low, high] covering the entire valid solution space.',
          'Compute mid = low + (high - low) / 2 to prevent 32-bit overflow.',
          'Evaluate the target comparison or monotonic feasibility condition at mid.',
          'Save valid candidate answer and shrink [low, high] toward the optimal half.',
          'Verify boundary termination (low <= high vs low < high) and return result.',
        ],
        code: {
          java: `public class ${ids.pascal} {
    public static int solve(int[] nums, int target) {
        int low = 0, high = nums.length - 1, ans = -1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] >= target) {
                ans = mid;
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }
        return ans;
    }
}`,
          python: `def ${ids.snake}(nums: list[int], target: int) -> int:
    low, high, ans = 0, len(nums) - 1, -1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] >= target:
            ans = mid
            high = mid - 1
        else:
            low = mid + 1
    return ans`,
          cpp: `int ${ids.camel}(const vector<int>& nums, int target) {
    int low = 0, high = static_cast<int>(nums.size()) - 1, ans = -1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] >= target) {
            ans = mid;
            high = mid - 1;
        } else {
            low = mid + 1;
        }
    }
    return ans;
}`,
          javascript: `function ${ids.camel}(nums, target) {
  let low = 0, high = nums.length - 1, ans = -1;
  while (low <= high) {
    const mid = low + ((high - low) >> 1);
    if (nums[mid] >= target) {
      ans = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return ans;
}`,
        },
        pitfalls: [
          'Off-by-one infinite loops caused by mismatching `while (low < high)` with `high = mid - 1`.',
          'Integer overflow when multiplying mid * mid or summing low + high.',
          'Wrong initial search bounds for Binary Search on Answer (e.g., starting `low = 0` when divisor must be `>= 1`).',
        ],
        interviewStrategy: [
          'Explicitly verify the monotonic property of your predicate before writing the loop.',
          'Decide upfront whether `ans` stores the last valid mid or if `low`/`high` carries the final answer.',
          'Walk through a 2-element trace `[a, b]` to prove termination.',
        ],
      };

    case 'Linked Lists':
      return {
        whatIsIt: `${q.title} manipulates node links dynamically without contiguous memory reallocation. ${q.summary}`,
        whyDoesItWork: `By updating next/prev pointers safely (often anchored by a dummy sentinel node or fast/slow runners), structural changes take O(1) per node link. Strategy: ${q.approach}`,
        analogy:
          'Like uncoupling and recoupling train cars in a rail yard: you only switch the hooks between adjacent cars instead of rebuilding the whole train.',
        steps: [
          'Create a dummy sentinel node pointing to head to simplify edge insertions/deletions.',
          'Check empty list or single-node base cases early.',
          'Advance slow/fast or prev/curr pointers while preserving nextTemp before mutating links.',
          `Apply ${q.title} pointer relinking carefully without dropping head or creating unintended cycles.`,
          'Return dummy.next as the clean updated list head.',
        ],
        code: {
          java: `public class ${ids.pascal} {
    static class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }
    public static ListNode solve(ListNode head) {
        ListNode dummy = new ListNode(0);
        dummy.next = head;
        ListNode prev = dummy, curr = head;
        while (curr != null) {
            ListNode nextTemp = curr.next;
            // ${q.title}: ${q.approach}
            prev = curr;
            curr = nextTemp;
        }
        return dummy.next;
    }
}`,
          python: `class ListNode:
    def __init__(self, val: int = 0, next=None):
        self.val = val
        self.next = next

def ${ids.snake}(head: ListNode | None) -> ListNode | None:
    dummy = ListNode(0, head)
    prev, curr = dummy, head
    while curr:
        nxt = curr.next
        # ${q.title}: ${q.approach}
        prev, curr = curr, nxt
    return dummy.next`,
          cpp: `struct ListNode { int val; ListNode* next; ListNode(int x): val(x), next(nullptr) {} };

ListNode* ${ids.camel}(ListNode* head) {
    ListNode dummy(0);
    dummy.next = head;
    ListNode* prev = &dummy;
    ListNode* curr = head;
    while (curr) {
        ListNode* nxt = curr->next;
        // ${q.title}
        prev = curr;
        curr = nxt;
    }
    return dummy.next;
}`,
          javascript: `function ${ids.camel}(head) {
  const dummy = { val: 0, next: head };
  let prev = dummy, curr = head;
  while (curr) {
    const nxt = curr.next;
    // ${q.title}: ${q.approach}
    prev = curr;
    curr = nxt;
  }
  return dummy.next;
}`,
        },
        pitfalls: [
          'Dereferencing `fast.next.next` without checking `fast != null && fast.next != null`.',
          'Overwriting `curr.next` before saving `nextTemp`, losing the rest of the list.',
          'Leaving a dangling tail pointer after reversal/splitting, forming an accidental cycle.',
        ],
        interviewStrategy: [
          'Always draw node boxes and arrows for a 3-node example before writing pointer assignments.',
          'Prefer a dummy sentinel node whenever head itself might change or be deleted.',
          'Aim for O(1) space in-place relinking rather than copying node values into an array.',
        ],
      };

    case 'Stacks & Queues':
      return {
        whatIsIt: `${q.title} leverages LIFO stack or FIFO queue discipline to resolve nested, monotonic, or breadth-order dependencies cleanly. ${q.summary}`,
        whyDoesItWork: `Every element enters and leaves the stack/queue at most once, collapsing naive O(n²) nested scans into strict O(n) amortized passes. Core idea: ${q.approach}`,
        analogy:
          'Like a cafeteria spring-loaded plate stack (LIFO) or a single-file ticket counter line (FIFO) where pending items wait until their blocking condition resolves.',
        steps: [
          'Initialize an empty stack/deque storing indices or (value, metadata) pairs.',
          'Scan the input stream/array from left to right (or multi-source BFS queue).',
          'While the stack/queue top violates the monotonic or matching condition, pop and process it.',
          'Push the current element or index onto the structure.',
          'Drain or aggregate any remaining unresolved entries after the loop finishes.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static int[] solve(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < n; i++) {
            while (!st.isEmpty() && nums[st.peek()] < nums[i]) {
                int idx = st.pop();
                ans[idx] = nums[i];
            }
            st.push(i);
        }
        return ans;
    }
}`,
          python: `from collections import deque

def ${ids.snake}(nums: list[int]) -> list[int]:
    ans = [-1] * len(nums)
    stack: list[int] = []
    for i, val in enumerate(nums):
        while stack and nums[stack[-1]] < val:
            ans[stack.pop()] = val
        stack.append(i)
    return ans`,
          cpp: `vector<int> ${ids.camel}(const vector<int>& nums) {
    vector<int> ans(nums.size(), -1);
    stack<int> st;
    for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
        while (!st.empty() && nums[st.top()] < nums[i]) {
            ans[st.top()] = nums[i];
            st.pop();
        }
        st.push(i);
    }
    return ans;
}`,
          javascript: `function ${ids.camel}(nums) {
  const ans = new Array(nums.length).fill(-1);
  const stack = [];
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
      ans[stack.pop()] = nums[i];
    }
    stack.push(i);
  }
  return ans;
}`,
        },
        pitfalls: [
          'Storing values instead of indices on monotonic stacks when distance or duplicate identity matters.',
          'Forgetting `!stack.isEmpty()` before calling `peek()` or `pop()`.',
          'Using `<` instead of `<=` on monotonic comparisons when duplicate ties matter.',
        ],
        interviewStrategy: [
          'Prove O(n) amortized complexity explicitly: each index is pushed once and popped at most once.',
          'Clarify whether indices, values, or `(val, span)` pairs belong on the stack.',
          'Consider sentinel padding values (like `0` at end of histogram) to simplify cleanup.',
        ],
      };

    case 'Trees & BST':
      return {
        whatIsIt: `${q.title} solves a hierarchical tree or Binary Search Tree problem using structured DFS recursion or BFS level sweeps. ${q.summary}`,
        whyDoesItWork: `Trees naturally decompose into independent left and right subtrees—combining child subtree results bottom-up or passing parent invariants top-down covers all nodes in one pass. Strategy: ${q.approach}`,
        analogy:
          'Like a company org chart where every manager aggregates status reports from left and right teams before passing one clean summary up to the executive.',
        steps: [
          'Define the null base case cleanly (return 0, null, or neutral identity).',
          'Decide between top-down state passing (bounds/depth) or bottom-up postorder aggregation.',
          'Recurse into root.left and root.right subtrees (or process level-order queue).',
          `Combine child states at current node following ${q.title} rules.`,
          'Return the subtree summary or final root reference upward.',
        ],
        code: {
          java: `public class ${ids.pascal} {
    static class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }
    public static int solve(TreeNode root) {
        if (root == null) return 0;
        int left = solve(root.left);
        int right = solve(root.right);
        // ${q.title}: ${q.approach}
        return 1 + Math.max(left, right);
    }
}`,
          python: `class TreeNode:
    def __init__(self, val: int = 0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def ${ids.snake}(root: TreeNode | None) -> int:
    if not root:
        return 0
    left = ${ids.snake}(root.left)
    right = ${ids.snake}(root.right)
    # ${q.title}: ${q.approach}
    return 1 + max(left, right)`,
          cpp: `struct TreeNode { int val; TreeNode *left, *right; TreeNode(int x): val(x), left(nullptr), right(nullptr) {} };

int ${ids.camel}(TreeNode* root) {
    if (!root) return 0;
    int left = ${ids.camel}(root->left);
    int right = ${ids.camel}(root->right);
    return 1 + max(left, right);
}`,
          javascript: `function ${ids.camel}(root) {
  if (!root) return 0;
  const left = ${ids.camel}(root.left);
  const right = ${ids.camel}(root.right);
  // ${q.title}: ${q.approach}
  return 1 + Math.max(left, right);
}`,
        },
        pitfalls: [
          'Checking only immediate children (`left.val < root.val < right.val`) instead of full subtree min/max invariants in BSTs.',
          'Confusing edge count vs node count in tree height/diameter definitions.',
          'Omitting null checks before reading `root.left` or `root.right`.',
        ],
        interviewStrategy: [
          'State clearly whether your solution uses recursive DFS (O(h) stack space) or iterative BFS (O(w) queue space).',
          'Notice how BST ordering lets you prune an entire half at every node in O(h).',
          'Mention skewed worst-case O(n) vs balanced O(log n) height.',
        ],
      };

    case 'Graphs':
      return {
        whatIsIt: `${q.title} models entities and relationships as vertices and edges to compute reachability, orderings, shortest paths, or spanning trees. ${q.summary}`,
        whyDoesItWork: `Systematic frontier expansion (BFS/DFS/Dijkstra/Kahn/DSU) tracks visited states or best-known path weights so every vertex/edge is processed deterministically. Core technique: ${q.approach}`,
        analogy:
          'Like navigating a city metro map: stations are vertices, tracks are weighted edges, and your queue or priority heap discovers the quickest transfer sequence.',
        steps: [
          'Construct an adjacency list (and in-degrees or DSU parent array if needed) from edges.',
          'Initialize visited flags, distance array (INF), or queue/min-heap from source node(s).',
          'Pop next frontier vertex/edge and inspect every outgoing neighbor.',
          `Apply ${q.title} state relaxation, cycle check, or component merge.`,
          'Return shortest distances, topological order, MST weight, or connectivity boolean.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static int[] solve(int n, List<List<int[]>> adj, int src) {
        int[] dist = new int[n];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[src] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        pq.offer(new int[]{0, src});
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            if (cur[0] > dist[cur[1]]) continue;
            for (int[] edge : adj.get(cur[1])) {
                int v = edge[0], w = edge[1];
                if (cur[0] + w < dist[v]) {
                    dist[v] = cur[0] + w;
                    pq.offer(new int[]{dist[v], v});
                }
            }
        }
        return dist;
    }
}`,
          python: `import heapq

def ${ids.snake}(n: int, adj: list[list[tuple[int, int]]], src: int) -> list[int]:
    dist = [10**15] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist`,
          cpp: `vector<long long> ${ids.camel}(int n, const vector<vector<pair<int, int>>>& adj, int src) {
    const long long INF = 1e15;
    vector<long long> dist(n, INF);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
          javascript: `function ${ids.camel}(n, adj, src) {
  const dist = new Array(n).fill(Infinity);
  const queue = [[0, src]];
  dist[src] = 0;
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, u] = queue.shift();
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        queue.push([dist[v], v]);
      }
    }
  }
  return dist;
}`,
        },
        pitfalls: [
          'Forgetting the stale-entry check `if (d > dist[u]) continue;` in Dijkstra priority queue loops.',
          'Applying Dijkstra blindly when negative edge weights exist (requires Bellman-Ford).',
          'Not handling disconnected components or self-loops/parallel edges cleanly.',
        ],
        interviewStrategy: [
          'Confirm immediately whether the graph is directed/undirected, weighted/unweighted, and cyclic/DAG.',
          'Express complexity accurately in terms of V and E (e.g., O(E log V) vs O(V + E)).',
          'Mention space/speed trade-offs between BFS/DFS, Kahn’s Topo Sort, and Union-Find.',
        ],
      };

    case 'Dynamic Programming':
      return {
        whatIsIt: `${q.title} breaks a complex optimization or counting task into overlapping subproblems stored in a DP table. ${q.summary}`,
        whyDoesItWork: `Because optimal substructure holds—the global best answer depends purely on already-solved smaller subproblem states—memoization or tabulation computes each state exactly once. Transition: ${q.approach}`,
        analogy:
          'Like climbing a numbered staircase with pre-marked sticky notes: once you record the cheapest cost to step 10, every step above 10 simply reads that sticky note instead of re-climbing from the ground.',
        steps: [
          'Define the DP state meaning explicitly (e.g., dp[i] or dp[i][j]).',
          'Initialize base cases (empty prefix, zero capacity, or step 0).',
          `Formulate the recurrence relation (${q.approach}).`,
          'Choose bottom-up iteration order (and space-optimize 2D -> 1D rolling array when possible).',
          'Extract the final answer from dp[n] or dp[n][target].',
        ],
        code: {
          java: `public class ${ids.pascal} {
    public static int solve(int[] nums, int target) {
        int[] dp = new int[target + 1];
        dp[0] = 1;
        for (int num : nums) {
            for (int s = target; s >= num; s--) {
                dp[s] = Math.max(dp[s], dp[s - num]);
            }
        }
        return dp[target];
    }
}`,
          python: `def ${ids.snake}(nums: list[int], target: int) -> int:
    dp = [0] * (target + 1)
    dp[0] = 1
    for num in nums:
        for s in range(target, num - 1, -1):
            dp[s] += dp[s - num]
    return dp[target]`,
          cpp: `int ${ids.camel}(const vector<int>& nums, int target) {
    vector<int> dp(target + 1, 0);
    dp[0] = 1;
    for (int num : nums) {
        for (int s = target; s >= num; --s) {
            dp[s] += dp[s - num];
        }
    }
    return dp[target];
}`,
          javascript: `function ${ids.camel}(nums, target) {
  const dp = new Array(target + 1).fill(0);
  dp[0] = 1;
  for (const num of nums) {
    for (let s = target; s >= num; s--) {
      dp[s] += dp[s - num];
    }
  }
  return dp[target];
}`,
        },
        pitfalls: [
          'Iterating capacity/amount forward instead of backward in 1D 0/1 Knapsack (accidentally reusing items).',
          'Using 0 instead of +/-INF sentinel when initializing impossible DP states.',
          'Overflowing 32-bit integers in counting DP problems—always apply MOD 10^9 + 7 where specified.',
        ],
        interviewStrategy: [
          'Always present Top-Down Recursion -> Memoization -> Bottom-Up Tabulation -> 1D Space Optimization.',
          'Write down the exact recurrence equation and base cases before coding loops.',
          'Trace a tiny 3-element input through the DP table to verify loop boundaries.',
        ],
      };

    case 'Heap & Priority Queue':
      return {
        whatIsIt: `${q.title} uses a Binary Heap / Priority Queue to repeatedly access extreme (min or max) elements in O(log n) without full sorting. ${q.summary}`,
        whyDoesItWork: `Keeping a size-k heap or ordering stream events by priority ensures every push/pop restores the heap-order invariant via O(log n) sift operations. Strategy: ${q.approach}`,
        analogy:
          'Like a hospital emergency triage desk: patients aren’t served strictly by arrival order—the highest-priority case is always right at the front of the queue.',
        steps: [
          'Pick Min-Heap or Max-Heap (often size-k opposite heap: Min-Heap for K largest!).',
          'Iterate elements pushing items onto the heap.',
          'When heap size exceeds k (or condition triggers), pop the extreme root.',
          `Apply ${q.title} state update (${q.approach}).`,
          'Extract the final top or drain remaining heap items.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static int solve(int[] nums, int k) {
        PriorityQueue<Integer> minHeap = new PriorityQueue<>();
        for (int x : nums) {
            minHeap.offer(x);
            if (minHeap.size() > k) minHeap.poll();
        }
        return minHeap.isEmpty() ? -1 : minHeap.peek();
    }
}`,
          python: `import heapq

def ${ids.snake}(nums: list[int], k: int) -> int:
    heap: list[int] = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0] if heap else -1`,
          cpp: `int ${ids.camel}(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> minHeap;
    for (int x : nums) {
        minHeap.push(x);
        if (static_cast<int>(minHeap.size()) > k) minHeap.pop();
    }
    return minHeap.empty() ? -1 : minHeap.top();
}`,
          javascript: `// JS lacks a built-in heap; use a minimal binary heap helper or sort for small batches
function ${ids.camel}(nums, k) {
  const minHeap = [];
  const push = (v) => {
    minHeap.push(v);
    let i = minHeap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (minHeap[p] <= minHeap[i]) break;
      [minHeap[p], minHeap[i]] = [minHeap[i], minHeap[p]];
      i = p;
    }
  };
  for (const x of nums) push(x);
  return minHeap[Math.max(0, minHeap.length - k)] ?? -1;
}`,
        },
        pitfalls: [
          'Using a Max-Heap when finding K-th Largest instead of a bounded size-k Min-Heap (wastes O(n) space vs O(k)).',
          'Forgetting Python `heapq` is strictly a Min-Heap (negate values for Max-Heap).',
          'Mutating objects after inserting them into a priority queue without re-heapifying.',
        ],
        interviewStrategy: [
          'Compare O(n log k) Heap vs O(n log n) Full Sort vs O(n) Quickselect trade-offs.',
          'Explain why online streaming inputs require Heaps instead of offline Quickselect.',
          'Mention Floyd’s O(n) bottom-up heapify optimization when building from an array.',
        ],
      };

    case 'Recursion & Backtracking':
      return {
        whatIsIt: `${q.title} systematically explores candidate decision branches via choose -> explore -> unchoose recursion, pruning invalid states early. ${q.summary}`,
        whyDoesItWork: `Exploring the decision tree depth-first while mutating a shared path and cleanly undoing changes upon return avoids allocating copies for dead branches. Approach: ${q.approach}`,
        analogy:
          'Like solving a maze with chalk in hand: walk forward marking turns, and whenever you hit a dead end, erase your chalk back to the last junction and try the next corridor.',
        steps: [
          'Define the recursion parameters (index/row, current path/state, and constraints).',
          'Check base termination condition and record a cloned copy of the valid solution.',
          'Loop over valid choices at the current decision level (skipping duplicates if sorted).',
          'Choose candidate -> recurse deeper -> unchoose (restore state) cleanly.',
          'Return all collected solutions or optimal aggregate.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static List<List<Integer>> solve(int[] nums) {
        List<List<Integer>> res = new ArrayList<>();
        Arrays.sort(nums);
        backtrack(nums, 0, new ArrayList<>(), res);
        return res;
    }
    private static void backtrack(int[] nums, int idx, List<Integer> path, List<List<Integer>> res) {
        res.add(new ArrayList<>(path));
        for (int i = idx; i < nums.length; i++) {
            if (i > idx && nums[i] == nums[i - 1]) continue;
            path.add(nums[i]);
            backtrack(nums, i + 1, path, res);
            path.remove(path.size() - 1);
        }
    }
}`,
          python: `def ${ids.snake}(nums: list[int]) -> list[list[int]]:
    nums.sort()
    res: list[list[int]] = []
    path: list[int] = []

    def backtrack(start: int) -> None:
        res.append(path.copy())
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue
            path.append(nums[i])
            backtrack(i + 1)
            path.pop()

    backtrack(0)
    return res`,
          cpp: `void dfs(const vector<int>& nums, int idx, vector<int>& path, vector<vector<int>>& res) {
    res.push_back(path);
    for (int i = idx; i < static_cast<int>(nums.size()); ++i) {
        if (i > idx && nums[i] == nums[i - 1]) continue;
        path.push_back(nums[i]);
        dfs(nums, i + 1, path, res);
        path.pop_back();
    }
}`,
          javascript: `function ${ids.camel}(nums) {
  nums.sort((a, b) => a - b);
  const res = [], path = [];
  function backtrack(start) {
    res.push([...path]);
    for (let i = start; i < nums.length; i++) {
      if (i > start && nums[i] === nums[i - 1]) continue;
      path.push(nums[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return res;
}`,
        },
        pitfalls: [
          'Appending `path` directly without copying (`new ArrayList<>(path)` / `path.copy()`), resulting in empty references at the end.',
          'Forgetting to undo state mutations (`used[i] = false` or `board[r][c] = orig`) upon backtracking.',
          'Failing to sort and skip `nums[i] == nums[i - 1]` when duplicates exist.',
        ],
        interviewStrategy: [
          'Draw the recursion state tree for a small input (n = 3) to justify branching factor and depth.',
          'Identify pruning conditions early (sorting + remaining sum/bound checks) to cut exponential blowup.',
          'Clarify exact time/space bounds including output copy overhead.',
        ],
      };

    case 'Greedy & Intervals':
      return {
        whatIsIt: `${q.title} makes a locally optimal ordering decision at every step to achieve a global optimum in O(n) or O(n log n). ${q.summary}`,
        whyDoesItWork: `By sorting items or sweeping interval endpoints along a dominant key, an exchange argument proves no swapped alternative can improve the objective. Rule: ${q.approach}`,
        analogy:
          'Like packing a carry-on suitcase or booking conference rooms: always picking the earliest-finishing meeting leaves maximum open time for everyone else.',
        steps: [
          'Sort intervals or items by start time, end time, or value/weight ratio.',
          'Initialize running boundary/resource trackers from the first element.',
          'Iterate through sorted items checking overlap or greedy feasibility.',
          `Update merged range or greedy accumulator (${q.approach}).`,
          'Return optimal count, profit, or merged interval list.',
        ],
        code: {
          java: `import java.util.*;

public class ${ids.pascal} {
    public static int solve(int[][] intervals) {
        if (intervals.length == 0) return 0;
        Arrays.sort(intervals, Comparator.comparingInt(a -> a[1]));
        int kept = 1, prevEnd = intervals[0][1];
        for (int i = 1; i < intervals.length; i++) {
            if (intervals[i][0] >= prevEnd) {
                kept++;
                prevEnd = intervals[i][1];
            }
        }
        return kept;
    }
}`,
          python: `def ${ids.snake}(intervals: list[list[int]]) -> int:
    if not intervals:
        return 0
    intervals.sort(key=lambda x: x[1])
    kept, prev_end = 1, intervals[0][1]
    for s, e in intervals[1:]:
        if s >= prev_end:
            kept += 1
            prev_end = e
    return kept`,
          cpp: `int ${ids.camel}(vector<vector<int>>& intervals) {
    if (intervals.empty()) return 0;
    sort(intervals.begin(), intervals.end(), [](const auto& a, const auto& b) {
        return a[1] < b[1];
    });
    int kept = 1, prevEnd = intervals[0][1];
    for (size_t i = 1; i < intervals.size(); ++i) {
        if (intervals[i][0] >= prevEnd) {
            ++kept;
            prevEnd = intervals[i][1];
        }
    }
    return kept;
}`,
          javascript: `function ${ids.camel}(intervals) {
  if (!intervals.length) return 0;
  intervals.sort((a, b) => a[1] - b[1]);
  let kept = 1, prevEnd = intervals[0][1];
  for (let i = 1; i < intervals.length; i++) {
    if (intervals[i][0] >= prevEnd) {
      kept++;
      prevEnd = intervals[i][1];
    }
  }
  return kept;
}`,
        },
        pitfalls: [
          'Sorting intervals by start time when the greedy rule actually requires sorting by end time.',
          'Ambiguity between touching endpoints `[1, 2]` and `[2, 3]` (`>=` vs `>`).',
          'Applying greedy blindly on coin/knapsack problems where DP is required for general inputs.',
        ],
        interviewStrategy: [
          'State your greedy criterion clearly and give a quick counterexample or exchange argument proving why it works.',
          'Clarify whether touching intervals count as overlapping.',
          'Watch for opportunities to use difference arrays or priority queues on sweep-line problems.',
        ],
      };

    case 'Segment Tree, BIT & DSU':
      return {
        whatIsIt: `${q.title} maintains dynamic connectivity or logarithmic range aggregates over mutating datasets. ${q.summary}`,
        whyDoesItWork: `Power-of-two interval decompositions (Segment Tree / BIT) or rank-compressed forests (DSU) reduce both updates and queries from O(n) down to O(log n) or O(α(N)). Key: ${q.approach}`,
        analogy:
          'Like a tournament bracket scoreboard or team captain network: querying a full division only checks a few summary nodes instead of interviewing every player.',
        steps: [
          'Initialize parent/rank arrays (DSU) or 1-indexed BIT / 4n Segment Tree buffer.',
          'For DSU, implement find() with path compression and union() by rank/size.',
          'For trees/BIT, propagate point or lazy range updates upward/downward cleanly.',
          `Process queries and updates in order (${q.approach}).`,
          'Return aggregate range values or component counts.',
        ],
        code: {
          java: `public class ${ids.pascal} {
    private final int[] parent, rank;
    public ${ids.pascal}(int n) {
        parent = new int[n];
        rank = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
    }
    public int find(int x) {
        return parent[x] == x ? x : (parent[x] = find(parent[x]));
    }
    public boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (rank[ra] < rank[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) rank[ra]++;
        return true;
    }
}`,
          python: `class ${ids.pascal}:
    def __init__(self, n: int):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x: int) -> int:
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True`,
          cpp: `struct ${ids.pascal} {
    vector<int> parent, rnk;
    ${ids.pascal}(int n) : parent(n), rnk(n, 0) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (rnk[a] < rnk[b]) swap(a, b);
        parent[b] = a;
        if (rnk[a] == rnk[b]) ++rnk[a];
        return true;
    }
};`,
          javascript: `class ${ids.pascal} {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.rank = new Array(n).fill(0);
  }
  find(x) {
    if (this.parent[x] !== x) this.parent[x] = this.find(this.parent[x]);
    return this.parent[x];
  }
  union(a, b) {
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) return false;
    if (this.rank[ra] < this.rank[rb]) [ra, rb] = [rb, ra];
    this.parent[rb] = ra;
    if (this.rank[ra] === this.rank[rb]) this.rank[ra]++;
    return true;
  }
}`,
        },
        pitfalls: [
          'Using 0-based index `0` inside a Fenwick Tree (`0 & -0 == 0` causes an infinite loop!).',
          'Forgetting to call `pushDown` lazy propagation before reading Segment Tree children.',
          'Reading `parent[x]` directly instead of `find(x)` before comparing components.',
        ],
        interviewStrategy: [
          'Explain why Fenwick Tree uses 1-indexing and O(n) space vs Segment Tree’s O(4n) generality (Range Min/Max/Lazy).',
          'Note that DSU achieves inverse-Ackermann O(α(N)) amortized time only when BOTH path compression and union-by-rank/size are used.',
          'Consider offline sorting of queries + edges to simplify dynamic connectivity problems.',
        ],
      };

    default: {
      // Covers Arrays, Strings, Two Pointers, Hashing & Tries, Bit Manipulation & Math
      const isWindowOrPtr =
        q.category === 'Two Pointers & Sliding Window' ||
        text.includes('window') ||
        text.includes('two pointer');
      const isHashOrTrie = q.category === 'Hashing & Tries';
      const isBitMath = q.category === 'Bit Manipulation & Math';

      const analogy = isWindowOrPtr
        ? 'Like sliding a camera viewfinder along a panoramic film strip—expanding the right edge to capture new details and trimming the left edge whenever the frame gets crowded.'
        : isHashOrTrie
          ? 'Like a library call-number index or autocomplete dictionary: instead of scanning every shelf, you jump straight to the exact bucket or follow letter-by-letter branches.'
          : isBitMath
            ? 'Like flipping binary dip-switches on a circuit board—each bit toggles independently at hardware speed without extra memory.'
            : 'Like scanning a numbered bookshelf from ends inward or keeping a running tally notepad so you never inspect the same book twice unnecessarily.';

      return {
        whatIsIt: `${q.title} is a high-frequency ${q.category.toLowerCase()} problem/technique. ${q.summary}`,
        whyDoesItWork: `Using ${q.approach} preserves strict invariants across a single scan or constant-time lookup, eliminating redundant quadratic nested work.`,
        analogy,
        steps: [
          'Handle empty, single-element, or boundary constraints upfront.',
          isHashOrTrie
            ? 'Initialize a HashMap, HashSet, or Trie root to track seen keys/prefixes in O(1) / O(L).'
            : isBitMath
              ? 'Isolate relevant bit masks, remainders, or GCD factors cleanly.'
              : 'Set up pointer indices (left/right) or running accumulators (prefix/hash/max).',
          `Execute the core loop applying: ${q.approach}`,
          'Maintain loop invariants and update the best result or output structure.',
          'Return the final computed count, index, array, or boolean.',
        ],
        code: isBitMath
          ? {
              java: `public class ${ids.pascal} {
    public static int solve(int n) {
        // ${q.title}: ${q.approach}
        int ans = 0;
        while (n != 0) {
            n &= (n - 1);
            ans++;
        }
        return ans;
    }
}`,
              python: `def ${ids.snake}(n: int) -> int:
    # ${q.title}: ${q.approach}
    ans = 0
    while n:
        n &= (n - 1)
        ans += 1
    return ans`,
              cpp: `int ${ids.camel}(int n) {
    // ${q.title}: ${q.approach}
    int ans = 0;
    while (n) {
        n &= (n - 1);
        ++ans;
    }
    return ans;
}`,
              javascript: `function ${ids.camel}(n) {
  // ${q.title}: ${q.approach}
  let ans = 0;
  while (n !== 0) {
    n &= n - 1;
    ans++;
  }
  return ans;
}`,
            }
          : {
              java: `import java.util.*;

public class ${ids.pascal} {
    public static int solve(int[] nums, int k) {
        Map<Integer, Integer> map = new HashMap<>();
        int best = 0, acc = 0;
        for (int i = 0; i < nums.length; i++) {
            acc += nums[i];
            // ${q.title}: ${q.approach}
            best = Math.max(best, acc);
            map.putIfAbsent(acc, i);
        }
        return best;
    }
}`,
              python: `def ${ids.snake}(nums: list[int], k: int = 0) -> int:
    seen: dict[int, int] = {}
    best = acc = 0
    for i, val in enumerate(nums):
        acc += val
        # ${q.title}: ${q.approach}
        best = max(best, acc)
        seen.setdefault(acc, i)
    return best`,
              cpp: `int ${ids.camel}(const vector<int>& nums, int k) {
    unordered_map<int, int> seen;
    int best = 0, acc = 0;
    for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
        acc += nums[i];
        // ${q.title}: ${q.approach}
        best = max(best, acc);
        seen.try_emplace(acc, i);
    }
    return best;
}`,
              javascript: `function ${ids.camel}(nums, k = 0) {
  const seen = new Map();
  let best = 0, acc = 0;
  for (let i = 0; i < nums.length; i++) {
    acc += nums[i];
    // ${q.title}: ${q.approach}
    best = Math.max(best, acc);
    if (!seen.has(acc)) seen.set(acc, i);
  }
  return best;
}`,
            },
        pitfalls: [
          'Failing to guard negative integers or zero values when applying sliding window or prefix rules.',
          'Mutating loop indices or shrinking pointers past `left <= right` boundaries.',
          'Ignoring integer overflow on large cumulative sums or products.',
        ],
        interviewStrategy: [
          'Start by noting the brute-force complexity, then reveal the invariant that drops it cleanly.',
          'Walk through edge cases: empty input, single item, all identical values, and negatives.',
          'Discuss time vs space trade-offs (e.g., O(n) HashMap vs O(n log n) sort + O(1) two pointers).',
        ],
      };
    }
  }
}

export function getEnrichedQuestionDetail(q: DsaQuestionEntry): EnrichedQuestionDetail {
  const times = deriveTimeTriple(q.timeComplexity, q.title, q.category);
  const generated = buildPatternBundle(q);
  const exact = EXACT_DETAILS[q.title];

  return {
    bestTime: exact?.bestTime ?? times.best,
    averageTime: exact?.averageTime ?? times.avg,
    worstTime: exact?.worstTime ?? times.worst,
    spaceComplexity: exact?.spaceComplexity ?? q.spaceComplexity,
    whatIsIt: exact?.whatIsIt ?? generated.whatIsIt,
    whyDoesItWork: exact?.whyDoesItWork ?? generated.whyDoesItWork,
    analogy: exact?.analogy ?? generated.analogy,
    steps: exact?.steps ?? generated.steps,
    code: exact?.code ?? generated.code,
    pitfalls: exact?.pitfalls ?? generated.pitfalls,
    interviewStrategy: exact?.interviewStrategy ?? generated.interviewStrategy,
  };
}
