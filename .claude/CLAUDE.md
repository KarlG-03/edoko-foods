# edoko-foods Project Rules

## Package Manager

Always use `pnpm` for all package management operations.

---

## Architecture & Design Rules

### Enterprise Standard
Every implementation must be enterprise-level and industry-standard. No quick fixes, hacks, or hardcoded shortcuts allowed.

### KISS (Keep It Simple)
Keep it simple. Avoid over-engineering. Choose the cleanest, most maintainable solution that fulfills the requirement.

### DRY (Don't Repeat Yourself)
Don't repeat yourself. Extract duplicate logic, redundant blocks, and boilerplate code into reusable modules.

### YAGNI (You Aren't Gonna Need It)
Remove speculative future-proofing, unused functions, and dead code.

### Separation of Concerns
Keep business logic completely separate from UI, frameworks, and data access layers.

### Stateless Design
Prefer stateless functions and immutable data structures to prevent side effects and ensure thread safety.

### Strict Domain Boundaries
Group all code into highly independent modules by business domain. Modules must never deeply couple to each other's internal structures.

### Module Encapsulation
Keep a module's internal implementation details (data models, helper services) private. Only expose functionalities via an explicit public interface or API facade.

### No Cross-Domain Database Joins
Each module must manage its own data access logic. Cross-domain database transactions or raw database joins across module tables are strictly banned.

---

## Size Limits & Complexity Controls

### Max File Size
Limit files to a maximum of 300 lines of code. If a file exceeds this, immediately split it into smaller, dedicated sub-modules.

### Max Function Size
Limit functions to a maximum of 25 lines of code. A function must do exactly one thing; if it requires more lines, extract the sub-steps.

### Clean Parameters
Functions should accept a maximum of 3 parameters. If more are needed, combine them into a single, structured configuration object or data transfer object (DTO).

---

## Code Robustness & Execution

### Fail-Fast
Validate data, types, and inputs immediately. Use early exit guard clauses to eliminate deeply nested structures.

### Defensive Programming
Never assume external APIs, databases, or inputs are safe or available. Always implement timeouts, fallbacks, and circuit breakers.

### Explicit Over Implicit
Avoid "magic" code, hidden behaviors, or implicit type conversions. Write code that explicitly states its intent.

### Resource Management
Always explicitly close, flush, or dispose of database connections, file streams, and network sockets using standard language constructs (such as try-with-resources or using blocks).

### Testability & Dependency Injection
Never hardcode dependency creation inside a class. Use dependency injection to ensure modules are loosely coupled and fully unit-testable.

### Async Overhead & Non-Blocking
Use asynchronous, non-blocking I/O operations for all database, file system, and network calls to ensure high-throughput under enterprise load.

---

## Security, Logging & Production Readiness

### Secure by Design
Sanitize all inputs to prevent injection attacks. Enforce least-privilege access and never log sensitive data like passwords or PII.

### Observability & Logging
Every critical transaction or failure must have structured logging (context, timestamps, IDs) to allow enterprise tracing.

### Graceful Degradation
Wrap third-party calls in robust error-handling blocks. The application must fail gracefully without crashing the whole system.

### Rate Limiting & Throttling
All public endpoints and resource-heavy internal logic must implement rate limiting to prevent Denial of Service (DoS) attacks and brute-force attempts.

### Data Encryption & Hashing
Sensitive data must be encrypted at rest and in transit. Passwords must use strong, slow hashing algorithms (like bcrypt or Argon2) with custom salting.

### No Insecure Direct Object References (IDOR)
Never expose raw database primary keys or internal IDs directly in URLs or API bodies. Use secure UUIDs or access token validations to authorize user data requests.

---

## Required Output Format for Violations

For any violation found, structure the response exactly like this:

1. **Rule Broken:** Name of the specific rule.
2. **Problematic Code:** The snippet causing the violation.
3. **Enterprise-Grade Refactor:** The complete, production-ready optimized code block.
4. **Architectural Benefit:** A brief explanation of why this change improves the system.
