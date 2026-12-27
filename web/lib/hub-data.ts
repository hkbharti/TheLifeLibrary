export type DsaSemanticLink = {
  targetType: 'dsa' | 'book';
  targetId: string;
  title: string;
  score: string;
};

export type DsaEntry = {
  id: string;
  title: string;
  platform: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  timeComplexity: string;
  spaceComplexity: string;
  publicSummary: string;
  keywords: string[];
  approach: string;
  edgeCases: string;
  javaCode: string;
  pythonCode: string;
  semanticLinks: DsaSemanticLink[];
};

export type BookChapter = {
  id?: number;
  title: string;
  summary: string;
  linkedNoteSlug?: string | null;
  linkedProjectSlug?: string | null;
};

export type BookQuote = {
  quote: string;
  context?: string;
};

export type BookActionStep = {
  step: string;
  title: string;
  action: string;
  cadence?: string;
};

export type BookVocab = {
  term: string;
  meaning: string;
  example?: string;
};

export type BookSession = {
  id: number;
  sessionDate: string;
  pagesRead: number;
  minutes: number;
  note: string;
};

export type BookItem = {
  dbId?: number;
  id: string;
  title: string;
  author: string;
  status: 'Reading' | 'Completed' | 'Queued';
  currentPage: number;
  totalPages: number;
  rating: number;
  accentColor: string;
  category: string;
  publicTakeaway: string;
  quote: string;
  completedAt?: string | null;
  chapterCount?: number;
  chapters: BookChapter[];
  sessions?: BookSession[];
  linkedDsaIds: string[];
  importantQuotes?: BookQuote[];
  lifeImplementation?: BookActionStep[];
  keyVocabulary?: BookVocab[];
};

export type HabitTrackingType = 'duration' | 'check' | 'quit' | 'count';

export type HabitIconName =
  | 'code-2'
  | 'book-open'
  | 'dumbbell'
  | 'server'
  | 'shield'
  | 'heart'
  | 'flame'
  | 'brain'
  | 'moon'
  | 'sparkles';

export const HABIT_CATEGORY_PRESETS = [
  'DSA',
  'Reading',
  'Fitness',
  'Health & Quit',
  'Mindfulness',
  'Career',
  'Hobbies',
] as const;

export const HABIT_MOODS = [
  { key: 'Strong', label: '🔥 Strong' },
  { key: 'Steady', label: '🙂 Steady' },
  { key: 'Tough', label: '😅 Tough' },
] as const;

export const HABIT_ICON_OPTIONS: { value: HabitIconName; label: string }[] = [
  { value: 'code-2', label: 'Code (DSA / Dev)' },
  { value: 'book-open', label: 'Book (Reading)' },
  { value: 'dumbbell', label: 'Fitness / Workout' },
  { value: 'shield', label: 'Shield (Quit / Clean)' },
  { value: 'heart', label: 'Health / Wellness' },
  { value: 'flame', label: 'Flame (Daily Fire)' },
  { value: 'brain', label: 'Mindfulness / Focus' },
  { value: 'moon', label: 'Sleep / Evening' },
  { value: 'server', label: 'Systems / Infra' },
  { value: 'sparkles', label: 'General / Hobby' },
];

export type HabitSessionItem = {
  id: number;
  sessionDate: string;
  minutes: number;
  note: string;
  mood?: string;
  status?: 'done' | 'slip';
};

export type HabitTrack = {
  dbId?: number;
  id: string;
  name: string;
  category: string;
  trackingType?: HabitTrackingType;
  unitLabel?: string;
  isPrivate?: boolean;
  loggedToday?: boolean;
  streak: number;
  longestStreak?: number;
  weeklyTargetMins: number;
  weeklyActualMins: number;
  accentColor: string;
  icon: HabitIconName;
  lastSession: string;
};

export type HeatmapDay = {
  date: string;
  dsa: number;
  reading: number;
  hobbies: number;
};

export type SemanticMatch = {
  type: 'dsa' | 'book' | 'resume';
  id: string;
  badge: string;
  title: string;
  snippet: string;
  meta: string;
  score: number;
};

export const VAULT_CATEGORIES = [
  'All',
  'Dynamic Programming',
  'Graphs',
  'Trees',
  'Sliding Window',
  'Binary Search',
  'DBMS & SQL',
  'NLP & ML',
  'Java Concurrency',
] as const;

