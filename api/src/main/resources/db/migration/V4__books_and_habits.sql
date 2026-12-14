CREATE TABLE book_item (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text NOT NULL,
    author text NOT NULL,
    category text NOT NULL DEFAULT 'Engineering',
    status text NOT NULL DEFAULT 'Reading' CHECK (status IN ('Reading', 'Completed', 'Queued')),
    current_page integer NOT NULL DEFAULT 0 CHECK (current_page >= 0),
    total_pages integer NOT NULL DEFAULT 300 CHECK (total_pages > 0),
    rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
    accent_color text NOT NULL DEFAULT '#6366F1',
    public_takeaway text NOT NULL DEFAULT '',
    quote text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE book_chapter (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id bigint NOT NULL REFERENCES book_item(id) ON DELETE CASCADE,
    title text NOT NULL,
    summary text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE habit_track (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL,
    category text NOT NULL DEFAULT 'DSA',
    streak integer NOT NULL DEFAULT 0 CHECK (streak >= 0),
    weekly_target_mins integer NOT NULL DEFAULT 180 CHECK (weekly_target_mins > 0),
    weekly_actual_mins integer NOT NULL DEFAULT 0 CHECK (weekly_actual_mins >= 0),
    accent_color text NOT NULL DEFAULT '#6366F1',
    icon text NOT NULL DEFAULT 'code-2',
    last_session text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE habit_session (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    habit_id bigint NOT NULL REFERENCES habit_track(id) ON DELETE CASCADE,
    session_date date NOT NULL DEFAULT CURRENT_DATE,
    minutes integer NOT NULL CHECK (minutes > 0),
    note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO book_item (slug, title, author, category, status, current_page, total_pages, rating, accent_color, public_takeaway, quote)
VALUES
(
    'ddia',
    'Designing Data-Intensive Applications',
    'Martin Kleppmann',
    'Distributed Systems',
    'Reading',
    416,
    612,
    5,
    '#6366F1',
    'Balances LSM-Tree write throughput against B-Tree read predictability for resilient distributed storage.',
    'The major difference between a thing that might go wrong and a thing that cannot possibly go wrong is that when a thing that cannot possibly go wrong goes wrong it usually turns out to be impossible to get at or repair.'
),
(
    'effective-java',
    'Effective Java (3rd Ed.)',
    'Joshua Bloch',
    'Java Engineering',
    'Completed',
    416,
    416,
    5,
    '#10B981',
    'Immutability, clean DTO design, and executor abstractions eliminate subtle concurrency bugs in Java services.',
    'Classes should be immutable unless there is a very good reason to make them mutable. Immutable classes are inherently thread-safe.'
),
(
    'ostep',
    'Operating Systems: Three Easy Pieces',
    'Remzi & Andrea Arpaci-Dusseau',
    'Systems & OS',
    'Reading',
    285,
    570,
    5,
    '#F59E0B',
    'Deep grounding in CPU scheduling, virtual memory, and lock ordering directly informs backend performance.',
    'Virtualization, concurrency, and persistence form the three pillars upon which every reliable operating system is engineered.'
),
(
    'nlp-transformers',
    'Natural Language Processing with Transformers',
    'Lewis Tunstall, Leandro von Werra & Thomas Wolf',
    'Applied AI / NLP',
    'Reading',
    190,
    408,
    5,
    '#8B5CF6',
    'Bi-encoder embeddings quantized with ONNX Runtime unlock fast semantic search on modest CPU budgets.',
    'Bi-encoders map queries and documents independently into a dense vector space, enabling sub-millisecond approximate nearest neighbor search at scale.'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO book_chapter (book_id, title, summary)
SELECT id, 'Ch. 3 — Storage & Retrieval (LSM-Trees vs B-Trees)',
       'Write-ahead logs (WAL) + SSTables optimize sequential write throughput via background compaction, whereas B-Trees offer predictable in-place page reads for transactional OLTP workloads.'
FROM book_item WHERE slug = 'ddia';

INSERT INTO book_chapter (book_id, title, summary)
SELECT id, 'Ch. 6 — Partitioning & Rebalancing',
       'Hash-range partitioning prevents hot spots on monotonic keys; consistent hashing with virtual nodes bounds key migration during cluster scaling.'
FROM book_item WHERE slug = 'ddia';

INSERT INTO book_chapter (book_id, title, summary)
SELECT id, 'Item 17 — Minimize Mutability',
       'DTOs, configuration records, and cache keys should be immutable so concurrent Java 21 Virtual Threads never observe torn state.'
FROM book_item WHERE slug = 'effective-java';

INSERT INTO book_chapter (book_id, title, summary)
SELECT id, 'Ch. 7 & 8 — CPU Scheduling: SJF, STCF & MLFQ',
       'Shortest Remaining Time First minimizes average turnaround time under preemption, while Multi-Level Feedback Queues balance interactive responsiveness without prior burst knowledge.'
FROM book_item WHERE slug = 'ostep';

INSERT INTO book_chapter (book_id, title, summary)
SELECT id, 'Ch. 7 — Question Answering & Dense Retrieval',
       'Bi-encoder models like MiniLM-L6-v2 trade cross-attention granularity for massive retrieval speed when paired with HNSW vector indexes.'
FROM book_item WHERE slug = 'nlp-transformers';

INSERT INTO habit_track (slug, name, category, streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session)
VALUES
('habit-dsa', 'Algorithmic Problem Solving (Java / Python)', 'DSA', 18, 300, 270, '#6366F1', 'code-2', 'Merge Overlapping Intervals + Binary Search drills'),
('habit-reading', 'Deep Technical Reading', 'Reading', 12, 240, 210, '#10B981', 'book-open', 'DDIA Ch. 3 — LSM-Trees vs B-Trees (45m)'),
('habit-hobbies', 'Strength Training, Running & Chess', 'Hobbies', 8, 240, 180, '#F59E0B', 'dumbbell', '5km evening tempo run + 3 rapid chess games'),
('habit-devops', 'System Design & CI/CD Lab', 'DSA', 9, 120, 90, '#8B5CF6', 'server', 'Docker multi-stage JRE Alpine build optimization')
ON CONFLICT (slug) DO NOTHING;
