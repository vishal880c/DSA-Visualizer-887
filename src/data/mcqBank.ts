import type { PlacementTopicId } from '../dsa/types';

export interface McqQuestion {
  id: string;
  topicId: PlacementTopicId;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface RawConceptMcq {
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

function rotateOptions(
  correct: string,
  distractors: [string, string, string],
  seed: number,
): { options: [string, string, string, string]; correctIndex: number } {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d !== correct && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
  }
  let bump = 1;
  while (uniqueDistractors.length < 3) {
    const candidate = `${correct} (+${bump++})`;
    if (candidate !== correct && !uniqueDistractors.includes(candidate)) {
      uniqueDistractors.push(candidate);
    }
  }
  const idx = ((seed % 4) + 4) % 4;
  const arr = [uniqueDistractors[0], uniqueDistractors[1], uniqueDistractors[2]];
  arr.splice(idx, 0, correct);
  return {
    options: [arr[0], arr[1], arr[2], arr[3]],
    correctIndex: idx,
  };
}

function numericOptions(
  correctVal: number,
  offsets: [number, number, number],
  seed: number,
  suffix = '',
): { options: [string, string, string, string]; correctIndex: number } {
  const used = new Set<number>([correctVal]);
  const dists: string[] = [];
  for (const off of offsets) {
    let val = correctVal + off;
    while (used.has(val) || val < 0) {
      val += 1;
    }
    used.add(val);
    dists.push(`${val}${suffix}`);
  }
  return rotateOptions(`${correctVal}${suffix}`, [dists[0], dists[1], dists[2]], seed);
}

/* ==================== CURATED CONCEPT BANKS (20 per topic) ==================== */

const ARRAYS_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'Why is random access arr[i] in a contiguous array O(1)?',
    options: [
      'Address is computed as base + i * elementSize',
      'CPU caches every element in registers',
      'Arrays store hash pointers for every index',
      'Binary search locates index i in one cycle',
    ],
    correctIndex: 0,
    explanation: 'Contiguous memory lets the CPU jump directly to base_address + i * sizeof(element) in constant arithmetic time.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the worst-case time complexity of inserting an element at index 0 in a static array of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 2,
    explanation: 'All n existing elements must shift right by one position to make room at index 0.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the amortized time complexity of dynamic array append (e.g., ArrayList.add / Python list.append)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctIndex: 0,
    explanation: 'Geometric capacity doubling distributes O(n) copy cost across n appends, yielding O(1) amortized per append.',
  },
  {
    difficulty: 'Easy',
    question: 'Which precondition is strictly required for standard Binary Search on an array?',
    options: [
      'Array length must be a power of 2',
      'Array must contain only positive integers',
      'Array must be monotonic (sorted)',
      'Elements must be distinct',
    ],
    correctIndex: 2,
    explanation: 'Binary search relies on sorted order so discarding half the search interval is always valid.',
  },
  {
    difficulty: 'Medium',
    question: 'Why should mid be computed as low + Math.floor((high - low) / 2) in languages with fixed-width integers?',
    options: [
      'It runs faster than bit shifting',
      'It prevents signed 32-bit integer overflow when low + high exceeds INT_MAX',
      'It guarantees mid is always even',
      'It handles empty arrays without checks',
    ],
    correctIndex: 1,
    explanation: 'Computing low + high directly can overflow 32-bit signed integers; subtracting low from high avoids overflow.',
  },
  {
    difficulty: 'Medium',
    question: 'Which sorting algorithm achieves O(n log n) worst-case time AND is stable?',
    options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'],
    correctIndex: 2,
    explanation: 'Merge Sort guarantees O(n log n) in all cases and preserves relative order of equal keys when merging.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the best-case time complexity of Insertion Sort on an already sorted array?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 2,
    explanation: 'Each element compares once against its left neighbor and performs zero shifts, taking O(n) total time.',
  },
  {
    difficulty: 'Medium',
    question: 'Kadane’s algorithm finds the maximum subarray sum in what time and auxiliary space?',
    options: ['O(n) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(n) space', 'O(n²) time, O(1) space'],
    correctIndex: 0,
    explanation: 'Kadane maintains only currentSum and bestSum across one linear pass.',
  },
  {
    difficulty: 'Medium',
    question: 'In Dutch National Flag (3-way partitioning for 0, 1, 2), when swapping nums[mid] == 2 with nums[high], why do we NOT increment mid?',
    options: [
      'Because nums[high] might be 0 or 1, which still needs inspection',
      'Because mid is always larger than high',
      'To maintain stability of 2s',
      'Because 2s are moved to the front',
    ],
    correctIndex: 0,
    explanation: 'The value swapped from high has not been inspected yet; incrementing mid would skip classifying it.',
  },
  {
    difficulty: 'Hard',
    question: 'Which technique answers arbitrary range sum queries sum(L..R) in O(1) after O(n) preprocessing on an immutable array?',
    options: ['Sliding Window', 'Prefix Sum Array', 'Two Pointers', 'Binary Lifting'],
    correctIndex: 1,
    explanation: 'Precomputing pref[i+1] = pref[i] + a[i] lets any range sum be computed as pref[R+1] - pref[L] in O(1).',
  },
  {
    difficulty: 'Easy',
    question: 'How many swaps does Selection Sort perform in the worst case on an array of n elements?',
    options: ['O(n²)', 'O(n log n)', 'At most n - 1 swaps', 'O(1)'],
    correctIndex: 2,
    explanation: 'Selection Sort performs at most one swap per outer pass, making at most n - 1 writes.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the worst-case time complexity of Quick Sort if the pivot is always the smallest element?',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    correctIndex: 2,
    explanation: 'Unbalanced 0 vs n-1 partitions reduce recursion depth to n, producing O(n²) comparisons.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the auxiliary space complexity of standard top-down Merge Sort for arrays?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 2,
    explanation: 'Merging two halves requires a temporary buffer of size up to n, giving O(n) extra space.',
  },
  {
    difficulty: 'Hard',
    question: 'Boyer-Moore Majority Vote algorithm finds an element appearing > n/2 times using what resources?',
    options: ['O(n) time, O(n) space', 'O(n) time, O(1) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(1) space'],
    correctIndex: 1,
    explanation: 'Tracking one candidate and a counter cancels out distinct pairs in a single O(n), O(1)-space pass.',
  },
  {
    difficulty: 'Medium',
    question: 'When rotating an array right by k steps in-place using the reversal trick, what is the first step?',
    options: [
      'Sort the array',
      'Reverse the entire array, then reverse first k and remaining n - k elements',
      'Shift elements one by one k times',
      'Swap index 0 with index k',
    ],
    correctIndex: 1,
    explanation: 'Three reversals complete the rotation in O(n) time and O(1) auxiliary space (with k = k % n).',
  },
  {
    difficulty: 'Easy',
    question: 'Which searching algorithm works on an unsorted array?',
    options: ['Binary Search', 'Interpolation Search', 'Linear Search', 'Exponential Search'],
    correctIndex: 2,
    explanation: 'Linear Search checks elements sequentially and makes no ordering assumption.',
  },
  {
    difficulty: 'Hard',
    question: 'Finding the peak element in an array where adjacent elements differ can be solved in:',
    options: ['O(n) only', 'O(log n) via Binary Search on slope', 'O(n log n)', 'O(1)'],
    correctIndex: 1,
    explanation: 'Comparing nums[mid] with nums[mid+1] determines which half guarantees a local peak.',
  },
  {
    difficulty: 'Medium',
    question: 'Which two-pointer condition shrinks the window when solving "Minimum Size Subarray Sum >= target" with positive numbers?',
    options: [
      'Shrink left while currentSum >= target',
      'Shrink left only at the end of the array',
      'Reset left = right on every match',
      'Move both pointers together unconditionally',
    ],
    correctIndex: 0,
    explanation: 'Because all numbers are positive, shrinking left reduces the sum monotonically to find the minimal valid window.',
  },
  {
    difficulty: 'Hard',
    question: 'What is the tight lower bound on comparisons required by any comparison-based sorting algorithm?',
    options: ['Ω(n)', 'Ω(n log n)', 'Ω(n²)', 'Ω(log n)'],
    correctIndex: 1,
    explanation: 'A binary decision tree must have at least n! leaves, requiring height Ω(log(n!)) = Ω(n log n).',
  },
  {
    difficulty: 'Medium',
    question: 'In Binary Search on a rotated sorted array with unique values, what holds at every step?',
    options: [
      'Both halves are unsorted',
      'At least one of [low..mid] or [mid..high] is strictly sorted',
      'The minimum is always at index mid',
      'Duplicates break nothing',
    ],
    correctIndex: 1,
    explanation: 'Since there is only one rotation pivot, at least one half around mid contains no pivot and stays sorted.',
  },
];

const STACK_QUEUE_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'Which ordering discipline does a Stack follow?',
    options: ['FIFO', 'LIFO', 'Priority-first', 'Random access'],
    correctIndex: 1,
    explanation: 'Stack follows Last-In, First-Out (LIFO): the most recently pushed element is popped first.',
  },
  {
    difficulty: 'Easy',
    question: 'Which two pointers track the active ends of a standard Queue?',
    options: ['HEAD and TAIL', 'TOP and BOTTOM', 'FRONT and REAR', 'LEFT and RIGHT'],
    correctIndex: 2,
    explanation: 'Elements leave from FRONT (dequeue) and enter at REAR (enqueue).',
  },
  {
    difficulty: 'Easy',
    question: 'In an array-backed circular queue of capacity C, how is REAR updated after an enqueue?',
    options: ['rear = rear + 1', 'rear = (rear + 1) % C', 'rear = (rear - 1) % C', 'rear = C - 1'],
    correctIndex: 1,
    explanation: 'Modulo arithmetic wraps REAR back to index 0 when reaching capacity C.',
  },
  {
    difficulty: 'Medium',
    question: 'Why does implementing a queue by calling array.shift() / list.pop(0) degrade performance?',
    options: [
      'It causes O(n) element shifting on every dequeue',
      'It breaks FIFO order',
      'It takes O(log n) swaps',
      'It doubles memory allocation on every call',
    ],
    correctIndex: 0,
    explanation: 'Removing index 0 from a contiguous array requires shifting all remaining elements left by one slot.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the amortized time complexity of dequeue when implementing a Queue using two Stacks (inStack & outStack)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctIndex: 0,
    explanation: 'Each element is pushed to inStack once, transferred once to outStack, and popped once: 3 O(1) operations total.',
  },
  {
    difficulty: 'Medium',
    question: 'Which data structure solves "Next Greater Element" in O(n) time?',
    options: ['Queue', 'Monotonic Decreasing Stack', 'Min-Heap', 'HashSet'],
    correctIndex: 1,
    explanation: 'Maintaining a monotonic stack pops smaller unresolved indices as soon as a larger element arrives.',
  },
  {
    difficulty: 'Easy',
    question: 'Evaluating a Reverse Polish Notation (Postfix) expression like "3 4 + 2 *" uses which structure?',
    options: ['Queue', 'Stack', 'Trie', 'Graph'],
    correctIndex: 1,
    explanation: 'Operands are pushed onto a stack; each operator pops the top two operands and pushes the result.',
  },
  {
    difficulty: 'Medium',
    question: 'Which data structure gives O(1) minimum lookup alongside O(1) push and pop in a Min-Stack?',
    options: [
      'Sorting the stack after every push',
      'Storing (value, currentMinSoFar) pairs or an auxiliary min stack',
      'Using a binary search tree',
      'Scanning the stack on getMin()',
    ],
    correctIndex: 1,
    explanation: 'Storing the running minimum at each stack frame restores the previous minimum in O(1) when popping.',
  },
  {
    difficulty: 'Hard',
    question: 'Finding the Sliding Window Maximum of size k in an array of length n using a Monotonic Deque runs in:',
    options: ['O(nk)', 'O(n log k)', 'O(n)', 'O(k²)'],
    correctIndex: 2,
    explanation: 'Each index enters and leaves the monotonic decreasing deque at most once, yielding O(n) total time.',
  },
  {
    difficulty: 'Easy',
    question: 'What happens if you call pop() on an empty stack?',
    options: ['Returns 0 silently', 'Stack Underflow error / EmptyStackException', 'Stack Overflow error', 'Deletes the array'],
    correctIndex: 1,
    explanation: 'Attempting to pop from an empty stack triggers an underflow exception.',
  },
  {
    difficulty: 'Medium',
    question: 'Which structure naturally enables Level-Order (Breadth-First) Traversal of a tree?',
    options: ['Stack', 'Queue', 'HashMap', 'Union-Find'],
    correctIndex: 1,
    explanation: 'A FIFO queue visits nodes level by level in exact discovery order.',
  },
  {
    difficulty: 'Medium',
    question: 'In a circular queue holding up to C-1 elements (empty slot sentinel), when is the queue FULL?',
    options: ['front == rear', '(rear + 1) % C == front', 'rear == C - 1', 'front == 0'],
    correctIndex: 1,
    explanation: 'Keeping one sentinel slot empty distinguishes full ((rear + 1) % C == front) from empty (front == rear).',
  },
  {
    difficulty: 'Hard',
    question: 'Largest Rectangle in Histogram runs in O(n) by using a stack that stores indices of bars in:',
    options: [
      'Strictly decreasing height order',
      'Monotonic non-decreasing height order',
      'Alphabetical order',
      'Random order',
    ],
    correctIndex: 1,
    explanation: 'When a shorter bar arrives, taller bars on the stack determine their exact right boundary and compute maximal area.',
  },
  {
    difficulty: 'Easy',
    question: 'Which stack operation inspects the top item without removing it?',
    options: ['Pop', 'Shift', 'Peek / Top', 'Enqueue'],
    correctIndex: 2,
    explanation: 'Peek returns the top element in O(1) while leaving TOP unchanged.',
  },
  {
    difficulty: 'Medium',
    question: 'Balanced parenthesis validation fails immediately when:',
    options: [
      'An opening bracket is pushed',
      'A closing bracket appears when the stack is empty or mismatches the top opening bracket',
      'Two consecutive opening brackets appear',
      'Input length is even',
    ],
    correctIndex: 1,
    explanation: 'Every closing delimiter must match the most recent unclosed opening delimiter on top of the stack.',
  },
  {
    difficulty: 'Medium',
    question: 'A Double-Ended Queue (Deque) supports O(1) insertion and deletion at:',
    options: ['Front only', 'Rear only', 'Both Front and Rear', 'Middle index only'],
    correctIndex: 2,
    explanation: 'Deque combines stack and queue capabilities with O(1) operations at both ends.',
  },
  {
    difficulty: 'Hard',
    question: 'How does the CPU track local variables and return addresses during nested function calls?',
    options: ['FIFO Event Queue', 'Call Stack frames', 'Priority Queue', 'Hash Table'],
    correctIndex: 1,
    explanation: 'The hardware/runtime call stack pushes frames on invocation and pops them on return.',
  },
  {
    difficulty: 'Easy',
    question: 'Which prefix/infix/postfix notation requires NO parentheses to remove ambiguity?',
    options: ['Infix', 'Postfix (RPN)', 'Both Infix and Mixed', 'None'],
    correctIndex: 1,
    explanation: 'Postfix and Prefix encode operator precedence unambiguously by position without parentheses.',
  },
  {
    difficulty: 'Medium',
    question: 'Implementing a Stack using a singly linked list is fastest when pushing and popping at the:',
    options: ['Tail node', 'Head node', 'Middle node', 'Random node'],
    correctIndex: 1,
    explanation: 'Head insertion and head deletion both operate in O(1) without traversing to the tail.',
  },
  {
    difficulty: 'Hard',
    question: 'In Stock Span problem, the span of day i equals i - prevGreaterIndex using:',
    options: ['Min-Heap', 'Monotonic Decreasing Stack of indices', 'BFS Queue', 'Prefix XOR'],
    correctIndex: 1,
    explanation: 'Popping indices whose prices <= price[i] reveals the nearest strictly greater price on the left in O(n) total.',
  },
];

