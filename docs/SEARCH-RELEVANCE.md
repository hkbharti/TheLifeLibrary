# Search Relevance Benchmark & `pgvector` Decision Record

This benchmark measures current PostgreSQL Full-Text Search (`to_tsvector('english', ...)` + `websearch_to_tsquery` + title/tag scoring in `SearchController`) against 15 representative queries executed in [`SearchRelevanceTest.java`](../api/src/test/java/dev/hrishikesh/hub/SearchRelevanceTest.java) on live `EmbeddedPostgres` with Flyway migrations `V1`–`V14`.

## Reproducing the Benchmark
```powershell
$env:JAVA_HOME='D:\Projects\TheLifeLibrary\.local\jdk-21.0.13.1+2'
.\.local\maven\bin\mvn.cmd -o -f api/pom.xml -B test "-Dtest=SearchRelevanceTest"
```

---

## Measured Results (Baseline: PostgreSQL FTS Only)

### Summary Metrics

| Query Bucket | Queries | Hit@3 | MRR | Zero-Result Rate |
| --- | :---: | :---: | :---: | :---: |
| **Bucket A — Technical / Lexical / Stemmed** | 10 | **10 / 10 (100%)** | **0.950** | **0 / 10 (0%)** |
| **Bucket B — Conceptual / Paraphrase / Synonyms** | 5 | **0 / 5 (0%)** | **0.000** | **5 / 5 (100%)** |

### Query-by-Query Breakdown

| # | Bucket | Query | Expected Target | Observed Rank | Hits | Top-1 Result |
| :-: | --- | --- | --- | :-: | :-: | --- |
| 1 | Lexical | `cpu scheduling round robin` | CPU Scheduling Visualizer v2 | 1 | 1 | CPU Scheduling Visualizer v2 |
| 2 | Lexical | `lsm tree b-tree storage` | Designing Data-Intensive Applications | 1 | 1 | Designing Data-Intensive Applications |
| 3 | Lexical | `rate limiter token bucket` | Distributed Rate Limiter | 1 | 1 | Design a Distributed Rate Limiter |
| 4 | Lexical | `mvcc isolation anomalies` | ACID, Isolation Levels, MVCC | 1 | 1 | ACID, Isolation Levels, MVCC & Read Anomalies |
| 5 | Lexical | `idempotency retry post` | Idempotency / Retry Study Note | 2 | 2 | PUT vs PATCH vs POST — duplicate payments on retries |
| 6 | Lexical | `virtual threads carrier pinning` | Java 21 Virtual Threads | 1 | 1 | Java 21 Virtual Threads (Project Loom) |
| 7 | Lexical | `transactional outbox kafka` | Transactional Outbox Pattern | 1 | 1 | Delivery Semantics & The Transactional Outbox Pattern |
| 8 | Lexical | `zero downtime flyway migration` | Zero-downtime Flyway releases | 1 | 1 | How do you ship zero-downtime releases with Flyway |
| 9 | Lexical | `hashmap concurrenthashmap treeification` | HashMap vs ConcurrentHashMap | 1 | 1 | HashMap vs ConcurrentHashMap Internals |
| 10 | Lexical | `non-root multistage docker` | Production Dockerfiles | 1 | 1 | Production Dockerfiles: Multi-Stage Builds |
| 11 | Semantic | `prevent duplicate payment charges on flaky mobile network` | Idempotency / Retry | -1 | 0 | *(none)* |
| 12 | Semantic | `avoid dropping live traffic during schema upgrade` | Zero-downtime Flyway | -1 | 0 | *(none)* |
| 13 | Semantic | `memory pause latency tuning in java runtime` | JVM Memory Model & GC | -1 | 0 | *(none)* |
| 14 | Semantic | `keep database and message broker consistent without two phase commit` | Transactional Outbox | -1 | 0 | *(none)* |
| 15 | Semantic | `stop struggling downstream microservice from crashing callers` | Microservices Resilience | -1 | 0 | *(none)* |

---

## Engineering Conclusion: Should We Add `pgvector` Now?

1. **For known keywords, tech terms, tags, and dates — PostgreSQL FTS is already excellent (`100% Hit@3`, `0.950 MRR`).** Adding `pgvector` infrastructure does not improve exact technical lookups and would add unnecessary deployment overhead today on a Render free/starter tier.
2. **Where lexical search genuinely breaks (`0/5` on Bucket B):** `websearch_to_tsquery` implicitly `AND`s every non-stopword token. When a user writes a natural-language question using synonyms or paraphrases (*"flaky mobile network"*, *"schema upgrade"*, *"two phase commit"*), a single unseen word causes **0 results**.
3. **Recommended phased path:**
   - **Phase 1 (Zero extra services):** Add a relaxed `OR`-fallback `tsquery` (triggered only when strict `AND` returns 0 hits) plus `pg_trgm` for typo tolerance, then re-run `SearchRelevanceTest` to measure how much of Bucket B improves for free.
   - **Phase 2 (`pgvector` Hybrid RRF):** Introduce `pgvector` HNSW embeddings (`all-MiniLM-L6-v2`) combined with PostgreSQL FTS via Reciprocal Rank Fusion once the personal corpus grows past ~200 notes/journal entries and natural-language recall justifies maintaining an embedding worker. Keep `SearchRelevanceTest` as the regression gate ensuring Bucket A stays `>= 90% Hit@3` while lifting Bucket B.
