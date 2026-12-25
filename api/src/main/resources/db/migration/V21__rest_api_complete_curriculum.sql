-- =========================================================================
-- COMPLETE REST API & SPRING BOOT REST CURRICULUM (BEGINNER -> ADVANCED)
-- Synthesized from:
--   • Deep Dive into REST API Design (Software Developer Diaries)
--   • REST API Design & Validation in Spring Boot (Java is Awesome)
--   • Complete REST API Design (Sriniously)
--   • OpenAPI & Swagger in Spring Boot (Learn Programming With Vivek)
--   • Top 10 Spring Boot REST Best Practices (Amigoscode)
--   • E-Commerce REST API (Programming with Mosh) & Spring Boot 4 Best Practices
-- =========================================================================

-- Remove old starter REST API notes so there are zero duplicates
DELETE FROM study_note
WHERE topic = 'REST API'
  AND title IN (
      'REST Design Principles, Idempotency & Resource Modeling',
      'Pagination (Cursor vs Offset), Versioning & Caching Headers',
      'HTTP Status Codes & Method Cheat Sheet',
      'PUT vs PATCH vs POST — and how do you prevent duplicate payments on retries?',
      'REST vs GraphQL vs gRPC — when should you pick each?'
  );

WITH rest_notes(topic, kind, title, summary, content, difficulty, status, tags, sort_order) AS (
    VALUES
    -- 1. Foundations & Richardson Maturity Model
    (
        'REST API',
        'concept',
        'REST Architecture Foundations, 6 Constraints & Richardson Maturity Model',
        'Core REST architectural constraints (Roy Fielding) and the 4 levels of REST maturity from RPC to HATEOAS.',
        $md$### 1. What Makes an API Truly RESTful? (6 Constraints)
1. **Client–Server Separation:** UI (web/mobile) and backend data storage evolve independently.
2. **Stateless:** Every HTTP request carries **all** context needed to process it (auth token, params) — servers store zero client session state in RAM so they scale horizontally.
3. **Cacheable:** Responses declare whether they can be cached (`Cache-Control`, `ETag`) to cut latency and backend load.
4. **Uniform Interface:** Consistent resource URIs, standard HTTP methods, self-descriptive messages (`Content-Type`), and hypermedia links.
5. **Layered System:** Clients can't tell if they're talking directly to the origin or through a CDN, Load Balancer, or API Gateway.
6. **Code on Demand *(optional)*:** Server can return executable scripts to extend client logic.

### 2. Richardson Maturity Model (Interview Favorite!)
```text
Level 3: Hypermedia (HATEOAS)  -> Responses include next-action links (_links: self, cancel, pay)
Level 2: HTTP Verbs + Status   -> GET/POST/PUT/DELETE + proper 200/201/204/404/409  <-- Industry Standard!
Level 1: Resources             -> Separate URIs (/orders/42), but still all POST
Level 0: Swamp of POX / RPC    -> Single endpoint (POST /api) with action in body
```
- Most production Spring Boot APIs target **Level 2** (clean resources + proper HTTP verbs & status codes); use **Level 3 (HATEOAS)** when clients dynamically discover state-machine transitions.$md$,
        'Core',
        'To Revise',
        'fundamentals,rest,http,architecture',
        10
    ),

    -- 2. Resource Modeling, URI Design & Idempotency
    (
        'REST API',
        'concept',
        'Resource-Oriented URI Design, HTTP Methods, Safety & Idempotency',
        'Naming plural nouns, sub-resources, query parameters, and the Safe vs Idempotent HTTP method matrix.',
        $md$### 1. Resource-Oriented URI Rules
- **Use plural nouns, NEVER verbs:**
  - Bad: `POST /createOrder`, `GET /getUserById?id=42`
  - Good: `POST /api/v1/orders`, `GET /api/v1/users/42`
- **Use kebab-case & lowercase:** `/api/v1/order-items`, not `/OrderItems` or `/order_items`.
- **Nest sub-resources (max 2 levels deep):** `GET /api/v1/customers/42/orders`, `POST /api/v1/books/5/sessions`.
- **Use query params for filtering, sorting, searching & pagination:**
  - `GET /api/v1/products?category=electronics&minPrice=50&sort=-createdAt&limit=20`

### 2. Safety & Idempotency Matrix
```text
Method   Purpose                Safe (No Side Effects)?   Idempotent (N calls = 1 call)?
───────  ─────────────────────  ────────────────────────  ──────────────────────────────
GET      Read resource          YES                       YES
HEAD     Read headers only      YES                       YES
OPTIONS  CORS / allowed verbs   YES                       YES
PUT      Full replacement       NO                        YES
DELETE   Remove resource        NO                        YES (204 or 404 on retry)
PATCH    Partial update         NO                        Depends (set=YES, increment=NO)
POST     Create / trigger op    NO                        NO (use Idempotency-Key!)
```
- **Why Idempotency Matters:** On mobile networks, timeouts cause clients to retry requests. Safe/idempotent endpoints can be retried automatically without duplicating data!$md$,
        'Core',
        'To Revise',
        'fundamentals,uri-design,http-methods,idempotency',
        20
    ),

    -- 3. HTTP Status Codes & Headers Cheat Sheet
    (
        'REST API',
        'cheatsheet',
        'HTTP Status Codes, Headers & Content Negotiation Cheat Sheet',
        'Exact 2xx/3xx/4xx/5xx status codes and HTTP headers backend interviewers expect you to return.',
        $md$### 2xx — Success
- **`200 OK`**: Standard `GET`/`PUT`/`PATCH` response with body.
- **`201 Created`**: `POST` created a new resource — always include a **`Location: /api/v1/orders/99`** header!
- **`202 Accepted`**: Request accepted for **async background processing** (return a job status URL).
- **`204 No Content`**: Success with empty body (standard for `DELETE` or state toggles).

### 3xx — Redirection & Caching
- **`301 Moved Permanently`** (browser caches) vs **`302 Found`** (temporary, hits server for analytics).
- **`304 Not Modified`**: Client's `If-None-Match` ETag still matches — zero response body sent!

### 4xx — Client Errors (Never return `200 OK` with `{ "error": ... }`!)
- **`400 Bad Request`**: Malformed JSON or syntax error.
- **`401 Unauthorized`**: Missing, invalid, or expired authentication (not logged in).
- **`403 Forbidden`**: Authenticated, **but lacks role/permission** (e.g., visitor calling `/api/owner/**`).
- **`404 Not Found`**: Resource does not exist (or hidden private draft).
- **`409 Conflict`**: Duplicate unique key/slug or optimistic-locking version mismatch.
- **`422 Unprocessable Entity`**: Valid JSON syntax, but fails domain/business validation rules.
- **`429 Too Many Requests`**: Rate limit exceeded (include `Retry-After` header).

### 5xx — Server Errors
- **`500 Internal Server Error`**: Unhandled bug (never leak stack traces to clients!).
- **`502 Bad Gateway` / `503 Service Unavailable`**: Upstream crashed, overloaded, or waking up.
- **`504 Gateway Timeout`**: Upstream service timed out.$md$,
        'Core',
        'Mastered',
        'fundamentals,http-status,headers,cheatsheet',
        30
    ),

    -- 4. Spring Boot Layered REST Architecture & Java Record DTOs
    (
        'REST API',
        'concept',
        'Spring Boot REST Architecture: Layered Design, Java Records as DTOs & Mapping',
        'Request lifecycle through DispatcherServlet, why you never expose JPA Entities, and clean Java 21 record DTOs.',
        $md$### 1. Spring Boot Request Lifecycle
```text
Client -> [Security Filter Chain (JWT/OIDC)] -> [DispatcherServlet]
              -> [@RestController (Validate DTO + HTTP Status)]
              -> [@Service (@Transactional Business Logic)]
              -> [@Repository / JdbcClient] -> [PostgreSQL]
```

### 2. Why NEVER Expose `@Entity` Directly in Controllers?
1. **Security (Mass Assignment):** Clients could inject `"role": "ADMIN"` or `"balance": 999999` into request JSON.
2. **Accidental PII Leaks:** Returning a `User` entity can accidentally serialize `passwordHash` or internal audit fields.
3. **Tight Coupling & Lazy-Loading Bugs:** Renaming a DB column breaks mobile clients; Hibernate lazy relations trigger `LazyInitializationException` or N+1 queries during Jackson serialization!

### 3. Clean Java 21 `record` DTOs + Controller Example
```java
// Immutable Request & Response DTOs
public record CreateOrderRequest(
    @NotNull Long customerId,
    @NotEmpty List<@Valid OrderItemDto> items
) {}

public record OrderResponse(Long id, String status, BigDecimal total, Instant createdAt) {}

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) { // Constructor injection!
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req) {
        OrderResponse created = orderService.createOrder(req);
        URI location = URI.create("/api/v1/orders/" + created.id());
        return ResponseEntity.created(location).body(created); // 201 + Location header
    }
}
```$md$,
        'Core',
        'To Revise',
        'spring-boot,dtos,java,architecture',
        40
    ),

    -- 5. Bean Validation & Global Exception Handling (RFC 7807)
    (
        'REST API',
        'concept',
        'Bean Validation & Global Exception Handling (RFC 7807 Problem Details)',
        'Declarative Jakarta Bean Validation (@Valid) paired with @RestControllerAdvice and RFC 7807 ProblemDetail.',
        $md$### 1. Declarative Input Validation (Jakarta Validation)
Validate at the **API boundary** before bad data ever reaches `@Service` or SQL:
```java
public record RegisterUserRequest(
    @NotBlank(message = "Name is required") @Size(max = 80) String name,
    @NotBlank @Email(message = "Must be a valid email")     String email,
    @Min(18) @Max(120)                                      int age
) {}
```

### 2. Centralized Error Handling (`@RestControllerAdvice` + RFC 7807)
Spring Boot 3/4 natively supports **RFC 7807 (`ProblemDetail`)** (`spring.mvc.problemdetails.enabled=true`):
```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        pd.setTitle("Invalid Request Payload");
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
          .forEach(err -> fieldErrors.put(err.getField(), err.getDefaultMessage()));
        pd.setProperty("errors", fieldErrors);
        return pd;
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }
}
```

### 3. Standard RFC 7807 JSON Output (`application/problem+json`)
```json
{
  "type": "about:blank",
  "title": "Invalid Request Payload",
  "status": 400,
  "detail": "Validation failed",
  "errors": { "email": "Must be a valid email" }
}
```
**Security Rule:** Never expose raw SQL errors, class names, or stack traces in `500` responses — log them server-side with a `traceId` and return a generic message.$md$,
        'Core',
        'To Revise',
        'spring-boot,validation,error-handling,rfc-7807,java',
        50
    ),

    -- 6. Pagination, Filtering & HTTP Caching (ETag)
    (
        'REST API',
        'concept',
        'Pagination (Cursor vs Offset), Filtering, Sorting & HTTP Caching (ETag)',
        'Why keyset/cursor pagination beats OFFSET at scale and how ETag + If-Match cut bandwidth & prevent lost updates.',
        $md$### 1. Offset vs Cursor (Keyset) Pagination
```text
OFFSET (?page=500&size=20):
  SQL: SELECT * FROM orders ORDER BY id DESC LIMIT 20 OFFSET 10000;
  • Scans & discards 10,000 rows -> O(offset) degrades linearly!
  • Concurrent inserts shift pages -> users see DUPLICATE or SKIPPED items.

CURSOR / KEYSET (?cursor=9850&limit=20):
  SQL: SELECT * FROM orders WHERE id < 9850 ORDER BY id DESC LIMIT 20;
  • Constant O(1) B-Tree Index Seek at page 1 or page 1,000,000!
  • Stable under concurrent inserts (gold standard for feeds & infinite scroll).
```
- **Always enforce a max page size** (e.g., `Math.min(size, 100)`) so a client requesting `?size=1000000` can't OOM your server!

### 2. HTTP Caching (`Cache-Control` & `ETag`)
```text
1st GET /api/v1/books/5  ->  200 OK  | ETag: "v7" | Cache-Control: public, max-age=60
2nd GET /api/v1/books/5  (If-None-Match: "v7")
                         ->  304 Not Modified (0 bytes body saved!)
```

### 3. Optimistic Concurrency Control via `If-Match` / `version`
- Prevent two open browser tabs from silently overwriting each other:
  - Client sends `PUT /api/v1/notes/42` with `If-Match: "3"` (or `expectedVersion: 3`).
  - Server runs `UPDATE notes SET ..., version = version + 1 WHERE id = 42 AND version = 3`.
  - If `0` rows updated → return **`409 Conflict`** or **`412 Precondition Failed`** so the user can review the newer edit!$md$,
        'Intermediate',
        'To Revise',
        'performance,pagination,cursor,etag,caching',
        60
    ),

    -- 7. API Versioning & OpenAPI 3 / Swagger
    (
        'REST API',
        'concept',
        'API Versioning Strategies & OpenAPI 3 / Swagger Documentation in Spring Boot',
        'Comparing URI, Header & Spring Boot 4 versioning plus self-documenting OpenAPI 3 / Swagger specs.',
        $md$### 1. API Versioning Trade-Offs
```text
Strategy              Example                                       Pros                       Cons
────────────────────  ────────────────────────────────────────────  ─────────────────────────  ──────────────────────────
URI Path (Popular)    GET /api/v1/orders                            Explicit, cache-friendly   URI changes on major bump
Query Param           GET /api/orders?version=2                     Easy to default to latest  Messier CDN/proxy caching
Header                GET /api/orders  (API-Version: 2)             Clean URIs                 Harder to test in browser
Content Negotiation   Accept: application/vnd.hub.v2+json           Purest REST                Complex client setup
```
- **Backward Compatibility First:** Adding new optional JSON fields is **non-breaking** — only bump major version (`v2`) when removing/renaming fields or changing semantics!
- **Spring Boot 4 Native API Versioning:** Supports declarative `version = "1.0"` directly on `@GetMapping(value = "/orders", version = "1.0")` configured via `ApiVersionConfigurer`.

### 2. OpenAPI 3 & Swagger UI (`springdoc-openapi`)
- Add `springdoc-openapi-starter-webmvc-ui` → auto-generates `/v3/api-docs` (OpenAPI JSON) and `/swagger-ui.html`.
```java
@Operation(summary = "Create a new order", description = "Idempotent when Idempotency-Key header is provided")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "Order created"),
    @ApiResponse(responseCode = "400", description = "Validation error (RFC 7807)"),
    @ApiResponse(responseCode = "409", description = "Idempotency key conflict")
})
@PostMapping("/orders")
public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req) { ... }
```
- **Contract-First vs Code-First:** Contract-first writes `openapi.yaml` first and generates Java interfaces + TypeScript clients so frontend & backend develop in parallel without drift.$md$,
        'Intermediate',
        'To Revise',
        'spring-boot,versioning,openapi,swagger,java',
        70
    ),

    -- 8. REST API Security: JWT, OAuth2/OIDC, RBAC & CORS
    (
        'REST API',
        'concept',
        'REST API Security: JWT, OAuth2/OIDC, RBAC, CORS & Rate Limiting',
        'Stateless JWT vs HttpOnly Session cookies, OAuth2 Authorization Code + PKCE, Spring Security RBAC, and CORS.',
        $md$### 1. Auth Architecture: Stateless JWT vs First-Party HttpOnly Session
- **Bearer JWT (`Authorization: Bearer <token>`):** Ideal for mobile apps & service-to-service APIs. Short-lived Access Token (15m) + Refresh Token rotation. *Never store JWTs in `localStorage` if XSS is a concern!*
- **First-Party `HttpOnly; SameSite=Lax; Secure` Session Cookie (BFF Proxy):** Best for browser web apps (like TheLifeLibrary!) — JavaScript cannot steal tokens via XSS, and `SameSite=Lax` + CSRF token protects writes.

### 2. OAuth2 Authorization Code + PKCE Flow
```text
Browser -> GET /oauth2/authorization/hub -> Redirect to IdP (Auth0/Keycloak)
       <- Authorization Code (?code=xyz) <- User Authenticates
API    -> POST /oauth/token (code + client_secret/PKCE verifier) -> Receives ID/Access JWT
API    -> Verifies JWT signature via JWKS -> Grants ROLE_ADMIN session
```

### 3. Defense-in-Depth Checklist in Spring Boot
- **Deny by Default:** `authorizeHttpRequests(a -> a.requestMatchers("/api/public/**").permitAll().requestMatchers("/api/owner/**").hasRole("ADMIN").anyRequest().denyAll())`.
- **Method-Level RBAC:** `@PreAuthorize("hasRole('ADMIN') or #userId == authentication.name")` prevents **IDOR (Broken Object Level Authorization)**!
- **CORS:** Explicitly whitelist allowed origins (`https://myapp.com`), never `*` with `allowCredentials(true)`.
- **HTTPS Everywhere + Rate Limiting:** Throttle `/login` and write endpoints with `429 Too Many Requests`.$md$,
        'Intermediate',
        'To Revise',
        'security,jwt,oauth2,oidc,rbac,cors,spring-boot',
        80
    ),

    -- 9. Production Patterns: Idempotency, Async 202 & E-Commerce Checkout
    (
        'REST API',
        'concept',
        'Production Patterns: Idempotency Keys, Async Jobs (202) & E-Commerce Checkout API',
        'Safe payment/order retries with Idempotency-Key, 202 Accepted async jobs, and a clean E-Commerce resource model.',
        $md$### 1. E-Commerce REST Resource Modeling (Mosh Pattern)
```text
GET    /api/v1/products?category=laptops&cursor=...   (Browse catalog)
POST   /api/v1/carts                                  (Create shopping cart)
POST   /api/v1/carts/{cartId}/items                   (Add item to cart)
PATCH  /api/v1/carts/{cartId}/items/{itemId}          (Update quantity)
POST   /api/v1/checkout                               (Requires Idempotency-Key -> creates Order + Payment!)
GET    /api/v1/orders/{orderId}                       (Track order status)
```

### 2. Idempotency-Key Pattern for Non-Idempotent `POST`
```text
Client --(POST /checkout + Idempotency-Key: uuid-123)--> API
  1. BEGIN TX: INSERT INTO idempotency_keys (key, user_id, req_hash, status='IN_PROGRESS')
  2. Unique constraint hit?
     - Same req_hash & DONE -> return saved original 201 response (ZERO duplicate charge!)
     - Different req_hash   -> return 409 Conflict / 422
  3. Execute charge + create order -> save final response_body -> COMMIT -> return 201
```

### 3. Long-Running Operations (`202 Accepted` + Polling / Webhooks)
Never hold an HTTP thread open for 30+ seconds (e.g., generating a ZIP workspace export or video transcode):
1. `POST /api/v1/exports` → immediately enqueue job & return **`202 Accepted`** with `Location: /api/v1/jobs/job-789`.
2. Client polls `GET /api/v1/jobs/job-789` (`PENDING → RUNNING → COMPLETED` with download URL) or registers a signed **Webhook** (`HMAC-SHA256` signature header) for push completion.$md$,
        'Intermediate',
        'To Revise',
        'spring-boot,idempotency,async,webhooks,ecommerce',
        90
    ),

    -- 10. Spring Boot 4 Production Checklist: Testing, Compression & Observability
    (
        'REST API',
        'concept',
        'Spring Boot 4 Production Checklist: Testing, Compression, Observability & HTTP Clients',
        'Slice vs integration testing, Gzip compression, Actuator probes, Correlation IDs, and declarative @HttpExchange.',
        $md$### 1. Testing Pyramid for Spring Boot REST APIs
- **Unit Tests (JUnit 5 + Mockito):** Pure `@Service` business logic — runs in milliseconds.
- **Controller Slice Tests (`@WebMvcTest` + `MockMvc`):** Verifies URI routing, `@Valid` 400 responses, `@RestControllerAdvice`, and security rules without booting Postgres.
- **Full Integration Tests (`@SpringBootTest` + EmbeddedPostgres / Testcontainers):** Verifies Flyway migrations, real SQL queries, transactions, and HTTP contracts end-to-end.

### 2. Performance & Resilience Settings (`application.properties`)
```properties
# Compress JSON responses > 1KB (~65-75% smaller payloads!)
server.compression.enabled=true
server.compression.min-response-size=1024

# Graceful shutdown: finish in-flight HTTP requests before container stops
server.shutdown=graceful
spring.lifecycle.timeout-per-shutdown-phase=20s

# Kubernetes / Render readiness & liveness probes
management.endpoint.health.probes.enabled=true
```

### 3. Observability & Declarative HTTP Clients
- **Correlation IDs (`X-Request-Id`):** Populate SLF4J **MDC** in a servlet filter so every log line across microservices shares the same request ID; export metrics & traces via **Micrometer + OpenTelemetry**.
- **Spring Boot 3/4 Declarative HTTP Clients (`@HttpExchange` + `RestClient`):** Replaces legacy `RestTemplate` with clean, type-safe interfaces and explicit connect/read timeouts (`ClientHttpRequestFactory`).$md$,
        'Senior',
        'To Revise',
        'spring-boot,testing,observability,production,performance',
        100
    ),

    -- 11. Interview Q&A: PUT vs PATCH vs POST & Duplicate Payments
    (
        'REST API',
        'interview',
        'PUT vs PATCH vs POST — and how do you prevent duplicate payments on retries?',
        'Classic backend Spring Boot interview question on HTTP method semantics and Idempotency-Key safety.',
        $md$### 1. `POST` vs `PUT` vs `PATCH`
- **`POST`**: Creates a new subordinate resource (server assigns ID); **not idempotent**.
- **`PUT`**: Replaces the **entire** target resource at a known URI; **idempotent** (calling it 5 times yields the same state).
- **`PATCH`**: Partially updates only the specified fields (e.g., `{ "status": "SHIPPED" }`).

### 2. Preventing Duplicate Charges on Retried `POST /payments`
1. Client generates a UUID **`Idempotency-Key`** per checkout attempt and sends it in the HTTP header.
2. Backend stores `(idempotency_key, user_id, request_hash, response_status, response_body)` with a **UNIQUE constraint** in PostgreSQL.
3. Inside a DB transaction:
   - New key → insert `IN_PROGRESS` lock row, process charge, persist final response, return `201`.
   - Existing key with **same payload hash** → return the **saved original response** without charging again.
   - Existing key with **different payload hash** → return **`409 Conflict`** / **`422`**.
4. Clean up expired keys after 24–72 hours via scheduled job.$md$,
        'Intermediate',
        'Reviewing',
        'interview,idempotency,put-vs-patch,retries,payments',
        110
    ),

    -- 12. Interview Q&A: REST vs GraphQL vs gRPC & Top 10 Mistakes
    (
        'REST API',
        'interview',
        'REST vs GraphQL vs gRPC & Top 10 REST API Design Mistakes to Avoid',
        'Choosing the right API paradigm and avoiding the 10 anti-patterns interviewers immediately spot.',
        $md$### 1. REST vs GraphQL vs gRPC
```text
Paradigm   Protocol / Format     Best For                                   Key Trade-off
─────────  ────────────────────  ─────────────────────────────────────────  ─────────────────────────────
REST       HTTP + JSON           Public APIs, CRUD, CDN/browser caching     Over-fetching / multi-call UI
GraphQL    HTTP + JSON (1 URL)   Complex mobile/web UIs with nested graphs  Hard HTTP caching, N+1 risk
gRPC       HTTP/2 + Protobuf     Internal microservice-to-microservice      Binary (needs proxy for web)
```

### 2. Top 10 REST API Mistakes Interviewers Flag Immediately
1. Using verbs in URIs (`/getUsers`, `/deleteOrder`) instead of nouns + HTTP methods.
2. Returning `200 OK` with `{ "success": false, "error": "..." }` instead of `4xx`/`5xx`.
3. Exposing JPA `@Entity` classes directly instead of immutable DTO `record`s.
4. Unbounded `GET /orders` with no pagination or max `limit` cap.
5. Missing `@Valid` input validation & inconsistent error JSON (use RFC 7807 `ProblemDetail`).
6. No `Idempotency-Key` on payment/order creation `POST` endpoints.
7. Confusing `401 Unauthorized` (not logged in) with `403 Forbidden` (no permission).
8. Ignoring ownership checks (`IDOR`: User A fetching `/api/orders/userB_orderId`).
9. Leaking stack traces or internal SQL exceptions in `500` responses.
10. Skipping timeouts, rate limiting, and `X-Request-Id` correlation logging.$md$,
        'Intermediate',
        'To Revise',
        'interview,rest,graphql,grpc,best-practices,architecture',
        120
    )
)
INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order)
SELECT n.topic, n.kind, n.title, n.summary, n.content, n.difficulty, n.status, n.tags, n.sort_order
FROM rest_notes n
WHERE NOT EXISTS (
    SELECT 1 FROM study_note existing
    WHERE existing.topic = n.topic AND existing.title = n.title
);