export const INITIAL_DSA_ENTRIES: DsaEntry[] = [
  {
    id: 'merge-intervals',
    title: 'Merge Overlapping Intervals',
    platform: 'LeetCode #56',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    publicSummary: 'Optimal sweep-line interval consolidation used in calendar scheduling and time-series compaction.',
    keywords: ['overlapping intervals', 'sorting', 'sweep line', 'ranges', 'scheduling', 'dsa mastery'],
    approach:
      'Sort all intervals ascending by start timestamp. Initialize a merged list with the first interval. For each subsequent interval, if current.start <= lastMerged.end, merge by extending lastMerged.end = Math.max(lastMerged.end, current.end); otherwise push a new disjoint interval.',
    edgeCases: 'Nested ranges like [1,10] & [2,4], touching endpoints [1,3] & [3,5], and single-element arrays.',
    javaCode: `public int[][] merge(int[][] intervals) {
    if (intervals == null || intervals.length <= 1) return intervals;
    Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));

    List<int[]> merged = new ArrayList<>();
    int[] current = intervals[0];
    merged.add(current);

    for (int[] next : intervals) {
        if (next[0] <= current[1]) {
            current[1] = Math.max(current[1], next[1]);
        } else {
            current = next;
            merged.add(current);
        }
    }
    return merged.toArray(new int[merged.size()][]);
}`,
    pythonCode: `def merge(intervals: list[list[int]]) -> list[list[int]]:
    if not intervals:
        return []
    intervals.sort(key=lambda x: x[0])
    merged = [intervals[0]]

    for start, end in intervals[1:]:
        if start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged`,
    semanticLinks: [
      { targetType: 'dsa', targetId: 'course-schedule-ii', title: 'Course Schedule II (Topological Sort)', score: '0.86' },
      { targetType: 'book', targetId: 'ddia', title: 'DDIA Ch. 3: LSM-Trees & SSTable Compaction', score: '0.84' },
    ],
  },
  {
    id: 'coin-change-dp',
    title: 'Coin Change — Minimum Denominations',
    platform: 'LeetCode #322',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    timeComplexity: 'O(S · N)',
    spaceComplexity: 'O(S)',
    publicSummary: 'Bottom-up unbounded knapsack DP achieving linear space state transitions.',
    keywords: ['dynamic programming', 'dp', 'knapsack', 'bottom up', 'memoization', 'optimization', 'dsa mastery'],
    approach:
      'Define dp[a] as the minimum number of coins required to form amount a. Initialize dp[0] = 0 and all other entries to amount + 1 (infinity sentinel). Transition: dp[a] = Math.min(dp[a], 1 + dp[a - coin]) for every coin <= a.',
    edgeCases: 'Amount = 0 returns 0; unreachable target amount returns -1; guard against integer overflow.',
    javaCode: `public int coinChange(int[] coins, int amount) {
    int max = amount + 1;
    int[] dp = new int[max];
    Arrays.fill(dp, max);
    dp[0] = 0;

    for (int a = 1; a <= amount; a++) {
        for (int coin : coins) {
            if (coin <= a) {
                dp[a] = Math.min(dp[a], 1 + dp[a - coin]);
            }
        }
    }
    return dp[amount] > amount ? -1 : dp[amount];
}`,
    pythonCode: `def coin_change(coins: list[int], amount: int) -> int:
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0

    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                dp[a] = min(dp[a], 1 + dp[a - coin])
    return -1 if dp[amount] > amount else dp[amount]`,
    semanticLinks: [
      { targetType: 'dsa', targetId: 'koko-bananas', title: 'Koko Eating Bananas (Binary Search on Answer)', score: '0.83' },
      { targetType: 'book', targetId: 'effective-java', title: 'Effective Java: Primitive Arrays vs Boxed Types', score: '0.79' },
    ],
  },
  {
    id: 'course-schedule-ii',
    title: 'Course Schedule II (Topological Sort)',
    platform: 'LeetCode #210',
    difficulty: 'Medium',
    topic: 'Graphs',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    publicSummary: 'Kahn’s BFS topological ordering for DAG build pipelines and cycle detection.',
    keywords: ['graphs', 'topological sort', 'kahn algorithm', 'bfs', 'dag', 'cycle detection', 'dsa mastery'],
    approach:
      'Construct a directed adjacency list from prerequisites and track each vertex in-degree. Enqueue all zero in-degree vertices into a FIFO queue. Pop vertices iteratively, decrementing neighbor in-degrees. If processed count < numCourses, a cyclic dependency exists.',
    edgeCases: 'Disconnected subgraphs, cyclic dependencies returning empty int[0], and zero prerequisites.',
    javaCode: `public int[] findOrder(int numCourses, int[][] prerequisites) {
    List<List<Integer>> adj = new ArrayList<>();
    int[] inDegree = new int[numCourses];
    for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());

    for (int[] pre : prerequisites) {
        adj.get(pre[1]).add(pre[0]);
        inDegree[pre[0]]++;
    }

    Queue<Integer> q = new ArrayDeque<>();
    for (int i = 0; i < numCourses; i++) {
        if (inDegree[i] == 0) q.offer(i);
    }

    int[] order = new int[numCourses];
    int idx = 0;
    while (!q.isEmpty()) {
        int curr = q.poll();
        order[idx++] = curr;
        for (int nxt : adj.get(curr)) {
            if (--inDegree[nxt] == 0) q.offer(nxt);
        }
    }
    return idx == numCourses ? order : new int[0];
}`,
    pythonCode: `from collections import deque

def find_order(num_courses: int, prerequisites: list[list[int]]) -> list[int]:
    adj = [[] for _ in range(num_courses)]
    in_degree = [0] * num_courses
    for dest, src in prerequisites:
        adj[src].append(dest)
        in_degree[dest] += 1

    q = deque([i for i in range(num_courses) if in_degree[i] == 0])
    order = []
    while q:
        curr = q.popleft()
        order.append(curr)
        for nxt in adj[curr]:
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                q.append(nxt)
    return order if len(order) == num_courses else []`,
    semanticLinks: [
      { targetType: 'dsa', targetId: 'lca-bst', title: 'Lowest Common Ancestor in Binary Tree', score: '0.85' },
      { targetType: 'book', targetId: 'ostep', title: 'OSTEP: Deadlock Detection & Resource Dependency Graphs', score: '0.88' },
    ],
  },
  {
    id: 'lca-bst',
    title: 'Lowest Common Ancestor in Binary Tree',
    platform: 'LeetCode #236',
    difficulty: 'Medium',
    topic: 'Trees',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(H)',
    publicSummary: 'Single-pass post-order DFS resolving hierarchical ancestry in linear time.',
    keywords: ['trees', 'binary tree', 'dfs', 'recursion', 'postorder', 'ancestor', 'dsa mastery'],
    approach:
      'Execute a post-order DFS traversal returning p or q as soon as either target node is encountered. At any ancestor node, if both left and right recursive calls return non-null references, the current node is the Lowest Common Ancestor.',
    edgeCases: 'One target node is a direct descendant of the other target node; skewed tree depth O(N).',
    javaCode: `public TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) {
        return root;
    }
    TreeNode left = lowestCommonAncestor(root.left, p, q);
    TreeNode right = lowestCommonAncestor(root.right, p, q);

    if (left != null && right != null) return root;
    return (left != null) ? left : right;
}`,
    pythonCode: `def lowest_common_ancestor(root, p, q):
    if not root or root == p or root == q:
        return root
    left = lowest_common_ancestor(root.left, p, q)
    right = lowest_common_ancestor(root.right, p, q)
    if left and right:
        return root
    return left if left else right`,
    semanticLinks: [
      { targetType: 'dsa', targetId: 'course-schedule-ii', title: 'Course Schedule II (Topological Sort)', score: '0.85' },
      { targetType: 'dsa', targetId: 'sql-composite-indexing', title: 'B-Tree Composite Indexing & Query Plans', score: '0.81' },
    ],
  },
  {
    id: 'koko-bananas',
    title: 'Koko Eating Bananas (Binary Search on Answer)',
    platform: 'LeetCode #875',
    difficulty: 'Medium',
    topic: 'Binary Search',
    timeComplexity: 'O(N log M)',
    spaceComplexity: 'O(1)',
    publicSummary: 'Monotonic predicate binary search optimizing throughput bounds in O(1) auxiliary space.',
    keywords: ['binary search', 'monotonic predicate', 'search space', 'optimization', 'ceil division', 'dsa mastery'],
    approach:
      'Recognize that feasibility f(k) is monotonic: if speed k finishes within h hours, any speed > k also succeeds. Binary search on [1, max(piles)] using integer ceiling division (pile + mid - 1) / mid to locate the minimum feasible rate.',
    edgeCases: 'Large pile sums overflowing 32-bit int when summing hours — always accumulate total hours in long.',
    javaCode: `public int minEatingSpeed(int[] piles, int h) {
    int low = 1, high = 0;
    for (int p : piles) high = Math.max(high, p);

    while (low < high) {
        int mid = low + (high - low) / 2;
        long hours = 0;
        for (int p : piles) {
            hours += (p + mid - 1) / mid;
        }
        if (hours <= h) high = mid;
        else low = mid + 1;
    }
    return low;
}`,
    pythonCode: `def min_eating_speed(piles: list[int], h: int) -> int:
    low, high = 1, max(piles)
    while low < high:
        mid = (low + high) // 2
        hours = sum((p + mid - 1) // mid for p in piles)
        if hours <= h:
            high = mid
        else:
            low = mid + 1
    return low`,
    semanticLinks: [
      { targetType: 'dsa', targetId: 'coin-change-dp', title: 'Coin Change — Minimum Denominations', score: '0.83' },
      { targetType: 'dsa', targetId: 'merge-intervals', title: 'Merge Overlapping Intervals', score: '0.78' },
    ],
  },
  {
    id: 'sql-composite-indexing',
    title: 'B-Tree Composite Indexing & Window Deduplication',
    platform: 'DBMS & SQL Lab',
    difficulty: 'Hard',
    topic: 'DBMS & SQL',
    timeComplexity: 'O(log N)',
    spaceComplexity: 'O(N)',
    publicSummary: 'Composite B-Tree selectivity tuning and window-function archival deduplication for Oracle/MySQL.',
    keywords: ['dbms', 'sql', 'oracle', 'mysql', 'b-tree', 'index', 'window functions', 'archival', 'partition', 'distributed systems'],
    approach:
      'Order composite B-Tree index columns from highest-selectivity equality predicates to range/sort columns (tenant_id, status, created_at). For archival deduplication in Oracle/MySQL, use ROW_NUMBER() OVER (PARTITION BY entity_key ORDER BY updated_at DESC) to retain the latest snapshot cleanly.',
    edgeCases: 'Leading-column index skip scans, NULL sorting behavior, and avoiding function wraps on indexed columns.',
    javaCode: `// Spring Data JPA / Native SQL Archival Query Pattern
String archivalSql = """
    WITH RankedRecords AS (
        SELECT id, account_id, payload, created_at,
               ROW_NUMBER() OVER (
                   PARTITION BY account_id
                   ORDER BY created_at DESC
               ) AS rn
        FROM client_audit_events
        WHERE status = 'ARCHIVED'
    )
    SELECT id, account_id, payload, created_at
    FROM RankedRecords
    WHERE rn = 1
    """;`,
    pythonCode: `# SQLAlchemy / Analytical Window Deduplication
QUERY = """
SELECT id, account_id, payload, created_at
FROM (
    SELECT id, account_id, payload, created_at,
           ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY created_at DESC) AS rn
    FROM client_audit_events
    WHERE status = 'ARCHIVED'
) sub
WHERE rn = 1;
"""`,
    semanticLinks: [
      { targetType: 'book', targetId: 'ddia', title: 'DDIA Ch. 3: B-Trees vs LSM-Tree Storage Engines', score: '0.94' },
      { targetType: 'dsa', targetId: 'lca-bst', title: 'Lowest Common Ancestor in Binary Tree', score: '0.81' },
    ],
  },
  {
    id: 'nlp-semantic-embeddings',
    title: 'Dense Vector Embeddings & Cosine Similarity Retrieval',
    platform: 'NLP & ML Architecture',
    difficulty: 'Medium',
    topic: 'NLP & ML',
    timeComplexity: 'O(log N)',
    spaceComplexity: 'O(D · N)',
    publicSummary: '384-dim MiniLM ONNX embedding pipeline powering sub-25ms pgvector semantic search.',
    keywords: ['nlp', 'ml', 'embeddings', 'transformers', 'onnx', 'cosine similarity', 'pgvector', 'minilm'],
    approach:
      'Tokenize input text into subword WordPiece IDs, run a forward pass through a quantized 6-layer MiniLM Transformer exported to ONNX, apply mean pooling over token attention masks, and L2-normalize the 384-dimensional vector so dot product equals cosine similarity.',
    edgeCases: 'Truncating sequences > 512 tokens and zero-norm empty string guards before L2 normalization.',
    javaCode: `// Spring Boot RestClient Bridge to Python FastAPI ONNX Service
public float[] fetchEmbedding(String text) {
    EmbeddingResponse res = restClient.post()
        .uri("http://ml-service:8000/embed")
        .body(Map.of("text", text))
        .retrieve()
        .body(EmbeddingResponse.class);
    return res != null ? res.vector() : new float[384];
}`,
    pythonCode: `import numpy as np
import onnxruntime as ort

def l2_normalize(vec: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(vec, axis=-1, keepdims=True)
    return vec / np.maximum(norm, 1e-12)

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(l2_normalize(a), l2_normalize(b)))`,
    semanticLinks: [
      { targetType: 'book', targetId: 'nlp-transformers', title: 'NLP with Transformers: Bi-Encoders & Semantic Search', score: '0.96' },
      { targetType: 'dsa', targetId: 'java-virtual-threads', title: 'Java 21 Virtual Threads & Structured Concurrency', score: '0.84' },
    ],
  },
  {
    id: 'java-virtual-threads',
    title: 'Java 21 Virtual Threads & CompletableFuture Fan-Out',
    platform: 'Java Concurrency Lab',
    difficulty: 'Hard',
    topic: 'Java Concurrency',
    timeComplexity: 'O(1) Park',
    spaceComplexity: 'O(KB / Thread)',
    publicSummary: 'High-throughput Spring Boot I/O fan-out using Project Loom virtual threads without carrier pinning.',
    keywords: ['java 21', 'virtual threads', 'concurrency', 'loom', 'completablefuture', 'spring boot', 'spring security', 'java', 'throughput'],
    approach:
      'Use Executors.newVirtualThreadPerTaskExecutor() to execute blocking I/O calls (GitHub GraphQL + FastAPI ML inference) concurrently without pinning OS carrier threads. Avoid synchronized blocks around network I/O; prefer ReentrantLock to keep virtual threads mountable.',
    edgeCases: 'Thread-local memory bloat on millions of short-lived virtual threads and carrier pinning inside synchronized I/O.',
    javaCode: `public DashboardAggregate fetchConcurrently(String user) throws Exception {
    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
        Future<GitHubStats> ghFuture = executor.submit(() -> githubClient.getStats(user));
        Future<List<Note>> notesFuture = executor.submit(() -> noteRepo.findRecent(user));

        return new DashboardAggregate(ghFuture.get(), notesFuture.get());
    }
}`,
    pythonCode: `import asyncio

async def fetch_concurrently(user: str):
    gh_task = asyncio.create_task(github_client.get_stats(user))
    notes_task = asyncio.create_task(note_repo.find_recent(user))
    gh_stats, notes = await asyncio.gather(gh_task, notes_task)
    return {"github": gh_stats, "notes": notes}`,
    semanticLinks: [
      { targetType: 'book', targetId: 'effective-java', title: 'Effective Java: Concurrency & Executor Best Practices', score: '0.93' },
      { targetType: 'book', targetId: 'ostep', title: 'OSTEP: Threads, Locks & Event-Based Concurrency', score: '0.89' },
    ],
  },
];