const LINKED_LIST_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'What is the time complexity to insert a node at the HEAD of a singly linked list?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 0,
    explanation: 'Pointing newNode.next = head and updating head = newNode requires only two pointer assignments.',
  },
  {
    difficulty: 'Easy',
    question: 'Why does accessing index k in a singly linked list take O(k) time instead of O(1)?',
    options: [
      'Nodes are stored non-contiguously, so pointers must be followed sequentially from head',
      'Linked lists sort nodes before indexing',
      'Pointers use 64-bit hashing',
      'Tail pointer blocks direct access',
    ],
    correctIndex: 0,
    explanation: 'Without contiguous memory offsets, finding node k requires traversing k next pointers.',
  },
  {
    difficulty: 'Easy',
    question: 'What distinguishes a Doubly Linked List from a Singly Linked List?',
    options: [
      'Each node stores both prev and next pointers',
      'Nodes contain two integer values',
      'It supports O(1) random indexing',
      'It cannot contain cycles',
    ],
    correctIndex: 0,
    explanation: 'Bidirectional prev/next pointers enable O(1) removal given a direct reference to a node.',
  },
  {
    difficulty: 'Medium',
    question: 'Floyd’s Tortoise and Hare algorithm detects a cycle in a linked list using:',
    options: ['O(n) time, O(n) space', 'O(n) time, O(1) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(1) space'],
    correctIndex: 1,
    explanation: 'A slow pointer (+1 step) and fast pointer (+2 steps) are guaranteed to meet if a cycle exists.',
  },
  {
    difficulty: 'Medium',
    question: 'In Floyd’s cycle detection, once slow and fast meet inside the cycle, how do you find the cycle entry node?',
    options: [
      'Move one pointer to head and advance both 1 step at a time until they meet',
      'Return the meeting node directly',
      'Reverse the list',
      'Double fast pointer speed again',
    ],
    correctIndex: 0,
    explanation: 'By modular arithmetic on cycle length, distance(head, entry) equals distance(meetingPoint, entry) mod L.',
  },
  {
    difficulty: 'Easy',
    question: 'What does using a dummy sentinel node before head simplify?',
    options: [
      'Eliminating special null checks when inserting or deleting at head',
      'Reducing node size in memory',
      'Making search O(1)',
      'Automatically sorting the list',
    ],
    correctIndex: 0,
    explanation: 'A dummy node ensures every real node—including head—has a non-null predecessor.',
  },
  {
    difficulty: 'Medium',
    question: 'Iterative reversal of a singly linked list requires how many auxiliary pointer variables?',
    options: ['O(n) stack space', '3 pointers (prev, curr, next)', '1 pointer', 'A hash table'],
    correctIndex: 1,
    explanation: 'Saving next before redirecting curr.next = prev reverses links in-place in O(n) time and O(1) space.',
  },
  {
    difficulty: 'Medium',
    question: 'How do you find the Nth node from the end of a singly linked list in ONE pass?',
    options: [
      'Advance fast pointer N steps first, then advance slow and fast together until fast reaches null',
      'Reverse the list twice',
      'Count length first, then walk again',
      'Store all nodes in a map',
    ],
    correctIndex: 0,
    explanation: 'Maintaining a fixed gap of N nodes puts slow exactly at the target when fast hits the end.',
  },
  {
    difficulty: 'Hard',
    question: 'Which two data structures combine to build an O(1) get/put LRU Cache?',
    options: [
      'Stack + Array',
      'HashMap + Doubly Linked List',
      'Trie + Singly Linked List',
      'Min-Heap + HashSet',
    ],
    correctIndex: 1,
    explanation: 'HashMap locates nodes in O(1) while Doubly Linked List promotes/evicts nodes at head/tail in O(1).',
  },
  {
    difficulty: 'Medium',
    question: 'Given only a pointer to a non-tail node X (not head) in a singly linked list, how can you delete X in O(1)?',
    options: [
      'Copy X.next.val into X and set X.next = X.next.next',
      'Set X = null',
      'Traverse backwards to find prev',
      'Impossible in O(1)',
    ],
    correctIndex: 0,
    explanation: 'Overwriting X with its successor’s data and bypassing the successor removes X’s value cleanly.',
  },
  {
    difficulty: 'Easy',
    question: 'If you only keep a head pointer (no tail pointer), inserting at the end of a list of length n takes:',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctIndex: 2,
    explanation: 'Without a tail reference, you must traverse all n nodes to find the last node.',
  },
  {
    difficulty: 'Medium',
    question: 'Why is Merge Sort preferred over Quick Sort for Linked Lists?',
    options: [
      'Merge Sort merges sequentially in O(1) extra space without needing random indexing',
      'Quick Sort cannot sort integers',
      'Merge Sort uses O(n) extra linked arrays',
      'Linked lists have O(1) pivot lookup',
    ],
    correctIndex: 0,
    explanation: 'Linked lists lack O(1) random access and allow pointer-relinking merge in O(1) auxiliary node space.',
  },
  {
    difficulty: 'Hard',
    question: 'How do you find the intersection node of two singly linked lists in O(m+n) time and O(1) space?',
    options: [
      'Switch pointers to the other list’s head when reaching null so both travel m+n steps',
      'Multiply their lengths',
      'Sort both lists',
      'Compare tail values only',
    ],
    correctIndex: 0,
    explanation: 'After traversing both list lengths, pointer A and pointer B align at the exact intersection node.',
  },
  {
    difficulty: 'Medium',
    question: 'When slow advances 1 step and fast advances 2 steps from head, where is slow when fast reaches the end?',
    options: ['At the quarter point', 'At the middle node', 'At the tail', 'At index 1'],
    correctIndex: 1,
    explanation: 'Fast covers twice the distance, leaving slow precisely at the midpoint.',
  },
  {
    difficulty: 'Easy',
    question: 'In a Circular Linked List, what does the last node’s next pointer point to?',
    options: ['null', 'The middle node', 'The head node', 'Itself always'],
    correctIndex: 2,
    explanation: 'The tail links back to head, forming a closed loop.',
  },
  {
    difficulty: 'Hard',
    question: 'Deep-copying a linked list with both next and random pointers in O(1) extra space works by:',
    options: [
      'Interleaving cloned nodes right after originals, wiring random pointers, then splitting',
      'Running DFS on values',
      'Reversing the list 3 times',
      'Converting to BST first',
    ],
    correctIndex: 0,
    explanation: 'Interleaving keeps original -> copy mapping implicit via orig.next without a HashMap.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the time complexity of merging k sorted linked lists of N total nodes using a Min-Heap?',
    options: ['O(Nk)', 'O(N log k)', 'O(k log N)', 'O(N + k)'],
    correctIndex: 1,
    explanation: 'The Min-Heap holds at most k list heads; each of the N nodes enters and leaves once in O(log k).',
  },
  {
    difficulty: 'Easy',
    question: 'Deleting the head node of a singly linked list updates head to:',
    options: ['head.prev', 'head.next', 'tail', 'null always'],
    correctIndex: 1,
    explanation: 'Advancing head = head.next detaches the previous first node.',
  },
  {
    difficulty: 'Medium',
    question: 'Reordering a linked list L0→Ln→L1→Ln-1 in-place combines which 3 steps?',
    options: [
      'Find middle, reverse second half, merge alternatingly',
      'Sort, reverse, split',
      'Insert into stack, pop all, append',
      'Detect cycle, delete middle, sort',
    ],
    correctIndex: 0,
    explanation: 'Splitting at midpoint, reversing the right half, and zipping both halves runs in O(n) time, O(1) space.',
  },
  {
    difficulty: 'Hard',
    question: 'What is the worst-case search complexity in an unbalanced Skip List vs a standard Linked List?',
    options: [
      'Skip List avg O(log n), worst O(n); Linked List always O(n)',
      'Skip List always O(1); Linked List O(log n)',
      'Both are O(1)',
      'Skip List is O(n²)',
    ],
    correctIndex: 0,
    explanation: 'Randomized express lanes give Skip Lists O(log n) expected search vs O(n) in a flat list.',
  },
];

const TREES_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'Which traversal of a Binary Search Tree (BST) yields keys in sorted non-decreasing order?',
    options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
    correctIndex: 1,
    explanation: 'Inorder (Left → Root → Right) visits all smaller left keys before Root and larger right keys after.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the maximum number of nodes in a binary tree of height h (root at height 0)?',
    options: ['2^h', '2^(h+1) - 1', 'h²', '2h + 1'],
    correctIndex: 1,
    explanation: 'Summing levels 0..h gives 1 + 2 + 4 + ... + 2^h = 2^(h+1) - 1.',
  },
  {
    difficulty: 'Easy',
    question: 'Which traversal order visits Root BEFORE Left and Right subtrees?',
    options: ['Inorder', 'Postorder', 'Preorder', 'Reverse Inorder'],
    correctIndex: 2,
    explanation: 'Preorder follows Root → Left → Right, useful for serializing tree structure.',
  },
  {
    difficulty: 'Easy',
    question: 'Which traversal is naturally used when deleting/freeing a tree bottom-up?',
    options: ['Preorder', 'Inorder', 'Postorder', 'BFS'],
    correctIndex: 2,
    explanation: 'Postorder (Left → Right → Root) processes children safely before deleting their parent.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the worst-case time complexity of search in an unbalanced BST with n nodes?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 2,
    explanation: 'Inserting sorted values creates a skewed chain of height n - 1, degrading search to O(n).',
  },
  {
    difficulty: 'Medium',
    question: 'When deleting a BST node that has BOTH left and right children, what replaces its value?',
    options: [
      'Either its Inorder Successor (min of right subtree) or Inorder Predecessor (max of left subtree)',
      'Always the root of the tree',
      'Always null',
      'The smallest leaf in the whole tree',
    ],
    correctIndex: 0,
    explanation: 'Replacing with the inorder successor preserves the BST ordering invariant across both subtrees.',
  },
  {
    difficulty: 'Medium',
    question: 'Why does checking "left.val < node.val < right.val" locally NOT suffice to validate a BST?',
    options: [
      'A node deep in the left subtree could still exceed an ancestor’s value',
      'Inorder traversal only checks roots',
      'Left children must be even',
      'BSTs allow null roots only',
    ],
    correctIndex: 0,
    explanation: 'Every node must satisfy strict min/max bounds inherited from all ancestors, not just its immediate parent.',
  },
  {
    difficulty: 'Medium',
    question: 'In an AVL tree, the balance factor (height(left) - height(right)) of every node must lie in:',
    options: ['{-2, -1, 0, 1, 2}', '{-1, 0, 1}', '{0, 1}', '{-1, 1}'],
    correctIndex: 1,
    explanation: 'AVL trees maintain |bf| <= 1 using LL, RR, LR, and RL rotations.',
  },
  {
    difficulty: 'Hard',
    question: 'Given Preorder and Inorder traversals of a binary tree with unique keys, how is the tree uniquely reconstructed?',
    options: [
      'Preorder[0] is the root; splitting Inorder at that root separates left and right subtree sizes',
      'Inorder[0] is the root',
      'Postorder must also be provided',
      'Sort Preorder first',
    ],
    correctIndex: 0,
    explanation: 'Preorder identifies each subtree root while Inorder reveals how many nodes belong to its left subtree.',
  },
  {
    difficulty: 'Hard',
    question: 'What is the time and space complexity of Morris Inorder Traversal on a binary tree?',
    options: ['O(n) time, O(n) space', 'O(n) time, O(1) space', 'O(n log n) time, O(1) space', 'O(n) time, O(h) space'],
    correctIndex: 1,
    explanation: 'Morris threading temporarily links each inorder predecessor’s right pointer to current, eliminating recursion stack.',
  },
  {
    difficulty: 'Easy',
    question: 'In any non-empty full binary tree where every node has 0 or 2 children, if there are L leaves, how many internal nodes exist?',
    options: ['L + 1', 'L - 1', '2L', 'L / 2'],
    correctIndex: 1,
    explanation: 'By induction, a full binary tree with L leaves has exactly L - 1 internal nodes and 2L - 1 total nodes.',
  },
  {
    difficulty: 'Medium',
    question: 'Lowest Common Ancestor (LCA) of nodes p and q in a BST runs in what time for balanced height h = O(log n)?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    correctIndex: 1,
    explanation: 'Step left if both p,q < node, right if both > node; the first split node is the LCA in O(h) time.',
  },
  {
    difficulty: 'Medium',
    question: 'Diameter of a binary tree is defined as:',
    options: [
      'Number of leaves',
      'Length (edges or nodes) of the longest path between any two nodes, not necessarily through root',
      'Height of the root only',
      'Width of the last level',
    ],
    correctIndex: 1,
    explanation: 'At each node, candidate path length through it is leftHeight + rightHeight.',
  },
  {
    difficulty: 'Medium',
    question: 'A binary tree is Complete if:',
    options: [
      'Every level except possibly the last is completely filled, and last-level nodes are left-aligned',
      'Every node has 2 children',
      'Left and right subtrees have equal values',
      'All leaves sit at the same depth',
    ],
    correctIndex: 0,
    explanation: 'Completeness guarantees compact array indexing used by Binary Heaps.',
  },
  {
    difficulty: 'Hard',
    question: 'Which self-balancing tree is typically used in database B-Tree/B+Tree disk indexes instead of binary AVL trees?',
    options: [
      'High branching-factor multi-way search trees reduce disk I/O tree height',
      'Singly linked lists',
      'Skewed BSTs',
      'Adjacency matrices',
    ],
    correctIndex: 0,
    explanation: 'High fan-out packs thousands of keys per disk page, keeping height around 3–4 even for billions of rows.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the minimum height of a binary tree containing n nodes (root at height 0)?',
    options: ['floor(log2(n))', 'n - 1', 'n / 2', 'ceil(sqrt(n))'],
    correctIndex: 0,
    explanation: 'Packing levels densely yields height floor(log2(n)).',
  },
  {
    difficulty: 'Medium',
    question: 'Converting a sorted array to a height-balanced BST picks which element as each subtree root?',
    options: ['First element', 'Middle element', 'Last element', 'Random element'],
    correctIndex: 1,
    explanation: 'Picking mid divides elements evenly into left and right subtrees, keeping height O(log n).',
  },
  {
    difficulty: 'Hard',
    question: 'In a Segment Tree over an array of size n, point updates and range sum queries both run in:',
    options: ['O(1) and O(n)', 'O(log n) and O(log n)', 'O(n) and O(1)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'A Segment Tree has height O(log n) and visits at most 4 nodes per level during a range query.',
  },
  {
    difficulty: 'Medium',
    question: 'Vertical Order Traversal groups tree nodes by:',
    options: ['Horizontal distance (col = parentCol ± 1) and depth', 'Node value modulo 10', 'Leaf count', 'Postorder index'],
    correctIndex: 0,
    explanation: 'Going left decrements column by 1 and going right increments column by 1.',
  },
  {
    difficulty: 'Easy',
    question: 'Right-View of a binary tree captures:',
    options: [
      'Only right children recursively',
      'The last node visited at each depth during BFS level-order traversal',
      'All leaf nodes',
      'Postorder sequence',
    ],
    correctIndex: 1,
    explanation: 'Nodes at the right edge can come from a left subtree if the right subtree is shallower.',
  },
];

