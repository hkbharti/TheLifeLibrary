-- =========================================================================
-- V26: ADD FLAGSHIP PROJECT — SENTINELLEDGER (REAL-TIME BANKING FRAUD & COMPLIANCE AI)
-- =========================================================================

INSERT INTO project_item (
    slug, title, tagline, category, collection_name, status_label, timeframe, metric_badge,
    summary, problem, architecture, outcomes, tech_stack, preview_type, preview_snippet,
    repo_url, demo_url, featured, sort_order, published_at, updated_at
) VALUES (
    'sentinel-ledger',
    'SentinelLedger — Real-Time Banking Fraud & Compliance AI',
    'Java 21 / Spring Boot in-process ONNX Runtime scoring engine (<20ms P99) + Python TreeSHAP/PSI drift worker + PostgreSQL pgvector Hybrid RAG SAR Copilot',
    'FLAGSHIP FINTECH & AI SYSTEM',
    'Core Systems',
    'LIVE ON RENDER',
    '2025 – Present',
    '0.9428 PR-AUC • 18.96ms P99',
    'Production real-time banking fraud detection, explainable risk, and compliance AI platform. Scores 100% of incoming banking transactions in-process inside Java 21 Virtual Threads using ONNX Runtime (LightGBM + Isolation Forest) at 1,439.8 TPS and 18.96 ms P99, while routing the ~1–3% flagged REVIEW/BLOCK alerts to a Python FastAPI TreeSHAP explainability + PSI drift worker and a PostgreSQL pgvector + tsvector Hybrid RAG Suspicious Activity Report (SAR) copilot.',
    'Banking fraud pipelines often fail in production by putting Python ML services directly on the synchronous payment hot path (causing 150ms+ tail latency), leaking future data during random train/test splits, or leaving compliance analysts with opaque black-box risk scores instead of auditable SHAP explanations and grounded regulatory SAR drafts.',
    'Hot-Path vs. Cold-Path architecture: 100% of transactions score in-process inside the Java 21 / Spring Boot JVM via ONNX Runtime on Virtual Threads (zero Python network hops, 7.34e-8 Python-to-Java numerical parity across 20 golden fixtures). Only flagged ~2% alerts trigger the Python FastAPI worker for exact TreeSHAP feature attributions and Population Stability Index (PSI) drift checks. PostgreSQL 16 with pgvector + tsvector (Flyway-managed on Neon) stores ACID risk assessments, SHAP JSONB, and compliance policy embeddings queried via Reciprocal Rank Fusion (RRF) achieving 1.00 MRR.',
    E'0.9428 Test PR-AUC & 0.9981 ROC-AUC on a strict leakage-free chronological split (8,855 txns), hitting 94.12% fraud recall at 0.755% FPR\n18.96 ms P99 latency (7.95 ms P50) & 1,439.8 TPS concurrent throughput via Java 21 Virtual Threads + in-process ONNX Runtime\n7.34e-8 max Python LightGBM to Java 21 ONNX numerical parity verified by automated pytest + JUnit 5 CI quality gates\npgvector + tsvector Hybrid RAG SAR Copilot with Reciprocal Rank Fusion achieving 100% Recall@3 & 1.00 MRR (vs. 0.9583 vector-only) plus deterministic fallback',
    E'Java 21\nSpring Boot\nONNX Runtime\nPython\nLightGBM\nTreeSHAP\nFastAPI\nPostgreSQL (pgvector)\nFlyway\nNext.js\nDocker & CI/CD',
    'architecture',
    $ascii$+-----------------------------------------------------------------------------+
|            NEXT.JS ANALYST CONSOLE (Live Scoring • Model Health)            |
+--------------------------------------+--------------------------------------+
                                       | HTTPS JSON
                                       v
+-----------------------------------------------------------------------------+
|     JAVA 21 + SPRING BOOT API (Virtual Threads • In-Process ONNX Runtime)   |
|  [Hot Path: 100% Txns -> LightGBM + IsolationForest -> 18.96ms P99, 1440 TPS]|
|  [7.34e-8 Python<->Java Parity Gate • Hybrid RAG RRF (1.00 MRR)]            |
+------------------+-----------------------------------+----------------------+
                   | ACID + pgvector + tsvector        | Cold Path (~2% Flagged)
                   v                                   v
+-----------------------------------+   +-------------------------------------+
| POSTGRESQL 16 + PGVECTOR (Neon)   |   | PYTHON FASTAPI WORKER (Render)      |
| - Flyway versioned schema         |   | - Exact TreeSHAP Attributions       |
| - Risk ledger + SHAP JSONB        |   | - PSI Feature Drift Monitoring      |
| - Policy embeddings + RRF search  |   | - Gemini SAR Copilot + Fallback     |
+-----------------------------------+   +-------------------------------------+ $ascii$,
    'https://github.com/hkbharti/sentinel-ledger',
    'https://sentinel-ledger-web.onrender.com',
    true,
    5,
    now(),
    now()
)
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    tagline = EXCLUDED.tagline,
    category = EXCLUDED.category,
    collection_name = EXCLUDED.collection_name,
    status_label = EXCLUDED.status_label,
    timeframe = EXCLUDED.timeframe,
    metric_badge = EXCLUDED.metric_badge,
    summary = EXCLUDED.summary,
    problem = EXCLUDED.problem,
    architecture = EXCLUDED.architecture,
    outcomes = EXCLUDED.outcomes,
    tech_stack = EXCLUDED.tech_stack,
    preview_type = EXCLUDED.preview_type,
    preview_snippet = EXCLUDED.preview_snippet,
    repo_url = EXCLUDED.repo_url,
    demo_url = EXCLUDED.demo_url,
    featured = EXCLUDED.featured,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();