export const INITIAL_BOOKS: BookItem[] = [
  {
    id: 'ddia',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    status: 'Reading',
    currentPage: 416,
    totalPages: 612,
    rating: 5,
    accentColor: '#6366F1',
    category: 'Distributed Systems',
    publicTakeaway: 'Balances LSM-Tree write throughput against B-Tree read predictability for resilient distributed storage.',
    quote:
      '“The major difference between a thing that might go wrong and a thing that cannot possibly go wrong is that when a thing that cannot possibly go wrong goes wrong it usually turns out to be impossible to get at or repair.”',
    chapters: [
      {
        title: 'Ch. 3 — Storage & Retrieval (LSM-Trees vs B-Trees)',
        summary:
          'Write-ahead logs (WAL) + SSTables optimize sequential write throughput via background compaction, whereas B-Trees offer predictable in-place page reads for transactional OLTP workloads.',
      },
      {
        title: 'Ch. 6 — Partitioning & Rebalancing',
        summary:
          'Hash-range partitioning prevents hot spots on monotonic keys; consistent hashing with virtual nodes bounds key migration during cluster scaling.',
      },
    ],
    linkedDsaIds: ['sql-composite-indexing', 'merge-intervals'],
  },
  {
    id: 'effective-java',
    title: 'Effective Java (3rd Ed.)',
    author: 'Joshua Bloch',
    status: 'Completed',
    currentPage: 416,
    totalPages: 416,
    rating: 5,
    accentColor: '#10B981',
    category: 'Java Engineering',
    publicTakeaway: 'Immutability, clean DTO design, and executor abstractions eliminate subtle concurrency bugs in Java services.',
    quote: '“Classes should be immutable unless there is a very good reason to make them mutable. Immutable classes are inherently thread-safe.”',
    chapters: [
      {
        title: 'Item 17 — Minimize Mutability',
        summary:
          'DTOs, configuration records, and cache keys should be immutable so concurrent Java 21 Virtual Threads never observe torn state.',
      },
      {
        title: 'Item 80 — Prefer Executors, Tasks, and Streams to Threads',
        summary: 'Decouple task submission from execution mechanics using ExecutorService and structured concurrency.',
      },
    ],
    linkedDsaIds: ['java-virtual-threads', 'coin-change-dp'],
  },
  {
    id: 'ostep',
    title: 'Operating Systems: Three Easy Pieces',
    author: 'Remzi & Andrea Arpaci-Dusseau',
    status: 'Reading',
    currentPage: 285,
    totalPages: 570,
    rating: 5,
    accentColor: '#F59E0B',
    category: 'Systems & OS',
    publicTakeaway: 'Deep grounding in CPU scheduling, virtual memory, and lock ordering directly informs backend performance.',
    quote: '“Virtualization, concurrency, and persistence form the three pillars upon which every reliable operating system is engineered.”',
    chapters: [
      {
        title: 'Ch. 7 & 8 — CPU Scheduling: SJF, STCF & MLFQ',
        summary:
          'Shortest Remaining Time First minimizes average turnaround time under preemption, while Multi-Level Feedback Queues balance interactive responsiveness without prior burst knowledge.',
      },
      {
        title: 'Ch. 32 — Common Concurrency Problems & Deadlocks',
        summary: 'Breaking circular wait via strict lock ordering prevents deadlocks across multi-threaded Java services.',
      },
    ],
    linkedDsaIds: ['course-schedule-ii', 'java-virtual-threads'],
  },
  {
    id: 'nlp-transformers',
    title: 'Natural Language Processing with Transformers',
    author: 'Lewis Tunstall, Leandro von Werra & Thomas Wolf',
    status: 'Reading',
    currentPage: 190,
    totalPages: 408,
    rating: 5,
    accentColor: '#8B5CF6',
    category: 'Applied AI / NLP',
    publicTakeaway: 'Bi-encoder embeddings quantized with ONNX Runtime unlock fast semantic search on modest CPU budgets.',
    quote:
      '“Bi-encoders map queries and documents independently into a dense vector space, enabling sub-millisecond approximate nearest neighbor search at scale.”',
    chapters: [
      {
        title: 'Ch. 7 — Question Answering & Dense Retrieval',
        summary:
          'Bi-encoder models like MiniLM-L6-v2 trade cross-attention granularity for massive retrieval speed when paired with HNSW vector indexes.',
      },
      {
        title: 'Ch. 8 — Making Transformers Efficient in Production (ONNX)',
        summary: 'Graph optimization and INT8/FP16 quantization via ONNX Runtime cut CPU inference latency by 3x without GPU overhead.',
      },
    ],
    linkedDsaIds: ['nlp-semantic-embeddings'],
  },
];