const GRAPHS_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'Which graph traversal guarantees the shortest path (minimum edge count) in an UNWEIGHTED graph?',
    options: ['DFS', 'BFS', 'Kruskal', 'Topological Sort'],
    correctIndex: 1,
    explanation: 'BFS explores vertices in non-decreasing order of hop distance from the source.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the time complexity of BFS and DFS using an Adjacency List on a graph with V vertices and E edges?',
    options: ['O(V²)', 'O(V + E)', 'O(E log V)', 'O(V · E)'],
    correctIndex: 1,
    explanation: 'Each vertex is visited once and each adjacency entry is scanned at most twice (undirected) or once (directed).',
  },
  {
    difficulty: 'Medium',
    question: 'Why does standard Dijkstra’s algorithm fail when edges can have NEGATIVE weights?',
    options: [
      'A vertex marked finalized/popped could later get a shorter path through a negative edge',
      'Priority queues cannot hold negative numbers',
      'Negative weights create loops automatically',
      'Adjacency lists disallow negative weights',
    ],
    correctIndex: 0,
    explanation: 'Dijkstra assumes path weights never decrease when extending a path; negative edges violate that greedy invariant.',
  },
  {
    difficulty: 'Medium',
    question: 'Which algorithm handles negative edge weights AND detects negative-weight cycles?',
    options: ['Dijkstra', 'Prim’s MST', 'Bellman-Ford', 'Kahn’s Algorithm'],
    correctIndex: 2,
    explanation: 'Bellman-Ford relaxes all E edges V - 1 times; any improvement on the V-th pass indicates a negative cycle.',
  },
  {
    difficulty: 'Medium',
    question: 'Kruskal’s Minimum Spanning Tree algorithm avoids forming cycles using which data structure?',
    options: ['Min-Heap only', 'Disjoint Set Union (Union-Find) with path compression', 'Trie', 'Stack'],
    correctIndex: 1,
    explanation: 'Union-Find checks in ~O(α(V)) time whether an edge’s endpoints already belong to the same connected component.',
  },
  {
    difficulty: 'Medium',
    question: 'In a connected undirected graph with V vertices, every Spanning Tree contains exactly how many edges?',
    options: ['V', 'V - 1', 'V + 1', '2V - 1'],
    correctIndex: 1,
    explanation: 'Any tree connecting V vertices without cycles has precisely V - 1 edges.',
  },
  {
    difficulty: 'Medium',
    question: 'Topological Sort is possible ONLY on which class of graphs?',
    options: ['Any undirected graph', 'Complete graphs', 'Directed Acyclic Graphs (DAGs)', 'Bipartite graphs only'],
    correctIndex: 2,
    explanation: 'A directed cycle makes any linear ordering where all edges go left-to-right impossible.',
  },
  {
    difficulty: 'Medium',
    question: 'In Kahn’s BFS Topological Sort, a cycle exists in a directed graph if and only if:',
    options: [
      'Some node starts with out-degree 0',
      'The number of emitted nodes in the topological order is less than V',
      'There are multiple nodes with in-degree 0',
      'The graph is disconnected',
    ],
    correctIndex: 1,
    explanation: 'Nodes inside or reachable from a cycle never drop to in-degree 0, leaving fewer than V processed nodes.',
  },
  {
    difficulty: 'Hard',
    question: 'How does cycle detection differ between Undirected and Directed graphs in DFS?',
    options: [
      'Undirected checks if neighbor != parent; Directed tracks nodes currently on the recursion call stack (3-color)',
      'Both only need a boolean visited array',
      'Directed checks neighbor != parent',
      'Undirected requires Bellman-Ford',
    ],
    correctIndex: 0,
    explanation: 'In directed graphs, reaching an already-finished cross/forward node is NOT a cycle unless it is an active ancestor.',
  },
  {
    difficulty: 'Medium',
    question: 'A graph is Bipartite if and only if:',
    options: [
      'It is a DAG',
      'It contains no cycles of ODD length (2-colorable)',
      'Every vertex has even degree',
      'It is fully connected',
    ],
    correctIndex: 1,
    explanation: 'BFS/DFS 2-coloring succeeds iff no edge connects two vertices of the same color (no odd cycles).',
  },
  {
    difficulty: 'Medium',
    question: 'What is the time complexity of Dijkstra’s algorithm using a binary Min-Heap and Adjacency List?',
    options: ['O(V²)', 'O((V + E) log V)', 'O(V · E)', 'O(V + E)'],
    correctIndex: 1,
    explanation: 'Up to E edge relaxations push into the heap of size O(V), each costing O(log V).',
  },
  {
    difficulty: 'Hard',
    question: 'Floyd-Warshall computes All-Pairs Shortest Paths in what time and space?',
    options: ['O(V³) time, O(V²) space', 'O(VE log V) time, O(V) space', 'O(V²) time, O(V²) space', 'O(E³) time, O(E) space'],
    correctIndex: 0,
    explanation: 'Three nested loops over intermediate vertex k and pairs (i, j) take O(V³) time on a V×V matrix.',
  },
  {
    difficulty: 'Easy',
    question: 'When is an Adjacency Matrix better than an Adjacency List?',
    options: [
      'Sparse graphs with millions of vertices',
      'Dense graphs needing O(1) edge-existence lookup between (u, v)',
      'Trees only',
      'Graphs with string labels',
    ],
    correctIndex: 1,
    explanation: 'Matrix stores O(V²) cells and answers "is edge (u,v) present?" in O(1).',
  },
  {
    difficulty: 'Hard',
    question: 'What is the amortized complexity per Find/Union in Disjoint Set Union with Path Compression AND Union by Rank?',
    options: ['O(log V)', 'O(α(V)) — inverse Ackermann (effectively O(1))', 'O(sqrt(V))', 'O(V)'],
    correctIndex: 1,
    explanation: 'Combining path compression and union by rank achieves near-constant amortized time α(V) ≤ 4.',
  },
  {
    difficulty: 'Medium',
    question: 'Prim’s MST grows the spanning tree by repeatedly:',
    options: [
      'Sorting all edges globally',
      'Adding the minimum-weight edge crossing from the visited tree set to an unvisited vertex',
      'Running DFS from every node',
      'Removing the heaviest edge in each cycle',
    ],
    correctIndex: 1,
    explanation: 'Prim’s cut property grows one connected tree outward from a start vertex via a Min-Heap.',
  },
  {
    difficulty: 'Hard',
    question: 'Tarjan’s algorithm finds Strongly Connected Components (SCCs) in a directed graph in:',
    options: ['O(V + E) using one DFS pass with disc/low-link values', 'O(V³)', 'O(E log E)', 'O(V · E)'],
    correctIndex: 0,
    explanation: 'Tracking discovery times and low-link values on an active stack identifies SCC roots in linear time.',
  },
  {
    difficulty: 'Medium',
    question: 'Multi-source BFS (e.g., Rotting Oranges or 01-Matrix) works by:',
    options: [
      'Running BFS separately from every source in O(V·E)',
      'Enqueuing ALL initial source cells at distance 0 before popping',
      'Using DFS with memoization',
      'Sorting grid cells by row',
    ],
    correctIndex: 1,
    explanation: 'Seeding the queue with all sources at layer 0 computes minimum distance to the nearest source in one O(V+E) pass.',
  },
  {
    difficulty: 'Easy',
    question: 'In an undirected graph, the sum of degrees of all vertices equals:',
    options: ['|E|', '2|E|', '|V|', '|V| - 1'],
    correctIndex: 1,
    explanation: 'By the Handshaking Lemma, each edge contributes 1 to each of its two endpoints.',
  },
  {
    difficulty: 'Hard',
    question: 'An edge (u, v) in an undirected graph is a Bridge (critical connection) if and only if in DFS:',
    options: [
      'low[v] > disc[u]',
      'disc[v] < disc[u]',
      'u has degree > 2',
      'v is already visited',
    ],
    correctIndex: 0,
    explanation: 'If subtree v cannot reach u or any ancestor of u without edge (u, v), removing (u, v) disconnects the graph.',
  },
  {
    difficulty: 'Medium',
    question: 'Shortest path in a weighted Directed Acyclic Graph (DAG) can be found faster than Dijkstra in:',
    options: ['O(V + E) by relaxing edges in Topological order', 'O(V³)', 'O(E log V)', 'O(2^V)'],
    correctIndex: 0,
    explanation: 'Processing vertices in topological order guarantees all predecessors are finalized before relaxing outgoing edges.',
  },
];

const HEAP_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'In a 0-indexed Binary Heap stored in an array, what are the left and right child indices of index i?',
    options: ['2i and 2i + 1', '2i + 1 and 2i + 2', 'i + 1 and i + 2', '(i - 1)/2 and (i + 1)/2'],
    correctIndex: 1,
    explanation: 'For 0-based indexing: left = 2i + 1, right = 2i + 2, and parent = floor((i - 1) / 2).',
  },
  {
    difficulty: 'Easy',
    question: 'In a Min-Heap, where is the minimum element ALWAYS located?',
    options: ['At the last index', 'At the root (index 0)', 'In the leftmost leaf', 'At index n / 2'],
    correctIndex: 1,
    explanation: 'Every node is <= its children, forcing the global minimum to reside at the root.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the time complexity of Floyd’s bottom-up Build-Heap on an array of n elements?',
    options: ['O(n log n)', 'O(n)', 'O(log n)', 'O(n²)'],
    correctIndex: 1,
    explanation: 'Most nodes lie near the bottom with small sift-down heights; the geometric series sums to O(n).',
  },
  {
    difficulty: 'Easy',
    question: 'What is the time complexity of pushing an element into or extracting the top from a binary heap of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'Sift-up and sift-down traverse at most the height of the complete binary tree, floor(log2 n).',
  },
  {
    difficulty: 'Medium',
    question: 'To find the K-th LARGEST element in a stream of n numbers optimally without sorting all n items, keep a:',
    options: ['Max-Heap of size n', 'Min-Heap of size K', 'Stack of size K', 'HashSet'],
    correctIndex: 1,
    explanation: 'A Min-Heap of size K retains the K largest seen values; its root is the K-th largest in O(n log K) time.',
  },
  {
    difficulty: 'Medium',
    question: 'Where can the MAXIMUM element be located inside a valid Min-Heap of n distinct elements?',
    options: ['Only at index n - 1', 'At any leaf node (indices floor(n/2) to n - 1)', 'At index 1 or 2', 'At index 0'],
    correctIndex: 1,
    explanation: 'Any internal node is smaller than its children, so the maximum must be one of the leaves.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the time complexity of peeking at the top priority element in a Heap?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 0,
    explanation: 'Peeking simply returns heap[0] without modifying the tree.',
  },
  {
    difficulty: 'Medium',
    question: 'What are the time and extra space complexities of Heap Sort on an array?',
    options: [
      'O(n log n) worst-case time, O(1) auxiliary space',
      'O(n²) worst-case time, O(1) space',
      'O(n log n) time, O(n) space',
      'O(n) time, O(1) space',
    ],
    correctIndex: 0,
    explanation: 'Heap Sort builds a heap in-place in O(n) and extracts n elements in-place in O(n log n) total.',
  },
  {
    difficulty: 'Medium',
    question: 'Is standard Binary Heap Sort stable?',
    options: ['Yes, always stable', 'No, long-distance root/leaf swaps can reorder equal keys', 'Only for Max-Heaps', 'Only for negative numbers'],
    correctIndex: 1,
    explanation: 'Swapping heap[0] with the last unsorted element jumps across arbitrary distances, breaking stability.',
  },
  {
    difficulty: 'Hard',
    question: 'Finding the Median from a Data Stream in O(log n) per insertion uses:',
    options: [
      'One Max-Heap for the lower half and one Min-Heap for the upper half, balanced within size difference ≤ 1',
      'Two Stacks',
      'One Min-Heap only',
      'A HashMap of counts',
    ],
    correctIndex: 0,
    explanation: 'The top(s) of the two balanced halves directly yield the stream median in O(1).',
  },
  {
    difficulty: 'Easy',
    question: 'During Extract-Min, after removing heap[0], which element temporarily replaces the root before sift-down?',
    options: ['heap[1]', 'The last element heap[size - 1]', 'Minimum of children', '0'],
    correctIndex: 1,
    explanation: 'Moving the last element to index 0 preserves the complete tree shape before restoring heap order.',
  },
  {
    difficulty: 'Medium',
    question: 'In Floyd’s Build-Heap on an array of length n, which index is the LAST non-leaf node where sift-down starts?',
    options: ['n - 1', 'floor(n / 2) - 1', '0', 'floor(log2(n))'],
    correctIndex: 1,
    explanation: 'Indices floor(n/2) .. n-1 are leaves with no children; heapify runs bottom-up from floor(n/2) - 1 down to 0.',
  },
  {
    difficulty: 'Medium',
    question: 'How many comparisons does a binary heap need in the worst case to find an arbitrary key x?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(log log n)'],
    correctIndex: 2,
    explanation: 'Unlike a BST, a heap gives no ordering between left and right subtrees, so searching an arbitrary key takes O(n).',
  },
  {
    difficulty: 'Hard',
    question: 'Why does Lazy Deletion help Priority Queues in Dijkstra or Sliding Window Median?',
    options: [
      'Deleting an arbitrary non-root key in a heap is O(n) without an index map, whereas marking stale entries and popping them when reaching the top stays O(log n)',
      'It reduces heap memory to O(1)',
      'It converts Min-Heap to Max-Heap',
      'It sorts the heap automatically',
    ],
    correctIndex: 0,
    explanation: 'Skipping outdated entries when they surface at heap[0] avoids expensive O(n) linear scans.',
  },
  {
    difficulty: 'Easy',
    question: 'Which property holds for EVERY Binary Heap?',
    options: [
      'Shape property (complete binary tree) + Heap-order property',
      'Left child < parent < right child',
      'Height is always n',
      'All leaves have equal values',
    ],
    correctIndex: 0,
    explanation: 'A binary heap combines completeness (compact array layout) with parent-child dominance.',
  },
  {
    difficulty: 'Medium',
    question: 'To implement a Max-Heap in Python’s `heapq` (which only provides a Min-Heap), the standard idiom is:',
    options: [
      'Negate numeric priorities on push and pop',
      'Call heapq.reverse()',
      'Sort the list before each heappop',
      'Use a dictionary',
    ],
    correctIndex: 0,
    explanation: 'Storing -x turns minimum-first popping into maximum-first behavior cleanly.',
  },
  {
    difficulty: 'Hard',
    question: 'Task Scheduler / Reorganize String problems greedily use a Max-Heap by frequency so that:',
    options: [
      'The most frequent remaining item is always scheduled first to prevent deadlocks/adjacent duplicates',
      'The rarest item is scheduled first',
      'Items are processed alphabetically',
      'Memory stays O(n²)',
    ],
    correctIndex: 0,
    explanation: 'Spacing out highest-frequency elements maximizes flexibility for later placements.',
  },
  {
    difficulty: 'Medium',
    question: 'In a 0-indexed heap, if a node is at index 9, what is its parent index?',
    options: ['3', '4', '5', '8'],
    correctIndex: 1,
    explanation: 'parent(9) = floor((9 - 1) / 2) = floor(8 / 2) = 4.',
  },
  {
    difficulty: 'Medium',
    question: 'Merging two binary heaps of sizes n and m into a single heap takes what optimal time using Build-Heap?',
    options: ['O(n log m)', 'O(n + m)', 'O(n · m)', 'O((n + m) log(n + m))'],
    correctIndex: 1,
    explanation: 'Concatenating both arrays and running bottom-up Build-Heap takes O(n + m).',
  },
  {
    difficulty: 'Hard',
    question: 'Compared to a Binary Heap, what advantage does a Fibonacci Heap offer for Dijkstra?',
    options: [
      'Amortized O(1) decrease-key and insert',
      'O(1) extract-min',
      'Smaller constant memory footprint in practice',
      'No pointers required',
    ],
    correctIndex: 0,
    explanation: 'Fibonacci heaps improve theoretical Dijkstra to O(E + V log V), though binary heaps often win in practice due to cache locality.',
  },
];

const HASHING_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'What are the average-case and worst-case lookup complexities of a HashMap?',
    options: [
      'Average O(1), Worst O(n)',
      'Average O(log n), Worst O(n)',
      'Average O(1), Worst O(log n)',
      'Average O(n), Worst O(n²)',
    ],
    correctIndex: 0,
    explanation: 'With a good hash function and bounded load factor, lookup is O(1); if all n keys collide into one bucket, it degrades to O(n).',
  },
  {
    difficulty: 'Easy',
    question: 'What does Load Factor α = n / m represent in a Hash Table?',
    options: [
      'Ratio of stored entries (n) to table capacity (m)',
      'Number of deletions performed',
      'Maximum key length',
      'Prime modulus used for hashing',
    ],
    correctIndex: 0,
    explanation: 'Load factor measures table fullness and determines when rehashing is triggered.',
  },
  {
    difficulty: 'Medium',
    question: 'Why are TOMBSTONE (deleted) markers required in Linear Probing instead of resetting a deleted slot to null?',
    options: [
      'Resetting to null would prematurely terminate probe chains for keys inserted later via collision',
      'Tombstones make keys sorted',
      'Null cannot be stored in Java arrays',
      'Tombstones halve the table size',
    ],
    correctIndex: 0,
    explanation: 'Search stops upon hitting null; tombstones preserve the probe chain while allowing new inserts to reuse the slot.',
  },
  {
    difficulty: 'Medium',
    question: 'What is Primary Clustering in Open Addressing with Linear Probing?',
    options: [
      'Occupied slots form long contiguous runs that grow faster and lengthen future probe chains',
      'Two different tables share memory',
      'Keys collide because all keys are equal',
      'Linked lists turn into balanced trees',
    ],
    correctIndex: 0,
    explanation: 'Any key hashing inside a contiguous block walks to its end and extends the block further.',
  },
  {
    difficulty: 'Medium',
    question: 'How does Java 8+ HashMap mitigate worst-case O(n) collision chains inside a single bucket?',
    options: [
      'Buckets exceeding 8 nodes convert from a linked list into a Red-Black Tree (when capacity >= 64)',
      'It drops colliding keys',
      'It switches to bubble sort',
      'It rejects strings longer than 16 chars',
    ],
    correctIndex: 0,
    explanation: 'Treeifying heavy buckets bounds worst-case single-bucket lookup to O(log n) instead of O(n).',
  },
  {
    difficulty: 'Easy',
    question: 'Two-Sum finds indices i, j with nums[i] + nums[j] == target in O(n) time by:',
    options: [
      'Checking whether (target - nums[i]) already exists in a HashMap of seen values',
      'Sorting and running nested loops',
      'Building a Trie',
      'Using BFS',
    ],
    correctIndex: 0,
    explanation: 'A single pass queries complements in O(1) average time.',
  },
  {
    difficulty: 'Medium',
    question: 'What happens during Rehashing when load factor exceeds the threshold (e.g., 0.75)?',
    options: [
      'Table capacity increases (~2x) and all existing keys are re-inserted using the new capacity',
      'Old keys are deleted',
      'Only new keys use the larger table',
      'Hash codes stay modulo the old capacity',
    ],
    correctIndex: 0,
    explanation: 'Because index = hash % capacity changes when capacity changes, every entry must be re-bucketed.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the fundamental Hash Contract in Java/Python between equals() and hashCode()?',
    options: [
      'If a.equals(b) is true, a.hashCode() MUST equal b.hashCode() (converse need not hold)',
      'If hash codes match, objects must be equal',
      'Hash codes must be unique per object',
      'Mutable fields should always be mutated after insertion',
    ],
    correctIndex: 0,
    explanation: 'Equal objects must land in the same bucket; unequal objects may still collide.',
  },
  {
    difficulty: 'Hard',
    question: 'Why must mutable objects like Python lists or modified keys NOT be used as HashMap/HashSet keys?',
    options: [
      'Mutating the key changes its hash code, stranding it in the wrong bucket so lookups fail',
      'Lists cannot store integers',
      'HashMaps reject objects larger than 8 bytes',
      'Mutability makes GC crash',
    ],
    correctIndex: 0,
    explanation: 'Keys must have immutable hash/equality behavior while stored inside the hash table.',
  },
  {
    difficulty: 'Medium',
    question: 'How does Subarray Sum Equals K run in O(n) using a HashMap?',
    options: [
      'Store frequencies of prefix sums seen so far and add map[currSum - K] at each index',
      'Use sliding window even with negative numbers',
      'Sort prefix sums',
      'Check all pairs of indices',
    ],
    correctIndex: 0,
    explanation: 'Counting prefixSum - K works seamlessly even when the array contains negative integers and zeros.',
  },
  {
    difficulty: 'Medium',
    question: 'Which open-addressing probing strategy eliminates primary clustering while still risking secondary clustering?',
    options: ['Linear Probing', 'Quadratic Probing', 'Separate Chaining', 'Sequential Scan'],
    correctIndex: 1,
    explanation: 'Quadratic probing jumps by c1*i + c2*i², breaking contiguous clusters, though keys with the same initial hash share probe sequences.',
  },
  {
    difficulty: 'Hard',
    question: 'How does Double Hashing resolve collisions?',
    options: [
      'Probe index = (h1(k) + i * h2(k)) % m where h2(k) != 0 gives key-dependent step sizes',
      'Store every key in two separate hash tables always',
      'Hash the value instead of the key',
      'Multiply capacity by 3 on every collision',
    ],
    correctIndex: 0,
    explanation: 'Key-dependent probe strides eliminate both primary and secondary clustering.',
  },
  {
    difficulty: 'Easy',
    question: 'What is the primary difference between a HashSet and a HashMap?',
    options: [
      'HashSet stores unique keys only; HashMap stores key → value associations',
      'HashSet preserves insertion order always; HashMap does not',
      'HashSet takes O(log n); HashMap takes O(1)',
      'HashMap allows duplicate keys',
    ],
    correctIndex: 0,
    explanation: 'Internally, HashSet is often backed by a HashMap with a dummy sentinel value.',
  },
  {
    difficulty: 'Hard',
    question: 'What problem does a Bloom Filter solve compared to a HashSet?',
    options: [
      'Space-efficient probabilistic set membership with zero false negatives and bounded false positives',
      'Exact key-value range queries',
      'Guaranteed zero collisions',
      'Sorted iteration',
    ],
    correctIndex: 0,
    explanation: 'Bit arrays with k hash functions check "definitely absent" or "possibly present" in tiny memory.',
  },
  {
    difficulty: 'Medium',
    question: 'Longest Consecutive Sequence runs in O(n) average time using a HashSet by:',
    options: [
      'Sorting the array first',
      'Only counting upward from numbers num where (num - 1) is NOT in the HashSet',
      'Running union-find in O(n²)',
      'Using a nested loop for every number',
    ],
    correctIndex: 1,
    explanation: 'Starting streaks only at sequence beginnings guarantees each element is visited at most twice overall.',
  },
  {
    difficulty: 'Medium',
    question: 'When using Separate Chaining, if the load factor is α = n/m, what is the expected unsuccessful search time?',
    options: ['O(1 + α)', 'O(log n)', 'O(m)', 'O(α²)'],
    correctIndex: 0,
    explanation: 'With uniform hashing, each bucket holds α entries on average, so scanning one bucket takes O(1 + α).',
  },
  {
    difficulty: 'Hard',
    question: 'In Rabin-Karp substring matching, why is a Rolling Hash useful?',
    options: [
      'Updating the window hash when sliding 1 character takes O(1) instead of recomputing O(m)',
      'It eliminates all hash collisions',
      'It requires no character comparisons',
      'It sorts patterns alphabetically',
    ],
    correctIndex: 0,
    explanation: 'Polynomial rolling hash drops the outgoing left char and appends the incoming right char in constant time.',
  },
  {
    difficulty: 'Medium',
    question: 'Why is a prime table capacity m often chosen when using key % m?',
    options: [
      'Keys sharing common factors (like multiples of 2 or 10) distribute evenly across buckets instead of clustering',
      'Modulo is faster on primes',
      'Primes prevent load factor from exceeding 1',
      'Non-primes cannot store strings',
    ],
    correctIndex: 0,
    explanation: 'Composite capacities amplify patterns in structured keys (e.g., memory addresses aligned by 4 or 8).',
  },
  {
    difficulty: 'Hard',
    question: 'Consistent Hashing is heavily used in distributed caches because when a node is added or removed:',
    options: [
      'Only ~K / N keys need to be remapped instead of nearly all keys',
      'All keys move to node 0',
      'Collisions drop to zero',
      'Load factor becomes infinite',
    ],
    correctIndex: 0,
    explanation: 'Mapping servers and keys onto a hash ring minimizes cache invalidation during cluster scaling.',
  },
  {
    difficulty: 'Easy',
    question: 'In Linear Probing, what MUST the load factor α stay strictly below to allow new insertions?',
    options: ['0.1', '1.0', '2.0', '5.0'],
    correctIndex: 1,
    explanation: 'Each slot in open addressing holds at most one item, so n cannot exceed m (α ≤ 1).',
  },
];

