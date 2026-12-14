export type CsSubjectId = 'java' | 'python' | 'oops' | 'dbms' | 'os' | 'cn' | 'sql';

export interface CsSubjectNote {
  id: CsSubjectId;
  title: string;
  tagline: string;
  keyPoints: string[];
  rapidFireQa: { q: string; a: string }[];
  mcqs: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export const CS_FUNDAMENTALS: CsSubjectNote[] = [
  {
    id: 'java',
    title: 'Java Core & Collections',
    tagline: 'JVM, Memory Model, String Pool, Generics & Collections Framework',
    keyPoints: [
      'JVM divides memory into Stack (frames, primitive locals, object refs), Heap (objects, String Pool), and Metaspace (class metadata).',
      'String is immutable and cached in the String Constant Pool; StringBuilder is mutable and non-synchronized for O(n) concatenation.',
      'HashMap uses hashCode() + equals() with TreeNode red-black buckets when bin size >= 8 in Java 8+.',
      'final variable prevents reassignment; finally always executes after try/catch; finalize() is deprecated.',
    ],
    rapidFireQa: [
      { q: 'Why override both equals() and hashCode()?', a: 'Hash-based collections require equal objects to return identical hash codes so lookups hit the same bucket.' },
      { q: 'ArrayList vs LinkedList?', a: 'ArrayList gives O(1) random access and cache locality; LinkedList offers O(1) splicing given a node iterator but uses extra node pointers.' },
    ],
    mcqs: [
      {
        id: 'cs-java-1',
        question: 'Which Java collection guarantees sorted iteration order using a Red-Black Tree?',
        options: ['HashSet', 'LinkedHashSet', 'TreeSet', 'PriorityQueue'],
        correctIndex: 2,
        explanation: 'TreeSet (backed by TreeMap) maintains elements in sorted Red-Black Tree order with O(log n) operations.',
      },
      {
        id: 'cs-java-2',
        question: 'What is the time complexity of StringBuilder.append() amortized per character?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 0,
        explanation: 'StringBuilder doubles its internal char buffer when full, giving O(1) amortized append.',
      },
      {
        id: 'cs-java-3',
        question: 'Which keyword prevents a Java class from being subclassed?',
        options: ['static', 'abstract', 'final', 'volatile'],
        correctIndex: 2,
        explanation: 'Marking a class `final` (such as java.lang.String) forbids inheritance.',
      },
    ],
  },
  {
    id: 'python',
    title: 'Python Internals & DSA Idioms',
    tagline: 'Dynamic Typing, GIL, Lists/Dicts, Generators & Shallow vs Deep Copy',
    keyPoints: [
      'Python variables are object references; mutable objects (list, dict, set) mutate in place, while int, str, tuple are immutable.',
      'dict preserves insertion order (CPython 3.7+) and uses compact open-addressing hash tables for O(1) average lookup.',
      'heapq implements a Min-Heap on a regular Python list; negate numbers for Max-Heap.',
      'Generators (`yield`) compute sequences lazily in O(1) auxiliary memory.',
    ],
    rapidFireQa: [
      { q: 'Shallow copy vs Deep copy?', a: 'copy.copy() duplicates outer container references; copy.deepcopy() recursively clones nested objects.' },
      { q: 'What is the GIL?', a: 'Global Interpreter Lock ensures one thread executes Python bytecode at a time per CPython process.' },
    ],
    mcqs: [
      {
        id: 'cs-py-1',
        question: 'Which operation in Python has O(1) average time complexity?',
        options: ['list.pop(0)', 'x in list', 'x in set', 'list.insert(0, x)'],
        correctIndex: 2,
        explanation: 'Python sets are hash tables, making membership `x in set` O(1) average time.',
      },
      {
        id: 'cs-py-2',
        question: 'What is the output of `[x * x for x in range(3)]`?',
        options: ['[1, 4, 9]', '[0, 1, 4]', '(0, 1, 4)', '[0, 1, 4, 9]'],
        correctIndex: 1,
        explanation: 'range(3) yields 0, 1, 2, producing [0, 1, 4].',
      },
      {
        id: 'cs-py-3',
        question: 'Which standard module provides double-ended O(1) append/popleft queues?',
        options: ['heapq', 'collections.deque', 'bisect', 'itertools'],
        correctIndex: 1,
        explanation: 'collections.deque supports O(1) append and popleft on both ends.',
      },
    ],
  },
  {
    id: 'oops',
    title: 'Object-Oriented Programming (OOPs)',
    tagline: 'Encapsulation, Inheritance, Polymorphism, Abstraction & SOLID',
    keyPoints: [
      'Encapsulation bundles state with methods and restricts direct field mutation via access modifiers.',
      'Compile-time Polymorphism = method overloading; Runtime Polymorphism = method overriding via dynamic dispatch (vtable).',
      'Abstract classes can hold concrete state and constructors; Interfaces define contracts and support multiple inheritance of type.',
      'SOLID principles: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion.',
    ],
    rapidFireQa: [
      { q: 'Composition vs Inheritance?', a: 'Prefer composition ("has-a") over inheritance ("is-a") to avoid fragile base class coupling.' },
      { q: 'What is Diamond Problem?', a: 'Ambiguity when a class inherits from two parents that share a common ancestor method; resolved via interfaces or C3 MRO.' },
    ],
    mcqs: [
      {
        id: 'cs-oops-1',
        question: 'Method overriding is an example of which OOP concept?',
        options: ['Compile-time polymorphism', 'Runtime polymorphism', 'Data hiding', 'Operator overloading'],
        correctIndex: 1,
        explanation: 'Method overriding resolves the target implementation dynamically at runtime based on object type.',
      },
      {
        id: 'cs-oops-2',
        question: 'Which SOLID principle states that subclasses should be substitutable for their base types?',
        options: ['Open-Closed', 'Liskov Substitution', 'Interface Segregation', 'Dependency Inversion'],
        correctIndex: 1,
        explanation: 'Liskov Substitution Principle (LSP) ensures subtypes honor base-class contracts.',
      },
      {
        id: 'cs-oops-3',
        question: 'Which relationship best represents a Car and an Engine?',
        options: ['Inheritance (is-a)', 'Composition (has-a)', 'Polymorphism', 'Static binding'],
        correctIndex: 1,
        explanation: 'A Car "has-a" Engine, which models composition.',
      },
    ],
  },
  {
    id: 'dbms',
    title: 'DBMS & Transactions',
    tagline: 'ACID, Normalization (1NF–BCNF), Indexing (B+ Trees) & Concurrency',
    keyPoints: [
      'ACID properties: Atomicity (all or nothing), Consistency (valid invariants), Isolation (concurrent independence), Durability (committed persists).',
      'Normalization eliminates redundancy: 1NF (atomic), 2NF (no partial dependency), 3NF (no transitive dependency), BCNF (every determinant is a superkey).',
      'B+ Trees store all data pointers in linked leaf nodes, making range scans and disk block reads highly efficient.',
      'Isolation anomalies: Dirty Read, Non-Repeatable Read, Phantom Read.',
    ],
    rapidFireQa: [
      { q: 'Why B+ Tree instead of Hash index for SQL?', a: 'B+ Trees support sorted order and range queries (`BETWEEN`, `>`), whereas hash indexes only handle equality.' },
      { q: 'Clustered vs Non-Clustered Index?', a: 'Clustered index dictates physical row storage order (1 per table); non-clustered stores pointers separately.' },
    ],
    mcqs: [
      {
        id: 'cs-dbms-1',
        question: 'Which normal form removes transitive functional dependencies of non-prime attributes?',
        options: ['1NF', '2NF', '3NF', '4NF'],
        correctIndex: 2,
        explanation: 'Third Normal Form (3NF) removes transitive dependencies on candidate keys.',
      },
      {
        id: 'cs-dbms-2',
        question: 'Which ACID property ensures committed updates survive a sudden power failure?',
        options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
        correctIndex: 3,
        explanation: 'Durability guarantees persisted transaction logs (WAL) survive crashes.',
      },
      {
        id: 'cs-dbms-3',
        question: 'In a B+ Tree index, where are actual record pointers / rows stored?',
        options: ['Root node only', 'All internal nodes', 'Leaf nodes only', 'Hash buckets'],
        correctIndex: 2,
        explanation: 'In B+ Trees, internal nodes hold routing keys while leaf nodes hold data/pointers and link sequentially.',
      },
    ],
  },
  {
    id: 'os',
    title: 'Operating Systems',
    tagline: 'Processes vs Threads, CPU Scheduling, Deadlocks & Virtual Memory',
    keyPoints: [
      'Processes have isolated virtual address spaces; Threads inside one process share Heap and Code but have separate Stacks & Registers.',
      '4 Coffman conditions for Deadlock: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.',
      'Paging prevents external fragmentation; TLB caches page-table translations for fast virtual-to-physical lookup.',
      'Scheduling: FCFS, SJF (minimal avg wait), Round Robin (fair time-sharing), Multilevel Feedback Queue.',
    ],
    rapidFireQa: [
      { q: 'What is Thrashing?', a: 'Excessive paging where the CPU spends more time swapping pages between RAM and disk than executing instructions.' },
      { q: 'Mutex vs Semaphore?', a: 'Mutex enforces single-owner locking; Semaphore is a signaling counter supporting multiple permits or producer-consumer sync.' },
    ],
    mcqs: [
      {
        id: 'cs-os-1',
        question: 'Which segment is NOT shared among threads of the same process?',
        options: ['Heap memory', 'Global variables', 'Thread stack & registers', 'Open file descriptors'],
        correctIndex: 2,
        explanation: 'Each thread maintains its own private call stack and CPU register state.',
      },
      {
        id: 'cs-os-2',
        question: 'Which page replacement algorithm suffers from Belady’s Anomaly?',
        options: ['LRU', 'Optimal', 'FIFO', 'LFU'],
        correctIndex: 2,
        explanation: 'FIFO can incur MORE page faults when allocated additional frames (Belady’s Anomaly).',
      },
      {
        id: 'cs-os-3',
        question: 'All 4 Coffman conditions must hold simultaneously for which OS state?',
        options: ['Context Switch', 'Deadlock', 'Starvation', 'Thrashing'],
        correctIndex: 1,
        explanation: 'Breaking any one of the 4 Coffman conditions prevents deadlock.',
      },
    ],
  },
  {
    id: 'cn',
    title: 'Computer Networks',
    tagline: 'OSI & TCP/IP Layers, TCP 3-Way Handshake, HTTP, DNS & Subnetting',
    keyPoints: [
      'OSI 7 layers: Physical, Data Link, Network (IP), Transport (TCP/UDP), Session, Presentation, Application (HTTP/DNS).',
      'TCP provides reliable ordered streams (SYN -> SYN-ACK -> ACK, congestion control); UDP is connectionless low-overhead.',
      'DNS resolves domain names over UDP port 53 (TCP for zone transfers/large responses); HTTPS runs TLS over TCP port 443.',
      'ARP maps IPv4 addresses to MAC addresses inside a LAN.',
    ],
    rapidFireQa: [
      { q: 'TCP vs UDP?', a: 'TCP guarantees delivery and order (HTTP, SSH); UDP prioritizes low latency (DNS, video streaming, gaming).' },
      { q: 'What happens when you type a URL?', a: 'DNS lookup -> TCP 3-way handshake -> TLS handshake -> HTTP GET request -> Server response & rendering.' },
    ],
    mcqs: [
      {
        id: 'cs-cn-1',
        question: 'Which OSI layer handles logical IP addressing and packet routing?',
        options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
        correctIndex: 1,
        explanation: 'The Network Layer (Layer 3) manages IP addresses and routing between networks.',
      },
      {
        id: 'cs-cn-2',
        question: 'Which protocol resolves an IPv4 address to its hardware MAC address on a LAN?',
        options: ['DNS', 'DHCP', 'ARP', 'ICMP'],
        correctIndex: 2,
        explanation: 'Address Resolution Protocol (ARP) discovers MAC addresses from local IP addresses.',
      },
      {
        id: 'cs-cn-3',
        question: 'What is the default TCP port for HTTPS?',
        options: ['22', '53', '80', '443'],
        correctIndex: 3,
        explanation: 'HTTPS uses port 443 (HTTP uses 80, SSH uses 22, DNS uses 53).',
      },
    ],
  },
  {
    id: 'sql',
    title: 'SQL Queries & Optimization',
    tagline: 'JOINS, GROUP BY / HAVING, Window Functions & Subqueries',
    keyPoints: [
      'SQL logical execution order: FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
      'WHERE filters raw rows before aggregation; HAVING filters grouped buckets after GROUP BY.',
      'Window functions (`ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`) compute rankings without collapsing rows.',
      'INNER JOIN returns matches; LEFT JOIN keeps all left rows with NULLs for unmatched right rows.',
    ],
    rapidFireQa: [
      { q: 'RANK() vs DENSE_RANK()?', a: 'With ties (100, 100, 90), RANK produces 1, 1, 3 while DENSE_RANK produces 1, 1, 2.' },
      { q: 'Find 2nd highest salary?', a: 'Use `SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp);` or DENSE_RANK().' },
    ],
    mcqs: [
      {
        id: 'cs-sql-1',
        question: 'Which clause filters aggregated groups rather than individual rows?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'ON'],
        correctIndex: 1,
        explanation: 'HAVING applies conditions after GROUP BY aggregations are computed.',
      },
      {
        id: 'cs-sql-2',
        question: 'Which command deletes all rows quickly without logging individual row deletions?',
        options: ['DELETE', 'TRUNCATE', 'DROP', 'REMOVE'],
        correctIndex: 1,
        explanation: 'TRUNCATE deallocates table data pages (DDL) while keeping table schema intact.',
      },
      {
        id: 'cs-sql-3',
        question: 'In `SELECT DENSE_RANK() OVER (ORDER BY score DESC)` for scores [95, 95, 88], what rank gets 88?',
        options: ['1', '2', '3', '4'],
        correctIndex: 1,
        explanation: 'DENSE_RANK leaves no gaps after ties: 95 gets 1, 95 gets 1, and 88 gets 2.',
      },
    ],
  },
];