export const INITIAL_HABITS: HabitTrack[] = [
  {
    id: 'habit-dsa',
    name: 'Algorithmic Problem Solving (Java / Python)',
    category: 'DSA',
    streak: 18,
    weeklyTargetMins: 300,
    weeklyActualMins: 270,
    accentColor: '#6366F1',
    icon: 'code-2',
    lastSession: 'Merge Overlapping Intervals + Binary Search drills',
  },
  {
    id: 'habit-reading',
    name: 'Deep Technical Reading',
    category: 'Reading',
    streak: 12,
    weeklyTargetMins: 240,
    weeklyActualMins: 210,
    accentColor: '#10B981',
    icon: 'book-open',
    lastSession: 'DDIA Ch. 3 — LSM-Trees vs B-Trees (45m)',
  },
  {
    id: 'habit-hobbies',
    name: 'Strength Training, Running & Chess',
    category: 'Hobbies',
    streak: 8,
    weeklyTargetMins: 240,
    weeklyActualMins: 180,
    accentColor: '#F59E0B',
    icon: 'dumbbell',
    lastSession: '5km evening tempo run + 3 rapid chess games',
  },
  {
    id: 'habit-devops',
    name: 'System Design & CI/CD Lab',
    category: 'DSA',
    streak: 9,
    weeklyTargetMins: 120,
    weeklyActualMins: 90,
    accentColor: '#8B5CF6',
    icon: 'server',
    lastSession: 'Docker multi-stage JRE Alpine build optimization',
  },
];