const TRIE_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'What is the time complexity of inserting or searching a word of length L in a Trie?',
    options: ['O(log N) where N is number of words', 'O(L)', 'O(N · L)', 'O(2^L)'],
    correctIndex: 1,
    explanation: 'Trie lookup steps once per character of the query word, independent of how many total words are stored.',
  },
  {
    difficulty: 'Easy',
    question: 'Why does every TrieNode store an `isEndOfWord` boolean flag?',
    options: [
      'To distinguish a complete stored word from a mere prefix of a longer word',
      'To store alphabet size',
      'To sort children lexicographically',
      'To prevent root deletion',
    ],
    correctIndex: 0,
    explanation: 'After inserting "apple", searching "app" reaches a valid node whose isEndOfWord is false.',
  },
  {
    difficulty: 'Easy',
    question: 'Which operation is a Trie uniquely optimized for compared to a standard HashSet?',
    options: [
      'O(1) arbitrary integer lookup',
      'Prefix queries (startsWith / autocomplete suggestions)',
      'Arithmetic hashing',
      'Shortest path in weighted graphs',
    ],
    correctIndex: 1,
    explanation: 'HashSet must scan all words for prefix matches, whereas a Trie walks directly to the prefix node in O(P).',
  },
  {
    difficulty: 'Medium',
    question: 'When deleting a word from a Trie, when can a character node safely be pruned from its parent?',
    options: [
      'When it is NOT the end of another word AND has zero remaining children',
      'Whenever the word ends there',
      'Always delete the entire path from root',
      'Never prune Trie nodes',
    ],
    correctIndex: 0,
    explanation: 'Nodes shared by prefixes of other stored words must remain intact; only dead leaf branches are pruned bottom-up.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the main memory trade-off of using a fixed 26-element array per TrieNode vs a HashMap<char, TrieNode>?',
    options: [
      'Fixed arrays give faster direct indexing but consume 26 pointers per node even when sparse',
      'Arrays cannot store lowercase letters',
      'HashMaps break prefix order',
      'Arrays take O(26) per character step',
    ],
    correctIndex: 0,
    explanation: 'Sparse deep Tries waste space with fixed 26-slot arrays; HashMaps or compressed Radix Trees reduce memory.',
  },
  {
    difficulty: 'Medium',
    question: 'How does a Compressed Trie (Radix Tree / Patricia Trie) save memory?',
    options: [
      'By merging chains of single-child non-terminal nodes into multi-character edge labels',
      'By storing only hashes',
      'By dropping isEndOfWord flags',
      'By limiting depth to 3',
    ],
    correctIndex: 0,
    explanation: 'Path compression collapses chains with branching factor 1 into single string-labeled edges.',
  },
  {
    difficulty: 'Hard',
    question: 'How does a Bitwise Trie find the Maximum XOR of two numbers in an array in O(32 · n) time?',
    options: [
      'Store 31..0 binary bits in a 0/1 Trie and greedily follow the opposite bit from MSB to LSB',
      'Sort numbers and take first minus last',
      'Use a 26-letter Trie on decimal digits',
      'Check all n² pairs',
    ],
    correctIndex: 0,
    explanation: 'Picking the opposite bit at the highest possible bit position maximizes the XOR sum greedily.',
  },
  {
    difficulty: 'Medium',
    question: 'How do you return autocomplete suggestions in lexicographical order from a Trie prefix node?',
    options: [
      'Run DFS visiting children in alphabetical order (a..z) collecting isEndOfWord strings',
      'Run BFS and reverse the result',
      'Hash all descendants',
      'Only inspect direct children',
    ],
    correctIndex: 0,
    explanation: 'An alphabetical DFS from the prefix node naturally emits words in sorted dictionary order.',
  },
  {
    difficulty: 'Hard',
    question: 'In "Word Search II" (finding all dictionary words in an M×N grid), why is a Trie faster than running Word Search I per word?',
    options: [
      'One grid DFS matches all dictionary prefixes simultaneously and prunes impossible paths immediately',
      'Trie converts the 2D grid into 1D',
      'Trie allows diagonal moves automatically',
      'It runs in O(1) total',
    ],
    correctIndex: 0,
    explanation: 'Sharing prefixes lets DFS backtrack the instant a grid path diverges from all dictionary words.',
  },
  {
    difficulty: 'Medium',
    question: 'To support wildcard "." matching in Search(word) (any single character), what does Trie search do upon seeing "."?',
    options: [
      'Branch recursively over all existing children of the current node',
      'Skip the character without moving down',
      'Fail immediately',
      'Only check child "a"',
    ],
    correctIndex: 0,
    explanation: 'Wildcards require exploring all active outgoing edges at that depth.',
  },
  {
    difficulty: 'Easy',
    question: 'What does the Root node of a standard character Trie represent?',
    options: ['The first letter "a"', 'The empty string ""', 'The longest word', 'null'],
    correctIndex: 1,
    explanation: 'Edges or child nodes below the empty root represent the first character of stored strings.',
  },
  {
    difficulty: 'Medium',
    question: 'To count how many stored words share a prefix P in O(|P|) time, each TrieNode should maintain:',
    options: ['prefixCount incremented on insert and decremented on delete', 'A list of all suffixes', 'A stack', 'Total tree height'],
    correctIndex: 0,
    explanation: 'Incrementing prefixCount along the insertion path lets prefix-count queries return in O(|P|).',
  },
  {
    difficulty: 'Hard',
    question: 'Aho-Corasick extends a Trie with failure links to achieve what capability?',
    options: [
      'Simultaneous multi-pattern string matching in a text in linear O(textLength + totalPatterns + matches) time',
      'O(1) arbitrary regex matching',
      'Sorting integers in O(n)',
      'Lossless video compression',
    ],
    correctIndex: 0,
    explanation: 'Failure links act like multi-pattern KMP transitions when a character mismatch occurs.',
  },
  {
    difficulty: 'Easy',
    question: 'If two words "cat" and "car" are inserted into an empty Trie, how many non-root nodes are created?',
    options: ['6', '4', '3', '5'],
    correctIndex: 1,
    explanation: '"c" and "a" are shared (2 nodes), plus "t" and "r" (2 nodes) = 4 character nodes.',
  },
  {
    difficulty: 'Medium',
    question: 'How does Longest Common Prefix of N words simplify once all words are inserted into a Trie?',
    options: [
      'Walk down from root while the current node has exactly 1 child and isEndOfWord is false',
      'Return the deepest leaf',
      'Sum all edge weights',
      'Run postorder traversal',
    ],
    correctIndex: 0,
    explanation: 'The first branch split or word termination marks the exact end of the longest common prefix.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the worst-case number of nodes in a Trie storing N strings of length L over alphabet size Σ?',
    options: ['O(N · L)', 'O(Σ^N)', 'O(N + L)', 'O(log N)'],
    correctIndex: 0,
    explanation: 'At most N * L characters exist across all strings, creating at most N * L + 1 nodes.',
  },
  {
    difficulty: 'Hard',
    question: 'What is a Ternary Search Tree (TST) compared to a standard 26-way Trie?',
    options: [
      'Each node stores 1 char and 3 pointers (left, eq, right), saving space at the cost of O(L + log Σ) search',
      'Each node holds 3 words',
      'It only stores base-3 numbers',
      'It uses O(N²) pointers per node',
    ],
    correctIndex: 0,
    explanation: 'TST combines BST space efficiency on characters with Trie prefix matching.',
  },
  {
    difficulty: 'Easy',
    question: 'If a Trie contains {"go", "goal", "gone"}, what does startsWith("goa") return?',
    options: ['true', 'false', 'Throws KeyError', 'Returns "go"'],
    correctIndex: 0,
    explanation: 'The path g → o → a exists in the Trie because "goal" shares prefix "goa".',
  },
  {
    difficulty: 'Medium',
    question: 'Why does inserting a duplicate word into a Trie normally NOT allocate new nodes?',
    options: [
      'All character nodes already exist; it only ensures isEndOfWord = true at the final node',
      'Duplicates are appended as extra leaves',
      'Trie rejects duplicates with an error',
      'Duplicates create a second root',
    ],
    correctIndex: 0,
    explanation: 'Tries naturally deduplicate identical character paths.',
  },
  {
    difficulty: 'Hard',
    question: 'When pruning a Trie during Word Search II after finding a word, why remove leaf nodes or decrement child counters?',
    options: [
      'Once a branch has no remaining unfound words, pruning prevents future DFS calls from revisiting dead branches',
      'It speeds up hash collisions',
      'It converts the Trie into a Min-Heap',
      'It increases grid dimensions',
    ],
    correctIndex: 0,
    explanation: 'Incremental pruning drastically reduces repeated backtracking work on dense grids.',
  },
];

const RECURSION_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'What are the two mandatory components of every terminating recursive function?',
    options: [
      'Base case(s) and recursive step progressing toward a base case',
      'A while loop and a global variable',
      'A hash table and a queue',
      'Two return statements of different types',
    ],
    correctIndex: 0,
    explanation: 'Without a reachable base case, recursion recurses indefinitely until a StackOverflowError occurs.',
  },
  {
    difficulty: 'Easy',
    question: 'What memory region stores active recursive function invocations?',
    options: ['Heap Memory', 'Call Stack', 'Static Data Segment', 'Disk Swap'],
    correctIndex: 1,
    explanation: 'Each call pushes a stack frame holding parameters, local state, and return address.',
  },
  {
    difficulty: 'Medium',
    question: 'What characterizes Backtracking compared to plain brute-force recursion?',
    options: [
      'Building candidates incrementally and pruning/undoing choices as soon as constraints fail',
      'Sorting all answers afterward',
      'Using BFS instead of DFS',
      'Avoiding base cases',
    ],
    correctIndex: 0,
    explanation: 'Backtracking explores a state-space tree via choose → explore → unchoose and prunes invalid subtrees early.',
  },
  {
    difficulty: 'Medium',
    question: 'In the N-Queens problem, placing queens row by row guarantees row uniqueness. Which checks remain?',
    options: [
      'Column conflict + main diagonal (r - c) + anti-diagonal (r + c)',
      'Only column conflict',
      'Only adjacent cell conflict',
      'Row parity only',
    ],
    correctIndex: 0,
    explanation: 'Using three O(1) sets/arrays for col, (r - c), and (r + c) validates queen safety in O(1) per cell.',
  },
  {
    difficulty: 'Easy',
    question: 'How many total subsets (Power Set) does a set of n distinct elements have?',
    options: ['n!', '2^n', 'n²', 'n(n+1)/2'],
    correctIndex: 1,
    explanation: 'Each element independently has 2 choices (include or exclude), yielding 2^n subsets.',
  },
  {
    difficulty: 'Easy',
    question: 'How many permutations exist for n distinct elements?',
    options: ['2^n', 'n!', 'n²', 'n log n'],
    correctIndex: 1,
    explanation: 'There are n choices for position 0, n-1 for position 1, ..., giving n! arrangements.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the auxiliary call-stack space complexity of recursive Subsets / Permutations on n elements?',
    options: ['O(1)', 'O(n)', 'O(2^n)', 'O(n!)'],
    correctIndex: 1,
    explanation: 'Call-stack depth equals the recursion tree height n (excluding output storage).',
  },
  {
    difficulty: 'Medium',
    question: 'When generating Subsets II or Permutations II with duplicate elements, how do we prevent duplicate results?',
    options: [
      'Sort first and skip consecutive duplicates at the same recursion level (if i > start && nums[i] == nums[i-1])',
      'Reverse the array',
      'Only allow even numbers',
      'Remove the base case',
    ],
    correctIndex: 0,
    explanation: 'Skipping identical siblings at the same depth avoids exploring isomorphic subtrees.',
  },
  {
    difficulty: 'Hard',
    question: 'In Combinations vs Permutations backtracking, why does Combinations pass `start = i + 1` whereas Permutations loops from 0 with a `used[]` array?',
    options: [
      'Combinations treat [1,2] and [2,1] as identical so earlier elements are never revisited; Permutations care about order',
      'Permutations cannot contain unique numbers',
      'start = i + 1 is only for strings',
      'used[] makes combinations faster',
    ],
    correctIndex: 0,
    explanation: 'Monotonically advancing the start index enforces canonical ascending order and avoids order duplicates.',
  },
  {
    difficulty: 'Medium',
    question: 'Naive recursive Fibonacci `fib(n) = fib(n-1) + fib(n-2)` runs in roughly what time complexity?',
    options: ['O(n)', 'O(n²)', 'O(2^n) (specifically Θ(φ^n))', 'O(log n)'],
    correctIndex: 2,
    explanation: 'Recomputing overlapping subproblems produces an exponential recursion tree of ~1.618^n calls.',
  },
  {
    difficulty: 'Medium',
    question: 'How fast does Binary Exponentiation `pow(x, n)` compute x^n recursively?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    correctIndex: 1,
    explanation: 'Squaring x^(n/2) halves the exponent on every recursive step.',
  },
  {
    difficulty: 'Hard',
    question: 'What is the minimum number of moves required to solve Tower of Hanoi with n disks?',
    options: ['2n - 1', 'n²', '2^n - 1', 'n!'],
    correctIndex: 2,
    explanation: 'T(n) = 2T(n - 1) + 1 solves directly to 2^n - 1.',
  },
  {
    difficulty: 'Medium',
    question: 'In a recursive tree traversal or backtracking DFS, why must shared mutable state (like `path.pop()`) be restored before returning?',
    options: [
      'So sibling branches start with the clean parent state rather than leftover items from the previous branch',
      'To free memory faster for the OS',
      'Because arrays cannot exceed length 5',
      'Otherwise the base case never triggers',
    ],
    correctIndex: 0,
    explanation: 'Mutating one path list across branches requires popping after recursion returns (the unchoose step).',
  },
  {
    difficulty: 'Hard',
    question: 'In Sudoku Solver backtracking, choosing the empty cell with the FEWEST valid candidates first (MRV heuristic) achieves:',
    options: [
      'Dramatically smaller search trees by failing fast on constrained cells',
      'O(1) worst-case runtime',
      'Zero backtracking ever',
      'Higher call stack depth',
    ],
    correctIndex: 0,
    explanation: 'Minimum Remaining Values (MRV) prunes invalid branches near the top of the search tree.',
  },
  {
    difficulty: 'Medium',
    question: 'What is Tail Recursion?',
    options: [
      'A recursive call that is the final action performed by the function with no pending work afterward',
      'Recursion that processes only the last array index',
      'Two mutually recursive functions',
      'Recursion using a queue',
    ],
    correctIndex: 0,
    explanation: 'Compilers supporting Tail Call Optimization can reuse the current stack frame instead of allocating a new one.',
  },
  {
    difficulty: 'Easy',
    question: 'How many solutions exist for the 4-Queens problem on a 4×4 chessboard?',
    options: ['0', '1', '2', '4'],
    correctIndex: 2,
    explanation: 'The 4×4 board admits exactly 2 distinct placements (mirror images of each other).',
  },
  {
    difficulty: 'Medium',
    question: 'How many solutions exist for the 3-Queens problem on a 3×3 chessboard?',
    options: ['0', '1', '2', '3'],
    correctIndex: 0,
    explanation: 'It is mathematically impossible to place 3 mutually non-attacking queens on a 3×3 board.',
  },
  {
    difficulty: 'Hard',
    question: 'In Generate Parentheses(n), when is it valid to append a closing ")"?',
    options: [
      'Whenever closeCount < openCount',
      'Whenever closeCount < n',
      'Whenever openCount == n',
      'At any step',
    ],
    correctIndex: 0,
    explanation: 'Keeping closeCount <= openCount guarantees every prefix remains balanced.',
  },
  {
    difficulty: 'Medium',
    question: 'By the Master Theorem, T(n) = 2T(n/2) + O(n) solves to:',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    correctIndex: 1,
    explanation: 'log_2(2) = 1 matches f(n) = Θ(n^1), placing it in Master Theorem Case 2: Θ(n log n).',
  },
  {
    difficulty: 'Hard',
    question: 'Word Break solved purely by backtracking without memoization has worst-case complexity:',
    options: ['O(n²)', 'O(n)', 'O(2^n)', 'O(n log n)'],
    correctIndex: 2,
    explanation: 'Repeatedly splitting overlapping prefixes like "aaaa...ab" creates exponential redundant branches unless memoized.',
  },
];