export function generateHeatmapData(anchorIsoDate = '2026-12-14'): HeatmapDay[] {
  const data: HeatmapDay[] = [];
  const today = new Date(anchorIsoDate + 'T00:00:00Z');
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    const seed = (i * 2654435761) >>> 0;
    const r1 = (seed % 100) / 100;
    const r2 = ((seed >> 8) % 100) / 100;
    const r3 = ((seed >> 16) % 100) / 100;

    const isRecentStreak = i < 18;
    const dsaMins = isRecentStreak || r1 > 0.35 ? Math.floor(25 + r1 * 60) : 0;
    const readingMins = (isRecentStreak && i < 12) || r2 > 0.44 ? Math.floor(20 + r2 * 45) : 0;
    const hobbyMins = r3 > 0.5 ? Math.floor(25 + r3 * 45) : 0;

    data.push({ date: dateStr, dsa: dsaMins, reading: readingMins, hobbies: hobbyMins });
  }
  return data;
}

export const ARCH_NODE_SPECS = {
  client: {
    title: '01 // Client & PWA Layer — Next.js 16 (App Router) [LIVE]',
    badge: 'LIVE • SSR • PWA • First-Party OIDC Proxy',
    endpoint: 'https://thelifelibrary-web.onrender.com/*',
    latency: 'Route-Scoped SSR + 60s Public Cache',
    summary:
      'Installable Next.js 16 / React 19 PWA with route-scoped SSR, accessible feature-split dialogs, Vault autosave + revision diff viewer, and a unified first-party OIDC/API proxy (/oauth2/*, /login/oauth2/*, /api/owner/*) with timeouts and session-expiry handling.',
  },
  backend: {
    title: '02 // Core API & Security — Java 21 + Spring Boot 4 [LIVE]',
    badge: 'LIVE • Auth0 OIDC/JWT • Gzip • Transactional JDBC',
    endpoint: '/api/public/** & /api/owner/**',
    latency: 'Gzip JSON • Flat 2-Query Habits • FOR UPDATE Locks',
    summary:
      'Modular Java 21 monolith enforcing Dual-Tier Spring Security (first-party HUBSESSION + CSRF + JWT). Features transactional SELECT ... FOR UPDATE book progress, Vault version optimistic locking (409 Conflict), read-time timezone-aware habit streaks, Weekly Review aggregation, and JSON + Markdown/CSV ZIP workspace exports.',
  },
  data: {
    title: '03 // Data & Search Layer — PostgreSQL 16 + Flyway V1–V25 [LIVE]',
    badge: 'LIVE • 25 Flyway Migrations • 7 GIN FTS Indexes',
    endpoint: 'JDBC HikariCP • Flyway V1–V25 • websearch_to_tsquery',
    latency: 'Sub-5ms GIN FTS • 100% Hit@3 Technical Benchmark',
    summary:
      'Managed PostgreSQL 16 schema managed strictly via forward-only Flyway migrations (V1–V25) across Projects, Vault Notes + Revisions, Study Hub (spaced repetition + Backend, Microservices, Kafka, DevOps, CI/CD, SQL/DBMS, System Design & REST API curricula), Books (sequential chapters + structured overviews + Reading Journal), Flexible Habits, and Daily Journal. Indexed with 7 GIN to_tsvector indexes and validated via pg_dump/pg_restore rehearsals.',
  },
  cicd: {
    title: '04 // Immutable CI/CD & Cloud Hosting — GHCR + Render [LIVE]',
    badge: 'LIVE • GitHub Actions • 3-Container Smoke Test • Keep-Warm',
    endpoint: 'GitHub Actions -> GHCR (SHA tags) -> Render Deploy Hooks',
    latency: 'Zero-Rebuild Deploy • 10-Min Keep-Warm Ping • EmbeddedPostgres CI',
    summary:
      'Immutable artifact release pipeline: builds multi-stage non-root Docker images with transient-registry retry, runs an ephemeral 3-container smoke test (Postgres + API + Web verifying health, FTS, PWA manifest, and 401 RBAC gates), publishes SHA-tagged images to GHCR, auto-triggers Render deploy hooks, and keeps Render warm via scheduled 10-minute health pings.',
  },
} as const;

export const ASCII_BLUEPRINT_COMPACT = `+---------------------------------------------------------------+
|        01 // CLIENT & PWA (Next.js 16 + React 19) [LIVE]      |
|  [Public Portfolio (60s Cache)]  [Owner Mode + 1st-Party OIDC]|
+-------------------------------+-------------------------------+
                                | First-Party Proxy + Gzip JSON
                                v
+---------------------------------------------------------------+
|        02 // CORE API (Java 21 / Spring Boot 4) [LIVE]        |
|  [Auth0 OIDC/CSRF] [FOR UPDATE & Optimistic Locks] [ZIP/JSON] |
+---------------+-------------------------------+---------------+
                | Flyway V1-V25 + GIN FTS       | GitHub Actions
                v                               v
+-------------------------------+   +---------------------------+
| 03 // POSTGRESQL 16 [LIVE]    |   | 04 // CI/CD [LIVE]        |
| 10 Tables • 7 GIN FTS Indexes |   | Smoke Test -> GHCR ->     |
| Backup/Restore Rehearsed      |   | Render + Keep-Warm Ping   |
+-------------------------------+   +---------------------------+`;

export const ASCII_BLUEPRINT_FULL = `+-----------------------------------------------------------------------------+
|            01 // CLIENT & PWA LAYER (Next.js 16 / React 19) [LIVE]          |
|  [Public Portfolio (60s Cache)]   [Owner Workspace + First-Party OIDC Proxy]|
|  [PWA Manifest • Accessible Modals • Cmd+K Search • Vault Autosave & Diff]  |
+--------------------------------------+--------------------------------------+
                                       | HTTPS • First-Party HUBSESSION + CSRF
                                       | Shared owner-proxy.ts (Timeout + Gzip)
                                       v
+-----------------------------------------------------------------------------+
|            02 // CORE BACKEND API (Java 21 / Spring Boot 4) [LIVE]          |
|  +-------------------------+  +----------------------+  +----------------+  |
|  | Auth0 / OIDC + JWT RBAC |  | Transactional JDBC   |  | Weekly Review  |  |
|  | Strict /api/owner/**    |  | FOR UPDATE Books     |  | Spaced Rep.    |  |
|  | 401/403 SQL Isolation   |  | Optimistic Vault v++ |  | JSON & ZIP Out |  |
|  +-------------------------+  +----------+-----------+  +--------+-------+  |
+------------------------------------------|-----------------------|----------+
                      +--------------------+                       |
                      | HikariCP • Flyway V1-V25                   | Immutable
                      v                                            v Release
+-----------------------------------------+    +------------------------------+
| 03 // POSTGRESQL 16 & SEARCH [LIVE]     |    | 04 // CI/CD & HOSTING [LIVE] |
| - 10 relational tables (V1-V25)         |    | - Multi-stage non-root Docker|
| - 7 GIN to_tsvector FTS indexes         |    | - 3-container smoke test     |
| - 100% Hit@3 lexical relevance suite    |    | - SHA-tagged GHCR -> Render  |
| - pg_dump / pg_restore rehearsed        |    | - 10-min Keep-Warm health CRON|
+-----------------------------------------+    +------------------------------+`;