const DP_GREEDY_CONCEPTS: RawConceptMcq[] = [
  {
    difficulty: 'Easy',
    question: 'Which two properties must a problem exhibit to be solved cleanly by Dynamic Programming?',
    options: [
      'Optimal Substructure and Overlapping Subproblems',
      'Sorted input and unique keys',
      'Negative cycles and DAG structure',
      'Greedy choice and random pivots',
    ],
    correctIndex: 0,
    explanation: 'Optimal substructure combines sub-solutions; overlapping subproblems justify caching (memoization/tabulation).',
  },
  {
    difficulty: 'Easy',
    question: 'How do Top-Down Memoization and Bottom-Up Tabulation differ?',
    options: [
      'Top-Down recurses with a cache; Bottom-Up fills a DP table iteratively from base cases',
      'Top-Down cannot solve 2D problems',
      'Bottom-Up is always exponential',
      'Memoization requires no base case',
    ],
    correctIndex: 0,
    explanation: 'Both compute identical states in similar asymptotic time, though tabulation avoids recursion-stack overhead.',
  },
  {
    difficulty: 'Medium',
    question: 'In 0/1 Knapsack (each item used at most once), why can Greedy by value/weight ratio FAIL?',
    options: [
      'Whole items cannot be split, so picking a high-ratio small item may block a fuller higher-value combination',
      'Fractions are always worse',
      'Weights cannot be sorted',
      'DP takes O(1) space',
    ],
    correctIndex: 0,
    explanation: 'Greedy works for Fractional Knapsack, whereas 0/1 Knapsack requires DP (or exponential search).',
  },
  {
    difficulty: 'Medium',
    question: 'When compressing 0/1 Knapsack to a 1D array `dp[w]`, why must capacity `w` loop BACKWARDS from W down to wt[i]?',
    options: [
      'To ensure each item is used at most once instead of reusing already-updated dp[w - wt[i]] from the same iteration',
      'Because arrays are faster in reverse',
      'To turn 0/1 Knapsack into Unbounded Knapsack',
      'To avoid index 0',
    ],
    correctIndex: 0,
    explanation: 'Looping forward lets an item build on itself multiple times (Unbounded Knapsack); looping backward reads the previous row.',
  },
  {
    difficulty: 'Easy',
    question: 'In Activity Selection (maximize non-overlapping intervals), which greedy sorting criterion is provably optimal?',
    options: [
      'Earliest start time',
      'Shortest duration',
      'Earliest finish (end) time',
      'Latest finish time',
    ],
    correctIndex: 2,
    explanation: 'Finishing as early as possible leaves maximum remaining time for subsequent activities.',
  },
  {
    difficulty: 'Medium',
    question: 'What is the state transition for Longest Common Subsequence (LCS) when text1[i-1] == text2[j-1]?',
    options: [
      'dp[i][j] = 1 + dp[i-1][j-1]',
      'dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
      'dp[i][j] = dp[i-1][j-1]',
      'dp[i][j] = i + j',
    ],
    correctIndex: 0,
    explanation: 'Matching characters extend the optimal subsequence of prefixes [0..i-2] and [0..j-2] by 1.',
  },
  {
    difficulty: 'Medium',
    question: 'What does Huffman Coding build greedily?',
    options: [
      'An optimal prefix-free binary tree minimizing total encoded bit length by merging lowest frequencies first',
      'A sorted array of ASCII values',
      'A balanced BST of equal-length codes',
      'A minimum spanning tree of words',
    ],
    correctIndex: 0,
    explanation: 'Frequent characters receive shorter bit codes near the root while rare characters sit deeper.',
  },
  {
    difficulty: 'Medium',
    question: 'Why does a greedy coin change strategy (largest coin first) FAIL for coin denominations [1, 3, 4] making amount 6?',
    options: [
      'Greedy picks 4 + 1 + 1 (3 coins), whereas optimal DP finds 3 + 3 (2 coins)',
      'Because 1 cannot divide 6',
      'Greedy only works when coins are even',
      'Because 6 is prime',
    ],
    correctIndex: 0,
    explanation: 'Non-canonical coin systems violate the greedy-choice property and require DP.',
  },
  {
    difficulty: 'Hard',
    question: 'How can Longest Increasing Subsequence (LIS) be optimized from O(n²) DP down to O(n log n)?',
    options: [
      'Maintain a `tails` array of smallest ending values per length and update it via Binary Search',
      'Use a 3D DP table',
      'Sort the input array first',
      'Run Bellman-Ford',
    ],
    correctIndex: 0,
    explanation: 'Binary searching the strictly increasing tails array finds each element’s insertion position in O(log n).',
  },
  {
    difficulty: 'Medium',
    question: 'In Edit Distance (Levenshtein), the 3 operations when word1[i-1] != word2[j-1] correspond to which DP neighbors?',
    options: [
      'Replace (dp[i-1][j-1]), Delete (dp[i-1][j]), Insert (dp[i][j-1])',
      'Only dp[i-1][j-1]',
      'dp[i+1][j] and dp[i][j+1]',
      'dp[0][j] + dp[i][0]',
    ],
    correctIndex: 0,
    explanation: '1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1]) captures substitution, deletion, and insertion.',
  },
  {
    difficulty: 'Easy',
    question: 'How much space is needed to compute the n-th Fibonacci number iteratively with DP?',
    options: ['O(n²)', 'O(n)', 'O(1) using two rolling variables', 'O(log n)'],
    correctIndex: 2,
    explanation: 'Since fib(i) depends only on fib(i-1) and fib(i-2), two variables suffice.',
  },
  {
    difficulty: 'Medium',
    question: 'In Jump Game II (minimum jumps to reach end), the O(n) Greedy solution works by:',
    options: [
      'Tracking current jump boundary `end` and `farthest` reachable; incrementing jumps whenever index hits `end`',
      'Always jumping 1 step',
      'Picking the smallest jump possible',
      'Running Dijkstra on O(n²) edges',
    ],
    correctIndex: 0,
    explanation: 'This implicit BFS advances level-by-level across reachable index intervals in linear time.',
  },
  {
    difficulty: 'Hard',
    question: 'Matrix Chain Multiplication belongs to which DP family?',
    options: ['Linear 1D DP', 'Interval DP (subproblems dp[i][j] over subarray [i..j])', 'Bitmask DP', 'Digit DP'],
    correctIndex: 1,
    explanation: 'Interval DP iterates over chain lengths L = 2..n and split points k inside [i..j].',
  },
  {
    difficulty: 'Medium',
    question: 'Minimum Platforms / Meeting Rooms II solves max overlapping intervals in O(n log n) by:',
    options: [
      'Sorting start and end times separately (or using a Min-Heap of end times)',
      'Using Fractional Knapsack',
      'Always picking earliest end only',
      'Hashing timestamps',
    ],
    correctIndex: 0,
    explanation: 'Counting concurrent active intervals across sorted arrival/departure events gives peak overlap.',
  },
  {
    difficulty: 'Hard',
    question: 'What is Bitmask DP typically used for?',
    options: [
      'Tracking visited subsets of small N (N ≤ 20) inside an integer bitmask, e.g., Traveling Salesperson Problem',
      'Sorting billion-element arrays',
      'Balancing AVL trees',
      'Compressing floating-point weights',
    ],
    correctIndex: 0,
    explanation: 'Each bit i in an integer mask [0..(1<<N)-1] encodes subset membership in O(1).',
  },
  {
    difficulty: 'Medium',
    question: 'House Robber DP recurrence at index i is:',
    options: [
      'dp[i] = max(dp[i-1], nums[i] + dp[i-2])',
      'dp[i] = nums[i] + dp[i-1]',
      'dp[i] = min(dp[i-1], dp[i-2])',
      'dp[i] = nums[i] * dp[i-2]',
    ],
    correctIndex: 0,
    explanation: 'At each house you either skip it (keep dp[i-1]) or rob it and add best from i-2.',
  },
  {
    difficulty: 'Easy',
    question: 'Fractional Knapsack runs in O(n log n) time because:',
    options: [
      'Items are sorted descending by value/weight ratio and greedily filled into remaining capacity',
      'It evaluates 2^n subsets',
      'It fills a 2D table of size n × W',
      'It uses Floyd-Warshall',
    ],
    correctIndex: 0,
    explanation: 'Sorting takes O(n log n), followed by a single O(n) greedy fill.',
  },
  {
    difficulty: 'Medium',
    question: 'Coin Change II (number of combinations to form amount, order irrelevant) vs Coin Change I (min coins): why do combinations iterate coins in the OUTER loop?',
    options: [
      'Processing one coin denomination at a time enforces canonical coin order so [1,2] and [2,1] are not double-counted',
      'It reduces space to O(1)',
      'Coins must be prime',
      'Amount is subtracted randomly',
    ],
    correctIndex: 0,
    explanation: 'Coins outer + amount inner counts combinations; amount outer + coins inner counts ordered permutations.',
  },
  {
    difficulty: 'Hard',
    question: 'Space complexity of standard 2D LCS DP can be reduced from O(m·n) to what when only the length is required?',
    options: ['O(1)', 'O(min(m, n))', 'O(m · n)', 'O(log m)'],
    correctIndex: 1,
    explanation: 'Each row depends only on the current and previous row, allowing two 1D arrays of size min(m, n).',
  },
  {
    difficulty: 'Medium',
    question: 'Partition Equal Subset Sum reduces directly to which classic DP problem?',
    options: [
      'Subset Sum for target = totalSum / 2 (when totalSum is even)',
      'Fractional Knapsack',
      'Dijkstra Shortest Path',
      'Huffman Coding',
    ],
    correctIndex: 0,
    explanation: 'If totalSum is odd, partition is impossible; otherwise finding one subset summing to totalSum/2 suffices.',
  },
];

/* ==================== DETERMINISTIC TRACE GENERATORS (80 per topic = 100 total) ==================== */

function makeArrayTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Address calculation (10)
  for (let i = 0; i < 10; i++) {
    const base = 1000 + i * 200;
    const elemSize = i % 2 === 0 ? 4 : 8;
    const idx = 5 + i * 3;
    const ans = base + idx * elemSize;
    const opt = numericOptions(ans, [elemSize, -elemSize, idx], i);
    out.push({
      difficulty: 'Easy',
      question: `An array starts at memory address ${base} with ${elemSize}-byte elements. What is the address of index ${idx}?`,
      ...opt,
      explanation: `Address = ${base} + ${idx} × ${elemSize} = ${ans}.`,
    });
  }
  // 2. Binary Search mid iterations / max comparisons (10)
  for (let i = 0; i < 10; i++) {
    const n = [15, 31, 63, 127, 255, 511, 1023, 2047, 4095, 8191][i];
    const maxComps = Math.floor(Math.log2(n)) + 1;
    const opt = numericOptions(maxComps, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `What is the maximum number of mid-element comparisons Binary Search performs on a sorted array of ${n} elements?`,
      ...opt,
      explanation: `floor(log2(${n})) + 1 = ${maxComps} comparisons in the worst case.`,
    });
  }
  // 3. Binary search first mid index (10)
  for (let i = 0; i < 10; i++) {
    const low = i * 2;
    const high = low + 11 + i * 3;
    const mid = low + Math.floor((high - low) / 2);
    const opt = numericOptions(mid, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `In Binary Search, if low = ${low} and high = ${high}, what is low + floor((high - low) / 2)?`,
      ...opt,
      explanation: `${low} + floor((${high} - ${low}) / 2) = ${mid}.`,
    });
  }
  // 4. Bubble Sort worst-case comparisons (10)
  for (let i = 0; i < 10; i++) {
    const n = 5 + i;
    const comps = (n * (n - 1)) / 2;
    const opt = numericOptions(comps, [n, -n + 1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `Without early exit, how many element comparisons does Bubble Sort perform on an array of length ${n}?`,
      ...opt,
      explanation: `Total comparisons = n(n - 1)/2 = ${n} × ${n - 1} / 2 = ${comps}.`,
    });
  }
  // 5. Prefix Sum range query (10)
  for (let i = 0; i < 10; i++) {
    const arr = [2 + i, 5, 3 + (i % 4), 7, 1 + (i % 3), 6, 4];
    const l = 1 + (i % 2);
    const r = 4 + (i % 3);
    let sum = 0;
    for (let k = l; k <= r; k++) sum += arr[k];
    const opt = numericOptions(sum, [3, -2, 5], i);
    out.push({
      difficulty: 'Easy',
      question: `Given array [${arr.join(', ')}], what is the subarray sum from index ${l} to ${r} inclusive?`,
      ...opt,
      explanation: `Summing indices ${l}..${r} gives ${arr.slice(l, r + 1).join(' + ')} = ${sum}.`,
    });
  }
  // 6. Kadane's Max Subarray trace (10)
  for (let i = 0; i < 10; i++) {
    const arr = [-2, 3 + i, -1, 4 + (i % 3), -8, 2 + i, 1];
    let cur = arr[0];
    let best = arr[0];
    for (let k = 1; k < arr.length; k++) {
      cur = Math.max(arr[k], cur + arr[k]);
      best = Math.max(best, cur);
    }
    const opt = numericOptions(best, [2, -2, 4], i);
    out.push({
      difficulty: 'Medium',
      question: `What is the Maximum Subarray Sum for [${arr.join(', ')}]?`,
      ...opt,
      explanation: `Kadane’s scan finds maximum contiguous sum ${best}.`,
    });
  }
  // 7. Array Insert shifts count (10)
  for (let i = 0; i < 10; i++) {
    const n = 10 + i * 2;
    const insertIdx = 2 + i;
    const shifts = n - insertIdx;
    const opt = numericOptions(shifts, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `An array currently holds ${n} elements (indices 0..${n - 1}). Inserting a new value at index ${insertIdx} shifts how many existing elements right?`,
      ...opt,
      explanation: `Elements at indices ${insertIdx}..${n - 1} shift right: ${n} - ${insertIdx} = ${shifts} shifts.`,
    });
  }
  // 8. Inversion count in small array (10)
  for (let i = 0; i < 10; i++) {
    const arr = [6 + (i % 3), 2 + (i % 2), 8 - (i % 4), 1, 5];
    let inv = 0;
    for (let a = 0; a < arr.length; a++) {
      for (let b = a + 1; b < arr.length; b++) {
        if (arr[a] > arr[b]) inv++;
      }
    }
    const opt = numericOptions(inv, [1, -1, 2], i);
    out.push({
      difficulty: 'Hard',
      question: `How many inversions (pairs i < j with a[i] > a[j]) exist in [${arr.join(', ')}]?`,
      ...opt,
      explanation: `Counting all out-of-order pairs i < j yields ${inv} inversions.`,
    });
  }
  return out;
}

function makeStackQueueTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Stack sequence result (10)
  for (let i = 0; i < 10; i++) {
    const a = 4 + i;
    const b = 9 + i;
    const c = 15 + i;
    const topAfter = b + 2;
    const ops = `push(${a}), push(${b}), pop(), push(${c}), push(${topAfter}), pop(), peek()`;
    const opt = numericOptions(c, [a, topAfter - c || 3, -2], i);
    out.push({
      difficulty: 'Easy',
      question: `Starting with an empty Stack, what does ${ops} return?`,
      ...opt,
      explanation: `After popping ${b}, pushing ${c}, pushing and popping ${topAfter}, the top element is ${c}.`,
    });
  }
  // 2. Postfix evaluation (10)
  for (let i = 0; i < 10; i++) {
    const x = 2 + (i % 5);
    const y = 3 + (i % 4);
    const z = 4 + (i % 3);
    const w = 1 + (i % 2);
    const ans = (x + y) * z - w;
    const opt = numericOptions(ans, [w + 2, -3, x], i);
    out.push({
      difficulty: 'Medium',
      question: `Evaluate the Postfix (RPN) expression: "${x} ${y} + ${z} * ${w} -"`,
      ...opt,
      explanation: `(${x} + ${y}) = ${x + y}; * ${z} = ${(x + y) * z}; - ${w} = ${ans}.`,
    });
  }
  // 3. Circular queue index wrap (10)
  for (let i = 0; i < 10; i++) {
    const cap = 6 + (i % 5);
    const rear = cap - 2 + (i % 2);
    const enqCount = 2 + (i % 3);
    const nextRear = (rear + enqCount) % cap;
    const opt = numericOptions(nextRear, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `A circular queue of capacity ${cap} has rear = ${rear}. After ${enqCount} successful enqueues, what is the new rear index?`,
      ...opt,
      explanation: `(${rear} + ${enqCount}) % ${cap} = ${nextRear}.`,
    });
  }
  // 4. Circular queue element count (10)
  for (let i = 0; i < 10; i++) {
    const cap = 8 + (i % 4);
    const front = 5 + (i % 3);
    const rear = (front + 3 + (i % 4)) % cap;
    const count = ((rear - front + cap) % cap) + 1;
    const opt = numericOptions(count, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `In a non-empty circular array queue of capacity ${cap} (inclusive front/rear), front = ${front} and rear = ${rear}. How many elements are stored?`,
      ...opt,
      explanation: `((${rear} - ${front} + ${cap}) % ${cap}) + 1 = ${count} elements.`,
    });
  }
  // 5. Queue sequence trace (10)
  for (let i = 0; i < 10; i++) {
    const a = 10 + i;
    const b = 20 + i;
    const c = 30 + i;
    const d = 40 + i;
    const frontVal = c;
    const opt = numericOptions(frontVal, [-10, 10, 5], i);
    out.push({
      difficulty: 'Easy',
      question: `On an empty Queue: enqueue(${a}), enqueue(${b}), dequeue(), enqueue(${c}), dequeue(), enqueue(${d}). What is at FRONT now?`,
      ...opt,
      explanation: `The two dequeues remove ${a} and ${b}, leaving ${c} at FRONT.`,
    });
  }
  // 6. Sliding window max sum (10)
  for (let i = 0; i < 10; i++) {
    const arr = [2 + i, 5, 1, 7 + (i % 3), 3, 6 + (i % 2)];
    const k = 3;
    let cur = arr[0] + arr[1] + arr[2];
    let best = cur;
    for (let j = k; j < arr.length; j++) {
      cur += arr[j] - arr[j - k];
      if (cur > best) best = cur;
    }
    const opt = numericOptions(best, [2, -2, 4], i);
    out.push({
      difficulty: 'Easy',
      question: `What is the maximum sum of any contiguous subarray of size ${k} in [${arr.join(', ')}]?`,
      ...opt,
      explanation: `Sliding a window of width ${k} yields maximum sum ${best}.`,
    });
  }
  // 7. Next Greater Element count / trace (10)
  for (let i = 0; i < 10; i++) {
    const arr = [3 + i, 1, 4 + i, 2, 7 + i];
    const targetIdx = 1; // 1 -> next greater is 4+i
    const ans = arr[2];
    const opt = numericOptions(ans, [arr[4] - ans, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `For array [${arr.join(', ')}], what is the Next Greater Element to the right of index ${targetIdx} (value ${arr[targetIdx]})?`,
      ...opt,
      explanation: `Scanning right from index ${targetIdx}, the first value > ${arr[targetIdx]} is ${ans}.`,
    });
  }
  // 8. Balanced parenthesis min additions (10)
  for (let i = 0; i < 10; i++) {
    const patterns = [
      { s: '(()))', ans: 1 },
      { s: '((()', ans: 2 },
      { s: ')))(((', ans: 6 },
      { s: '()())(', ans: 2 },
      { s: '((())', ans: 1 },
      { s: '))(()', ans: 3 },
      { s: '(()))(', ans: 2 },
      { s: '(((()', ans: 3 },
      { s: '))))', ans: 4 },
      { s: '(()())', ans: 0 },
    ];
    const item = patterns[i];
    const opt = numericOptions(item.ans, [1, 2, 3], i);
    out.push({
      difficulty: 'Medium',
      question: `What is the minimum number of parentheses to insert to make "${item.s}" valid?`,
      ...opt,
      explanation: `Tracking unmatched '(' and ')' counts requires ${item.ans} insertions.`,
    });
  }
  return out;
}

function makeLinkedListTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Traversal steps to index k (10)
  for (let i = 0; i < 10; i++) {
    const n = 12 + i;
    const k = 3 + i;
    const opt = numericOptions(k, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `Starting from head (index 0) in a ${n}-node singly linked list, how many .next pointer hops reach index ${k}?`,
      ...opt,
      explanation: `Advancing from index 0 to index ${k} follows exactly ${k} .next pointers.`,
    });
  }
  // 2. Middle node index with fast/slow (10)
  for (let i = 0; i < 10; i++) {
    const n = 5 + i;
    const midIdx = Math.floor(n / 2);
    const opt = numericOptions(midIdx, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `In a 0-indexed singly linked list of ${n} nodes, slow moves 1 step and fast moves 2 steps while (fast != null && fast.next != null). At which 0-based index does slow stop?`,
      ...opt,
      explanation: `Stopping condition puts slow at floor(${n} / 2) = ${midIdx}.`,
    });
  }
  // 3. Nth node from end (10)
  for (let i = 0; i < 10; i++) {
    const vals = [10 + i, 20 + i, 30 + i, 40 + i, 50 + i, 60 + i];
    const k = 1 + (i % 4);
    const ans = vals[vals.length - k];
    const opt = numericOptions(ans, [10, -10, 5], i);
    out.push({
      difficulty: 'Medium',
      question: `In the linked list [${vals.join(' -> ')}], what is the value of the ${k}-th node from the end (1-indexed)?`,
      ...opt,
      explanation: `Counting ${k} positions back from the tail ${vals[vals.length - 1]} gives ${ans}.`,
    });
  }
  // 4. Reverse sublist result (10)
  for (let i = 0; i < 10; i++) {
    const vals = [1 + i, 2 + i, 3 + i, 4 + i, 5 + i];
    const headAfter = vals[vals.length - 1];
    const opt = numericOptions(headAfter, [-1, -2, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `After reversing the singly linked list [${vals.join(' -> ')}], what is the value at head.next (second node)?`,
      ...opt,
      explanation: `Reversed list starts with ${vals[4]} -> ${vals[3]}, so head.next.val = ${vals[3]}.`,
    });
    // Fix explanation/answer alignment:
    const secondNode = vals[3];
    const fixedOpt = numericOptions(secondNode, [1, -1, -2], i);
    out[out.length - 1] = {
      difficulty: 'Easy',
      question: `After reversing the singly linked list [${vals.join(' -> ')}], what is the value at head.next (second node)?`,
      ...fixedOpt,
      explanation: `Reversed list is [${[...vals].reverse().join(' -> ')}], so the second node is ${secondNode}.`,
    };
  }
  // 5. Doubly linked list pointer updates on middle insert (10)
  for (let i = 0; i < 10; i++) {
    const n = 4 + i;
    const opt = numericOptions(4, [1, -2, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `Inserting a new node between two existing nodes A and B in a Doubly Linked List of ${n} nodes requires updating how many prev/next links?`,
      ...opt,
      explanation: `Four links update: new.prev = A, new.next = B, A.next = new, and B.prev = new.`,
    });
  }
  // 6. Add Two Numbers reversed linked list (10)
  for (let i = 0; i < 10; i++) {
    const d1 = 4 + (i % 5);
    const d2 = 7 + (i % 3);
    const s = d1 + d2;
    const carry = Math.floor(s / 10);
    const digit = s % 10;
    const opt = numericOptions(digit, [1, 2, 3], i);
    out.push({
      difficulty: 'Medium',
      question: `When adding reversed digit linked lists whose least-significant nodes are ${d1} and ${d2} (carry-in 0), what digit is stored in the first output node (with carry-out ${carry})?`,
      ...opt,
      explanation: `${d1} + ${d2} = ${s}, leaving digit ${digit} and carry ${carry}.`,
    });
  }
  // 7. Cycle entry trace (10)
  for (let i = 0; i < 10; i++) {
    const tailLen = 2 + (i % 4);
    const cycleLen = 3 + (i % 5);
    const totalNodes = tailLen + cycleLen;
    const opt = numericOptions(tailLen, [1, 2, -1], i);
    out.push({
      difficulty: 'Hard',
      question: `A linked list has ${totalNodes} distinct nodes: a non-cyclic prefix before the cycle of length ${cycleLen}. How many edges from head lead to the cycle entry node?`,
      ...opt,
      explanation: `Prefix length is ${totalNodes} - ${cycleLen} = ${tailLen} edges from head.`,
    });
  }
  // 8. LRU Cache eviction (10)
  for (let i = 0; i < 10; i++) {
    const k1 = 10 + i;
    const k2 = 20 + i;
    const k3 = 30 + i;
    const opt = numericOptions(k2, [-10, 10, 5], i);
    out.push({
      difficulty: 'Hard',
      question: `An LRU Cache of capacity 2 executes: put(${k1},1), put(${k2},2), get(${k1}), put(${k3},3). Which key gets evicted?`,
      ...opt,
      explanation: `get(${k1}) promotes ${k1} to Most Recently Used, leaving ${k2} as Least Recently Used when ${k3} arrives.`,
    });
  }
  return out;
}

function makeTreesTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Max nodes in binary tree of height h (10)
  for (let i = 0; i < 10; i++) {
    const h = i + 1;
    const maxNodes = Math.pow(2, h + 1) - 1;
    const opt = numericOptions(maxNodes, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `What is the maximum number of nodes in a binary tree of height ${h} (where a single root has height 0)?`,
      ...opt,
      explanation: `2^(${h} + 1) - 1 = ${maxNodes} nodes.`,
    });
  }
  // 2. Min nodes in BST vs max leaves (10)
  for (let i = 0; i < 10; i++) {
    const internal = 4 + i * 2;
    const leaves = internal + 1;
    const opt = numericOptions(leaves, [-1, 2, 1], i);
    out.push({
      difficulty: 'Easy',
      question: `A full binary tree (every internal node has 2 children) contains ${internal} internal nodes. How many leaf nodes does it have?`,
      ...opt,
      explanation: `In any full binary tree, leaves = internal + 1 = ${internal} + 1 = ${leaves}.`,
    });
  }
  // 3. BST Inorder element at position k (10)
  for (let i = 0; i < 10; i++) {
    const nums = [15 + i, 8 + i, 22 + i, 4 + i, 12 + i, 19 + i, 27 + i];
    const sorted = [...nums].sort((a, b) => a - b);
    const k = 2 + (i % 4);
    const ans = sorted[k - 1];
    const opt = numericOptions(ans, [3, -2, 5], i);
    out.push({
      difficulty: 'Easy',
      question: `A BST stores the keys {${nums.join(', ')}}. What is the ${k}-th smallest key visited by Inorder traversal?`,
      ...opt,
      explanation: `Inorder visits sorted keys [${sorted.join(', ')}]; the ${k}-th smallest is ${ans}.`,
    });
  }
  // 4. BST insert search depth (10)
  for (let i = 0; i < 10; i++) {
    const root = 50 + i;
    const left = 30 + i;
    const right = 70 + i;
    const val = 35 + i;
    const opt = rotateOptions(
      `${root} -> ${left} -> right child (${val})`,
      [
        `${root} -> ${right} -> left child (${val})`,
        `${root} -> ${left} -> left child (${val})`,
        `${val} becomes the new root`,
      ],
      i,
    );
    out.push({
      difficulty: 'Easy',
      question: `Starting from a BST with root ${root}, left child ${left}, right child ${right}, where is ${val} inserted?`,
      ...opt,
      explanation: `${val} < ${root} goes left to ${left}, then ${val} > ${left} places it as the right child of ${left}.`,
    });
  }
  // 5. Catalan number / distinct BSTs (10)
  const catalans = [1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862];
  for (let i = 0; i < 10; i++) {
    const n = i + 1;
    const ans = catalans[n] ?? 1;
    const opt = numericOptions(ans, [1, 2, 4], i);
    out.push({
      difficulty: 'Hard',
      question: `How many structurally unique Binary Search Trees can store the keys 1..${n}?`,
      ...opt,
      explanation: `The Catalan number C(${n}) = (2n)! / ((n+1)! n!) = ${ans}.`,
    });
  }
  // 6. Height-balanced binary tree min height (10)
  for (let i = 0; i < 10; i++) {
    const n = 8 + i * 7;
    const minH = Math.floor(Math.log2(n));
    const opt = numericOptions(minH, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `What is the minimum possible height (root at height 0) of a binary tree with ${n} nodes?`,
      ...opt,
      explanation: `floor(log2(${n})) = ${minH}.`,
    });
  }
  // 7. Preorder vs Postorder root identification (10)
  for (let i = 0; i < 10; i++) {
    const r = 10 + i * 3;
    const pre = [r, r - 4, r - 6, r - 2, r + 5, r + 8];
    const opt = numericOptions(r, [-4, 5, 8], i);
    out.push({
      difficulty: 'Easy',
      question: `A binary tree has Preorder traversal [${pre.join(', ')}]. Which value is the tree root?`,
      ...opt,
      explanation: `Preorder always emits Root first, so index 0 (${r}) is the root.`,
    });
  }
  // 8. Segment Tree array allocation size (10)
  for (let i = 0; i < 10; i++) {
    const n = 5 + i * 4;
    const safeSize = 4 * n;
    const opt = numericOptions(safeSize, [-n, n, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `When allocating a 1D array for a classic recursive Segment Tree over ${n} input elements, what standard safe array size bound is allocated?`,
      ...opt,
      explanation: `Rounding n up to the next power of 2 and doubling yields at most 4n = ${safeSize} array slots.`,
    });
  }
  return out;
}

function makeGraphsTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Complete graph edges (10)
  for (let i = 0; i < 10; i++) {
    const v = 4 + i;
    const edges = (v * (v - 1)) / 2;
    const opt = numericOptions(edges, [v, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `How many edges does a complete simple undirected graph K_${v} with ${v} vertices contain?`,
      ...opt,
      explanation: `Each pair of distinct vertices is connected: V(V-1)/2 = ${v}×${v - 1}/2 = ${edges}.`,
    });
  }
  // 2. MST edge count (10)
  for (let i = 0; i < 10; i++) {
    const v = 6 + i * 2;
    const e = v * 2 + 3;
    const mstEdges = v - 1;
    const opt = numericOptions(mstEdges, [1, -1, e - mstEdges], i);
    out.push({
      difficulty: 'Easy',
      question: `A connected weighted undirected graph has ${v} vertices and ${e} edges. How many edges are in its Minimum Spanning Tree?`,
      ...opt,
      explanation: `Every spanning tree of ${v} vertices has exactly V - 1 = ${mstEdges} edges.`,
    });
  }
  // 3. Undirected handshaking lemma (10)
  for (let i = 0; i < 10; i++) {
    const e = 7 + i * 3;
    const degSum = 2 * e;
    const opt = numericOptions(degSum, [-e, 2, -2], i);
    out.push({
      difficulty: 'Easy',
      question: `An undirected simple graph has ${e} edges. What is the sum of degrees of all vertices?`,
      ...opt,
      explanation: `Every edge adds 1 to both endpoints, so total degree sum is 2|E| = ${degSum}.`,
    });
  }
  // 4. Grid connected components / shortest BFS steps (10)
  for (let i = 0; i < 10; i++) {
    const r = 3 + (i % 4);
    const c = 4 + (i % 5);
    const dist = r - 1 + (c - 1);
    const opt = numericOptions(dist, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `On an empty ${r}×${c} grid moving 4-directionally (up/down/left/right), what is the shortest BFS path length in steps from (0,0) to (${r - 1},${c - 1})?`,
      ...opt,
      explanation: `Manhattan distance without obstacles is (${r - 1}) + (${c - 1}) = ${dist} steps.`,
    });
  }
  // 5. Dijkstra shortest distance trace (10)
  for (let i = 0; i < 10; i++) {
    const wAB = 2 + (i % 4);
    const wAC = 8 + i;
    const wBC = 3 + (i % 3);
    const distC = Math.min(wAC, wAB + wBC);
    const opt = numericOptions(distC, [wAC - distC || 2, 1, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `In a weighted graph from source A: edge(A,B)=${wAB}, edge(A,C)=${wAC}, edge(B,C)=${wBC}. What shortest distance to C does Dijkstra compute?`,
      ...opt,
      explanation: `Direct A->C is ${wAC}, whereas A->B->C is ${wAB} + ${wBC} = ${wAB + wBC}; minimum is ${distC}.`,
    });
  }
  // 6. Bellman-Ford max passes (10)
  for (let i = 0; i < 10; i++) {
    const v = 5 + i * 2;
    const passes = v - 1;
    const opt = numericOptions(passes, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `To guarantee shortest paths without negative cycles on a graph of ${v} vertices, how many full edge-relaxation rounds does Bellman-Ford run before the cycle check?`,
      ...opt,
      explanation: `Any simple shortest path uses at most V - 1 = ${passes} edges.`,
    });
  }
  // 7. Adjacency Matrix memory cells (10)
  for (let i = 0; i < 10; i++) {
    const v = 10 + i * 5;
    const cells = v * v;
    const opt = numericOptions(cells, [v, -v, 10], i);
    out.push({
      difficulty: 'Easy',
      question: `How many boolean/weight entries are stored in an Adjacency Matrix for a graph with ${v} vertices?`,
      ...opt,
      explanation: `An adjacency matrix has dimensions V × V = ${v} × ${v} = ${cells}.`,
    });
  }
  // 8. Kahn's topological sort starting nodes (10)
  for (let i = 0; i < 10; i++) {
    const inDegs = [i % 2, 2 + (i % 3), (i + 1) % 3, i % 4 === 0 ? 0 : 1, i % 3 === 0 ? 0 : 2, i >= 5 ? 0 : 1];
    const zeroCount = inDegs.filter((d) => d === 0).length;
    const opt = numericOptions(zeroCount, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `A 6-node DAG has initial vertex in-degrees [${inDegs.join(', ')}]. How many nodes are placed in Kahn's BFS queue at step 0?`,
      ...opt,
      explanation: `Kahn’s algorithm seeds the queue with all nodes of in-degree 0 (${zeroCount} nodes).`,
    });
  }
  return out;
}

function makeHeapTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Child indices (10)
  for (let i = 0; i < 10; i++) {
    const idx = 2 + i;
    const left = 2 * idx + 1;
    const right = 2 * idx + 2;
    const opt = rotateOptions(
      `Left: ${left}, Right: ${right}`,
      [
        `Left: ${2 * idx}, Right: ${2 * idx + 1}`,
        `Left: ${left + 1}, Right: ${right + 1}`,
        `Left: ${idx + 1}, Right: ${idx + 2}`,
      ],
      i,
    );
    out.push({
      difficulty: 'Easy',
      question: `In a 0-indexed Binary Heap array, what are the left and right child indices of node at index ${idx}?`,
      ...opt,
      explanation: `2(${idx}) + 1 = ${left} and 2(${idx}) + 2 = ${right}.`,
    });
  }
  // 2. Parent index (10)
  for (let i = 0; i < 10; i++) {
    const idx = 5 + i * 2;
    const parent = Math.floor((idx - 1) / 2);
    const opt = numericOptions(parent, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `In a 0-indexed Binary Heap array, what is the parent index of the node at index ${idx}?`,
      ...opt,
      explanation: `floor((${idx} - 1) / 2) = ${parent}.`,
    });
  }
  // 3. Last non-leaf index (10)
  for (let i = 0; i < 10; i++) {
    const n = 7 + i * 2;
    const lastNonLeaf = Math.floor(n / 2) - 1;
    const opt = numericOptions(lastNonLeaf, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `In Floyd’s O(n) Build-Heap on a 0-indexed array of length ${n}, which index is the first internal node to sift down?`,
      ...opt,
      explanation: `floor(${n} / 2) - 1 = ${lastNonLeaf}.`,
    });
  }
  // 4. Number of leaf nodes in complete binary heap (10)
  for (let i = 0; i < 10; i++) {
    const n = 8 + i * 3;
    const leaves = Math.ceil(n / 2);
    const opt = numericOptions(leaves, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `How many leaf nodes exist in a Binary Heap containing ${n} elements?`,
      ...opt,
      explanation: `In a complete binary tree of n nodes, ceil(n / 2) = ${leaves} nodes are leaves.`,
    });
  }
  // 5. Extract-Min sequence (10)
  for (let i = 0; i < 10; i++) {
    const vals = [18 + i, 5 + i, 12 + i, 2 + i, 9 + i, 14 + i];
    const sorted = [...vals].sort((a, b) => a - b);
    const ans = sorted[1]; // second extracted min
    const opt = numericOptions(ans, [3, -2, 6], i);
    out.push({
      difficulty: 'Easy',
      question: `Insert [${vals.join(', ')}] into an empty Min-Heap, then call extractMin() twice. What value does the SECOND extractMin() return?`,
      ...opt,
      explanation: `Sorted ascending: [${sorted.join(', ')}]; first is ${sorted[0]}, second is ${ans}.`,
    });
  }
  // 6. K-th largest with Min-Heap of size k (10)
  for (let i = 0; i < 10; i++) {
    const vals = [4, 15 + i, 8, 23 + i, 11 + (i % 5), 19 + i, 2];
    const k = 3;
    const sortedDesc = [...vals].sort((a, b) => b - a);
    const ans = sortedDesc[k - 1];
    const opt = numericOptions(ans, [2, -2, 4], i);
    out.push({
      difficulty: 'Medium',
      question: `Maintaining a Min-Heap of size ${k} while streaming [${vals.join(', ')}], what is at the root of the heap at the end (${k}-th largest)?`,
      ...opt,
      explanation: `Top ${k} largest elements are [${sortedDesc.slice(0, k).join(', ')}]; the Min-Heap root holds ${ans}.`,
    });
  }
  // 7. Sift-up swaps on Min-Heap insert (10)
  for (let i = 0; i < 10; i++) {
    const levels = 2 + i; // height 2..11
    const maxSwaps = levels;
    const opt = numericOptions(maxSwaps, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `If a new global minimum element is pushed at depth ${levels} into a Min-Heap of height ${levels}, how many swaps does sift-up perform to bring it to the root?`,
      ...opt,
      explanation: `It swaps once per edge along the root-to-leaf path of length ${levels}.`,
    });
  }
  // 8. Max-Heap verification check (10)
  for (let i = 0; i < 10; i++) {
    const valid = i % 2 === 0;
    const root = 50 + i;
    const arr = valid
      ? [root, root - 10, root - 8, root - 20, root - 15]
      : [root, root - 10, root + 5, root - 20, root - 15];
    const opt = rotateOptions(
      valid ? 'Yes, valid Max-Heap' : `No, child ${root + 5} > parent ${root}`,
      [
        valid ? `No, ${root - 10} < ${root - 8}` : 'Yes, valid Max-Heap',
        'Yes, valid Min-Heap',
        'Invalid because length is odd',
      ],
      i,
    );
    out.push({
      difficulty: 'Easy',
      question: `Does the 0-indexed array [${arr.join(', ')}] satisfy the Max-Heap property?`,
      ...opt,
      explanation: valid
        ? 'Every parent is >= both children at indices 2i+1 and 2i+2.'
        : `At index 2, ${root + 5} exceeds its parent ${root} at index 0.`,
    });
  }
  return out;
}

function makeHashingTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Modulo bucket index (10)
  for (let i = 0; i < 10; i++) {
    const cap = [7, 11, 13, 17, 19, 10, 8, 12, 15, 23][i];
    const key = 43 + i * 17;
    const bucket = key % cap;
    const opt = numericOptions(bucket, [1, 2, -1], i);
    out.push({
      difficulty: 'Easy',
      question: `Using hash(k) = k % ${cap}, which bucket index does key ${key} map to?`,
      ...opt,
      explanation: `${key} mod ${cap} = ${bucket}.`,
    });
  }
  // 2. Linear probing slot trace (10)
  for (let i = 0; i < 10; i++) {
    const cap = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41][i];
    const base = 2 + i;
    const slots = [base, (base + 1) % cap, (base + 2) % cap];
    const landing = (base + 3) % cap;
    const opt = numericOptions(landing, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `A hash table of size ${cap} uses Linear Probing. Slots ${slots.join(', ')} are occupied. Where does a new key with initial hash ${base} land?`,
      ...opt,
      explanation: `Probing ${base} → ${slots[1]} → ${slots[2]} finds empty slot ${landing}.`,
    });
  }
  // 3. Load factor calculation (10)
  for (let i = 0; i < 10; i++) {
    const cap = 10 + (i % 2) * 10;
    const n = 5 + i;
    const lf = (n / cap).toFixed(2);
    const opt = rotateOptions(
      lf,
      [
        ((n + 3) / cap).toFixed(2),
        (cap / n).toFixed(2),
        (Math.max(0.05, (n - 2) / cap)).toFixed(2),
      ],
      i,
    );
    out.push({
      difficulty: 'Easy',
      question: `A HashMap has capacity ${cap} and currently stores ${n} entries. What is its load factor α?`,
      ...opt,
      explanation: `Load factor α = entries / capacity = ${n} / ${cap} = ${lf}.`,
    });
  }
  // 4. Rehashing trigger count (10)
  for (let i = 0; i < 10; i++) {
    const cap = 8 + i * 4;
    const threshold = Math.floor(cap * 0.75);
    const opt = numericOptions(threshold, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `A HashMap with initial capacity ${cap} and max load factor 0.75 doubles when size exceeds threshold = floor(cap × 0.75). What is this threshold?`,
      ...opt,
      explanation: `floor(${cap} × 0.75) = ${threshold}.`,
    });
  }
  // 5. Quadratic probing index (10)
  for (let i = 0; i < 10; i++) {
    const cap = 11 + i * 2;
    const h = 2 + i;
    const probeStep = 2; // 2nd collision attempt i=2 -> h + 4
    const slot = (h + probeStep * probeStep) % cap;
    const opt = numericOptions(slot, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `With Quadratic Probing (h(k) + i²) % ${cap}, if initial hash h(k) = ${h} and i=0, i=1 collide, which slot is checked at i = ${probeStep}?`,
      ...opt,
      explanation: `(${h} + ${probeStep}²) % ${cap} = (${h} + 4) % ${cap} = ${slot}.`,
    });
  }
  // 6. String polynomial hash ASCII sum mod m (10)
  for (let i = 0; i < 10; i++) {
    const chars = ['AB', 'BC', 'CD', 'DE', 'EF', 'FG', 'GH', 'HI', 'IJ', 'JK'][i];
    const cap = 10;
    const sum = chars.charCodeAt(0) + chars.charCodeAt(1);
    const bucket = sum % cap;
    const opt = numericOptions(bucket, [1, 2, 3], i);
    out.push({
      difficulty: 'Easy',
      question: `Using hash(s) = (sum of ASCII codes) % ${cap} (where 'A'=65, 'B'=66...), what bucket does "${chars}" map to?`,
      ...opt,
      explanation: `${chars.charCodeAt(0)} + ${chars.charCodeAt(1)} = ${sum}; ${sum} % ${cap} = ${bucket}.`,
    });
  }
  // 7. Distinct counts via HashSet (10)
  for (let i = 0; i < 10; i++) {
    const arr = [1 + i, 3, 1 + i, 5 + (i % 3), 3, 7 + i, 5 + (i % 3)];
    const distinct = new Set(arr).size;
    const opt = numericOptions(distinct, [1, 2, -1], i);
    out.push({
      difficulty: 'Easy',
      question: `After inserting all elements of [${arr.join(', ')}] into an empty HashSet, what is set.size()?`,
      ...opt,
      explanation: `HashSet deduplicates repeats, retaining ${distinct} unique values.`,
    });
  }
  // 8. Subarray sum = K prefix map count (10)
  for (let i = 0; i < 10; i++) {
    const arr = [1 + (i % 3), 2, -1, 1 + Math.floor(i / 2), 2, 1];
    const k = 3 + (i % 2);
    let count = 0;
    for (let a = 0; a < arr.length; a++) {
      let s = 0;
      for (let b = a; b < arr.length; b++) {
        s += arr[b];
        if (s === k) count++;
      }
    }
    const opt = numericOptions(count, [1, -1, 2], i);
    out.push({
      difficulty: 'Hard',
      question: `How many contiguous subarrays in [${arr.join(', ')}] sum to K = ${k} (including negative/overlapping subarrays)?`,
      ...opt,
      explanation: `Prefix-sum frequency counting yields ${count} valid subarrays.`,
    });
  }
  return out;
}

function makeTrieTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  const wordSets = [
    ['cat', 'car', 'cart'],
    ['app', 'apple', 'apt'],
    ['dog', 'dot', 'dove'],
    ['bat', 'ball', 'band'],
    ['tea', 'ten', 'tent'],
    ['code', 'coder', 'coin'],
    ['sun', 'sum', 'super'],
    ['tree', 'trie', 'try'],
    ['map', 'mat', 'match'],
    ['star', 'start', 'stay'],
  ];
  // 1. Count non-root Trie nodes (10)
  for (let i = 0; i < 10; i++) {
    const words = wordSets[i];
    const prefixes = new Set<string>();
    for (const w of words) {
      for (let len = 1; len <= w.length; len++) {
        prefixes.add(w.slice(0, len));
      }
    }
    const nodes = prefixes.size;
    const totalChars = words.reduce((s, w) => s + w.length, 0);
    const opt = numericOptions(nodes, [totalChars - nodes || 2, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `After inserting [${words.map((w) => `"${w}"`).join(', ')}] into an empty Trie, how many character nodes (excluding root) exist?`,
      ...opt,
      explanation: `Counting distinct non-empty prefixes across the words yields ${nodes} character nodes.`,
    });
  }
  // 2. Words with isEndOfWord = true after insert & delete (10)
  for (let i = 0; i < 10; i++) {
    const words = wordSets[i];
    const del = words[1];
    const rem = words.length - 1;
    const opt = numericOptions(rem, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `Insert [${words.map((w) => `"${w}"`).join(', ')}] and also "${words[0]}" again, then delete "${del}". How many distinct words remain marked isEndOfWord = true?`,
      ...opt,
      explanation: `Inserting duplicate "${words[0]}" keeps 3 unique words; deleting "${del}" leaves ${rem}.`,
    });
  }
  // 3. Longest Common Prefix length (10)
  for (let i = 0; i < 10; i++) {
    const words = wordSets[i];
    let lcp = 0;
    while (
      words.every((w) => lcp < w.length && w[lcp] === words[0][lcp])
    ) {
      lcp++;
    }
    const opt = numericOptions(lcp, [1, 2, -1], i);
    out.push({
      difficulty: 'Easy',
      question: `Using a Trie containing [${words.map((w) => `"${w}"`).join(', ')}], what is the length of the Longest Common Prefix?`,
      ...opt,
      explanation: `All three words share the ${lcp}-character prefix "${words[0].slice(0, lcp)}".`,
    });
  }
  // 4. Autocomplete count for 2-char prefix (10)
  for (let i = 0; i < 10; i++) {
    const words = [...wordSets[i], 'zebra', wordSets[(i + 1) % 10][0]];
    const pref = words[0].slice(0, 2);
    const count = words.filter((w) => w.startsWith(pref)).length;
    const opt = numericOptions(count, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `In a Trie storing [${words.map((w) => `"${w}"`).join(', ')}], how many words match startsWith("${pref}")?`,
      ...opt,
      explanation: `DFS below prefix "${pref}" visits ${count} terminal words.`,
    });
  }
  // 5. Nodes pruned on delete (10)
  for (let i = 0; i < 10; i++) {
    const base = ['flow', 'flower'][0];
    const ext = ['flower', 'flowery', 'flowing', 'flowed', 'flows', 'flown', 'flowage', 'flowable', 'floweret', 'flowingly'][i];
    const sharedLen = (() => {
      let k = 0;
      while (k < base.length && k < ext.length && base[k] === ext[k]) k++;
      return k;
    })();
    const pruned = ext.length - sharedLen;
    const opt = numericOptions(pruned, [1, -1, sharedLen], i);
    out.push({
      difficulty: 'Medium',
      question: `A Trie stores ONLY "${base}" and "${ext}". How many leaf-path character nodes are actually removed when deleting "${ext}"?`,
      ...opt,
      explanation: `The ${sharedLen} shared nodes ("${base}") stay because "${base}" is still a word; the ${pruned} suffix nodes are pruned.`,
    });
  }
  // 6. Search vs startsWith boolean checks (10)
  for (let i = 0; i < 10; i++) {
    const words = wordSets[i];
    const queryPrefix = words[0].slice(0, 2);
    const isExact = words.includes(queryPrefix);
    const opt = rotateOptions(
      `search=${isExact}, startsWith=true`,
      [
        `search=${!isExact}, startsWith=true`,
        `search=true, startsWith=false`,
        `search=false, startsWith=false`,
      ],
      i,
    );
    out.push({
      difficulty: 'Easy',
      question: `A Trie holds [${words.map((w) => `"${w}"`).join(', ')}]. What do search("${queryPrefix}") and startsWith("${queryPrefix}") return?`,
      ...opt,
      explanation: `"${queryPrefix}" is a valid path (startsWith=true) whose final node has isEndOfWord=${isExact}.`,
    });
  }
  // 7. Max children pointers per node for lowercase ASCII + digits (10)
  for (let i = 0; i < 10; i++) {
    const alphabet = [26, 52, 36, 10, 62, 128, 2, 4, 16, 27][i];
    const depth = 3 + (i % 3);
    const ptrsPerNode = alphabet;
    const opt = numericOptions(ptrsPerNode, [1, -1, depth], i);
    out.push({
      difficulty: 'Medium',
      question: `In a fixed-array Trie supporting an alphabet of size ${alphabet}, how many child pointers does each TrieNode allocate?`,
      ...opt,
      explanation: `Fixed-array Trie nodes reserve one pointer slot per alphabet symbol (${alphabet}).`,
    });
  }
  // 8. Bitwise Trie max XOR trace (10)
  for (let i = 0; i < 10; i++) {
    const nums = [3 + i, 10, 5, 25 - i, 2, 8];
    let best = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b < nums.length; b++) {
        best = Math.max(best, nums[a] ^ nums[b]);
      }
    }
    const opt = numericOptions(best, [1, 2, -1], i);
    out.push({
      difficulty: 'Hard',
      question: `Using a Bitwise XOR Trie on [${nums.join(', ')}], what is the maximum pairwise XOR (a ^ b) found?`,
      ...opt,
      explanation: `Checking opposite-bit greedy matches produces maximum XOR ${best}.`,
    });
  }
  return out;
}

function makeRecursionTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Subset counts 2^n (10)
  for (let i = 0; i < 10; i++) {
    const n = 2 + i;
    const total = Math.pow(2, n);
    const opt = numericOptions(total, [n * n === total ? 2 : n * n - total || 3, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `How many subsets (including empty set) are generated by Backtracking on ${n} distinct elements?`,
      ...opt,
      explanation: `Power set size is 2^${n} = ${total}.`,
    });
  }
  // 2. Permutation counts n! (10)
  for (let i = 0; i < 10; i++) {
    const n = 2 + (i % 6);
    let fact = 1;
    for (let k = 2; k <= n; k++) fact *= k;
    const prefix = i >= 6 ? 'distinct characters ' : 'distinct integers ';
    const opt = numericOptions(fact, [Math.pow(2, n) - fact || 3, 2, -1], i);
    out.push({
      difficulty: 'Easy',
      question: `How many full permutations exist for ${n} ${prefix}(${Array.from({ length: n }, (_, k) => k + 1).join(', ')})?`,
      ...opt,
      explanation: `${n}! = ${fact} total permutations.`,
    });
  }
  // 3. N-Queens diagonal key calculations (10)
  for (let i = 0; i < 10; i++) {
    const r = 1 + (i % 5);
    const c = 2 + (i % 4);
    const mainDiag = r - c;
    const antiDiag = r + c;
    const opt = rotateOptions(
      `main: ${mainDiag}, anti: ${antiDiag}`,
      [
        `main: ${antiDiag}, anti: ${mainDiag}`,
        `main: ${r * c}, anti: ${r + c}`,
        `main: ${c - r}, anti: ${r}`,
      ],
      i,
    );
    out.push({
      difficulty: 'Medium',
      question: `In N-Queens, a queen is placed at (row=${r}, col=${c}). What are its main-diagonal (r - c) and anti-diagonal (r + c) identifiers?`,
      ...opt,
      explanation: `Cells sharing r - c = ${mainDiag} share the main diagonal; cells sharing r + c = ${antiDiag} share the anti-diagonal.`,
    });
  }
  // 4. Fibonacci call counts (10)
  const fibCalls = [1, 1, 3, 5, 9, 15, 25, 41, 67, 109];
  for (let i = 0; i < 10; i++) {
    const n = i;
    const calls = fibCalls[n];
    const opt = numericOptions(calls, [2, 4, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `Without memoization, how many total recursive calls does fib(${n}) make (base cases n <= 1 return directly)?`,
      ...opt,
      explanation: `C(0)=1, C(1)=1, and C(n) = 1 + C(n-1) + C(n-2) evaluates to C(${n}) = ${calls}.`,
    });
  }
  // 5. Tower of Hanoi moves (10)
  for (let i = 0; i < 10; i++) {
    const n = i + 1;
    const moves = Math.pow(2, n) - 1;
    const opt = numericOptions(moves, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `What is the minimum number of disk moves to solve Tower of Hanoi for ${n} disks?`,
      ...opt,
      explanation: `2^${n} - 1 = ${moves} moves.`,
    });
  }
  // 6. Binary Exponentiation step count / result (10)
  for (let i = 0; i < 10; i++) {
    const base = 2;
    const exp = 3 + i;
    const val = Math.pow(base, exp);
    const opt = numericOptions(val, [2, -2, 4], i);
    out.push({
      difficulty: 'Easy',
      question: `What does recursive pow(${base}, ${exp}) return?`,
      ...opt,
      explanation: `${base}^${exp} = ${val}.`,
    });
  }
  // 7. Distinct Permutations with duplicates n! / (a!b!) (10)
  for (let i = 0; i < 10; i++) {
    const words = ['AAB', 'AABB', 'AAAB', 'ABC', 'ABBC', 'AABC', 'ABCC', 'AAABB', 'ABBB', 'AABBC'];
    const w = words[i];
    const counts: Record<string, number> = {};
    for (const ch of w) counts[ch] = (counts[ch] || 0) + 1;
    const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
    let denom = 1;
    for (const c of Object.values(counts)) denom *= fact(c);
    const ans = fact(w.length) / denom;
    const opt = numericOptions(ans, [1, 2, -1], i);
    out.push({
      difficulty: 'Hard',
      question: `How many UNIQUE permutations does the multiset string "${w}" have?`,
      ...opt,
      explanation: `${w.length}! divided by factorial of duplicate counts (${Object.values(counts).map((c) => `${c}!`).join('·')}) = ${ans}.`,
    });
  }
  // 8. N-Queens solutions count lookup (10)
  const nqCounts = [1, 1, 0, 0, 2, 10, 4, 40, 92, 352];
  for (let i = 0; i < 10; i++) {
    const n = i + 1;
    const ans = nqCounts[n] ?? 0;
    const opt = numericOptions(ans, [1, 2, 4], i);
    out.push({
      difficulty: 'Hard',
      question: `How many total distinct valid board solutions exist for the ${n}-Queens problem (${n}×${n} board)?`,
      ...opt,
      explanation: `Backtracking finds ${ans} distinct solutions for N = ${n}.`,
    });
  }
  return out;
}

function makeDpGreedyTraceMcqs(): RawConceptMcq[] {
  const out: RawConceptMcq[] = [];
  // 1. Fibonacci numbers (10)
  const fibs = [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377];
  for (let i = 0; i < 10; i++) {
    const n = 5 + i;
    const ans = fibs[n];
    const opt = numericOptions(ans, [fibs[n - 1] - ans || 3, 2, -1], i);
    out.push({
      difficulty: 'Easy',
      question: `With F(0)=0 and F(1)=1, what is F(${n}) computed by Dynamic Programming?`,
      ...opt,
      explanation: `Recurrence F(k) = F(k-1) + F(k-2) gives F(${n}) = ${ans}.`,
    });
  }
  // 2. Coin Change min coins (10)
  for (let i = 0; i < 10; i++) {
    const coins = [1, 3, 4];
    const amount = 6 + i;
    const dp = new Array(amount + 1).fill(Infinity);
    dp[0] = 0;
    for (let a = 1; a <= amount; a++) {
      for (const c of coins) {
        if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);
      }
    }
    const ans = dp[amount];
    const opt = numericOptions(ans, [1, 2, -1], i);
    out.push({
      difficulty: 'Medium',
      question: `With coins [1, 3, 4], what is the MINIMUM number of coins needed to form amount ${amount}?`,
      ...opt,
      explanation: `Bottom-up DP dp[a] = min(dp[a], 1 + dp[a - c]) yields dp[${amount}] = ${ans}.`,
    });
  }
  // 3. 0/1 Knapsack max value (10)
  for (let i = 0; i < 10; i++) {
    const cap = 5 + (i % 5);
    const weights = [2, 3, 4];
    const values = [3 + i, 4 + i, 6 + i];
    const dp = new Array(cap + 1).fill(0);
    for (let idx = 0; idx < weights.length; idx++) {
      for (let w = cap; w >= weights[idx]; w--) {
        dp[w] = Math.max(dp[w], values[idx] + dp[w - weights[idx]]);
      }
    }
    const ans = dp[cap];
    const opt = numericOptions(ans, [2, -2, 4], i);
    out.push({
      difficulty: 'Medium',
      question: `0/1 Knapsack with capacity ${cap}, weights [${weights.join(', ')}], values [${values.join(', ')}]: what is the maximum achievable value?`,
      ...opt,
      explanation: `Evaluating include/exclude across items gives dp[${cap}] = ${ans}.`,
    });
  }
  // 4. LCS length (10)
  const lcsPairs: [string, string][] = [
    ['ABCBDAB', 'BDCABA'],
    ['AGGTAB', 'GXTXAYB'],
    ['ABCD', 'ACDF'],
    ['STONE', 'LONGEST'],
    ['HELLO', 'YELLOW'],
    ['DYNAMIC', 'PROGRAMMING'],
    ['ACE', 'ABCDE'],
    ['XMJYAUZ', 'MZJAWXU'],
    ['BAT', 'CAT'],
    ['ALGO', 'LOGARITHM'],
  ];
  for (let i = 0; i < 10; i++) {
    const [a, b] = lcsPairs[i];
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let r = 1; r <= a.length; r++) {
      for (let c = 1; c <= b.length; c++) {
        dp[r][c] = a[r - 1] === b[c - 1] ? 1 + dp[r - 1][c - 1] : Math.max(dp[r - 1][c], dp[r][c - 1]);
      }
    }
    const ans = dp[a.length][b.length];
    const opt = numericOptions(ans, [1, -1, 2], i);
    out.push({
      difficulty: 'Medium',
      question: `What is the length of the Longest Common Subsequence (LCS) of "${a}" and "${b}"?`,
      ...opt,
      explanation: `2D LCS DP computes length ${ans}.`,
    });
  }
  // 5. Activity Selection max non-overlapping (10)
  for (let i = 0; i < 10; i++) {
    const acts: [number, number][] = [
      [1, 3 + (i % 2)],
      [2, 5 + Math.floor(i / 2)],
      [4, 7],
      [6, 8 + (i % 3)],
      [8, 10 + (i % 4)],
      [9, 12 + i],
    ];
    const sorted = [...acts].sort((x, y) => x[1] - y[1]);
    let count = 0;
    let lastEnd = -Infinity;
    for (const [s, e] of sorted) {
      if (s >= lastEnd) {
        count++;
        lastEnd = e;
      }
    }
    const opt = numericOptions(count, [1, -1, 2], i);
    out.push({
      difficulty: 'Easy',
      question: `Given intervals ${acts.map(([s, e]) => `[${s},${e}]`).join(', ')}, how many maximum non-overlapping activities can Greedy Activity Selection pick?`,
      ...opt,
      explanation: `Sorting by finish time and picking greedily selects ${count} compatible intervals.`,
    });
  }
  // 6. Fractional Knapsack integer answer (10)
  for (let i = 0; i < 10; i++) {
    const cap = 10 + i * 2;
    const items = [
      { w: 4, v: 24 }, // ratio 6
      { w: 6, v: 30 }, // ratio 5
      { w: 10, v: 40 }, // ratio 4
    ];
    let rem = cap;
    let total = 0;
    for (const it of items) {
      if (rem <= 0) break;
      const take = Math.min(rem, it.w);
      total += (take / it.w) * it.v;
      rem -= take;
    }
    const ans = Math.round(total);
    const opt = numericOptions(ans, [4, -4, 8], i);
    out.push({
      difficulty: 'Easy',
      question: `Fractional Knapsack capacity ${cap}, items (wt=4,val=24), (wt=6,val=30), (wt=10,val=40): what is the maximum total value?`,
      ...opt,
      explanation: `Picking ratios 6 -> 5 -> 4 greedily yields total value ${ans}.`,
    });
  }
  // 7. Unique Grid Paths (10)
  for (let i = 0; i < 10; i++) {
    const dims: [number, number][] = [
      [2, 3], [2, 4], [2, 5], [3, 3], [3, 4],
      [3, 5], [4, 3], [4, 4], [4, 5], [5, 5],
    ];
    const [r, c] = dims[i];
    const dp = Array.from({ length: r }, () => new Array(c).fill(1));
    for (let x = 1; x < r; x++) {
      for (let y = 1; y < c; y++) {
        dp[x][y] = dp[x - 1][y] + dp[x][y - 1];
      }
    }
    const ans = dp[r - 1][c - 1];
    const opt = numericOptions(ans, [1, -1, 3], i);
    out.push({
      difficulty: 'Easy',
      question: `Moving only Right or Down, how many unique paths lead from (0,0) to (${r - 1},${c - 1}) in a ${r}×${c} grid?`,
      ...opt,
      explanation: `dp[x][y] = dp[x-1][y] + dp[x][y-1] = C(${r + c - 2}, ${r - 1}) = ${ans}.`,
    });
  }
  // 8. Climbing Stairs / House Robber (10)
  for (let i = 0; i < 10; i++) {
    const nums = [2 + i, 7, 9 + (i % 3), 3, 1 + i];
    let prev2 = 0;
    let prev1 = 0;
    for (const n of nums) {
      const next = Math.max(prev1, prev2 + n);
      prev2 = prev1;
      prev1 = next;
    }
    const opt = numericOptions(prev1, [2, -2, 4], i);
    out.push({
      difficulty: 'Medium',
      question: `In House Robber (no two adjacent houses robbed) with money array [${nums.join(', ')}], what is the maximum sum?`,
      ...opt,
      explanation: `DP recurrence dp[i] = max(dp[i-1], dp[i-2] + nums[i]) evaluates to ${prev1}.`,
    });
  }
  return out;
}

const CACHE = new Map<PlacementTopicId, McqQuestion[]>();

function buildQuestionsForTopic(topicId: PlacementTopicId): McqQuestion[] {
  let concepts: RawConceptMcq[] = [];
  let traces: RawConceptMcq[] = [];

  switch (topicId) {
    case 'arrays':
      concepts = ARRAYS_CONCEPTS;
      traces = makeArrayTraceMcqs();
      break;
    case 'stack-queue':
      concepts = STACK_QUEUE_CONCEPTS;
      traces = makeStackQueueTraceMcqs();
      break;
    case 'linked-list':
      concepts = LINKED_LIST_CONCEPTS;
      traces = makeLinkedListTraceMcqs();
      break;
    case 'trees':
      concepts = TREES_CONCEPTS;
      traces = makeTreesTraceMcqs();
      break;
    case 'graphs':
      concepts = GRAPHS_CONCEPTS;
      traces = makeGraphsTraceMcqs();
      break;
    case 'heap':
      concepts = HEAP_CONCEPTS;
      traces = makeHeapTraceMcqs();
      break;
    case 'hashing':
      concepts = HASHING_CONCEPTS;
      traces = makeHashingTraceMcqs();
      break;
    case 'trie':
      concepts = TRIE_CONCEPTS;
      traces = makeTrieTraceMcqs();
      break;
    case 'recursion':
      concepts = RECURSION_CONCEPTS;
      traces = makeRecursionTraceMcqs();
      break;
    case 'dp-greedy':
      concepts = DP_GREEDY_CONCEPTS;
      traces = makeDpGreedyTraceMcqs();
      break;
  }

  const combined = [...concepts, ...traces].slice(0, 100);
  return combined.map((item, idx) => ({
    id: `${topicId}-q${idx + 1}`,
    topicId,
    ...item,
  }));
}

export function getMcqsByTopic(topicId: PlacementTopicId): McqQuestion[] {
  const cached = CACHE.get(topicId);
  if (cached) return cached;
  const built = buildQuestionsForTopic(topicId);
  CACHE.set(topicId, built);
  return built;
}

const ALL_TOPICS: PlacementTopicId[] = [
  'arrays',
  'stack-queue',
  'linked-list',
  'trees',
  'graphs',
  'heap',
  'hashing',
  'trie',
  'recursion',
  'dp-greedy',
];

export function getMockTestQuestions(count = 20): McqQuestion[] {
  const pool: McqQuestion[] = [];
  for (const t of ALL_TOPICS) {
    const qs = getMcqsByTopic(t);
    // Pick 2 random questions from each of the 10 topics for balanced coverage
    const firstIdx = Math.floor(Math.random() * qs.length);
    let secondIdx = Math.floor(Math.random() * qs.length);
    if (secondIdx === firstIdx) {
      secondIdx = (firstIdx + 17) % qs.length;
    }
    pool.push(qs[firstIdx], qs[secondIdx]);
  }
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