export function buildSemanticMatches(
  query: string,
  dsaEntries: DsaEntry[],
  books: BookItem[],
  owner: boolean
): SemanticMatch[] {
  const tokens = query.toLowerCase().split(/\W+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const results: SemanticMatch[] = [];

  dsaEntries.forEach((d) => {
    const hay = `${d.title} ${d.topic} ${d.publicSummary} ${owner ? d.approach : ''} ${d.keywords.join(' ')}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > 0) {
      const score = Math.min(0.97, 0.8 + hits * 0.05);
      results.push({
        type: 'dsa',
        id: d.id,
        badge: owner ? 'DSA FULL CODE' : 'DSA OVERVIEW',
        title: d.title,
        snippet: owner ? d.approach : d.publicSummary,
        meta: `${d.topic} • ${d.timeComplexity}`,
        score,
      });
    }
  });

  books.forEach((b) => {
    const chapterHay = owner ? b.chapters.map((c) => `${c.title} ${c.summary}`).join(' ') : '';
    const hay = `${b.title} ${b.author} ${b.category} ${b.publicTakeaway} system design books ${chapterHay}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > 0) {
      const score = Math.min(0.96, 0.78 + hits * 0.06);
      results.push({
        type: 'book',
        id: b.id,
        badge: owner ? 'BOOK CHAPTERS' : 'BOOK OVERVIEW',
        title: b.title,
        snippet: b.publicTakeaway,
        meta: `${b.author} • ${b.category}`,
        score,
      });
    }
  });

  const expHay =
    'tata consultancy services tcs spring boot spring security java 21 jenkins docker ci/cd bash 99% reliability team of the year delivery metabrix labs distributed systems pgvector';
  const expHits = tokens.filter((t) => expHay.includes(t)).length;
  if (expHits > 0) {
    results.push({
      type: 'resume',
      id: 'overview',
      badge: 'EXPERIENCE & ARCH',
      title: 'TCS Java/Spring Boot Production Engineering & CI/CD',
      snippet:
        '99% production reliability, -40% Bash deployment effort, +30% Jenkins/Docker release velocity, 2× Team of the Year awards.',
      meta: 'Public Portfolio • Verified Impact',
      score: Math.min(0.95, 0.82 + expHits * 0.04),
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

export function highlightCodeHtml(raw: string): string {
  let code = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  code = code.replace(/(\/\/.*|#.*)/g, '<span class="tok-com">$1</span>');
  code = code.replace(
    /\b(public|private|static|final|class|return|if|else|for|while|new|void|def|import|from|in|try|var|SELECT|FROM|WHERE|WITH|AS|OVER|PARTITION|BY|ORDER|DESC)\b/g,
    '<span class="tok-kw">$1</span>'
  );
  code = code.replace(
    /\b(int|long|float|boolean|String|List|ArrayList|Map|Queue|ArrayDeque|Arrays|Comparator|Math|TreeNode|PriorityQueue|Executors|Future)\b/g,
    '<span class="tok-type">$1</span>'
  );
  code = code.replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
  return code;
}
