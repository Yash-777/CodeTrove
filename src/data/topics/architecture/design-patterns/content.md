# Software Design Patterns

## What are Design Patterns?

**Software Design Patterns** are reusable, proven solutions to commonly occurring software design problems.

They are not ready-made code. They provide a blueprint for organizing classes and objects to make applications maintainable, flexible, reusable and easy to extend.

There are **23 Gang of Four (GoF) design patterns**, divided into three categories.

## Types of Design Patterns

![Design Patterns](/svg/design_patterns.svg)

| Category | Design Pattern | Simple Explanation |
|---|---|---|
| **Creational (5)** | Singleton | Ensures only one instance of a class exists. |
| | Factory Method | Creates objects without exposing the object creation logic. |
| | Abstract Factory | Creates families of related objects without specifying concrete classes. |
| | Builder | Creates complex objects step by step. |
| | Prototype | Creates new objects by copying existing objects. |
| **Structural (7)** | Adapter | Converts one interface into another expected by the client. |
| | Bridge | Separates abstraction from implementation so both can change independently. |
| | Composite | Treats individual objects and groups of objects uniformly. |
| | Decorator | Adds additional functionality to an object dynamically. |
| | Facade | Provides a simple interface to a complex subsystem. |
| | Flyweight | Shares common objects to reduce memory consumption. |
| | Proxy | Controls access to another object through a substitute object. |
| **Behavioral (11)** | Chain of Responsibility | Passes a request through a chain of handlers. |
| | Command | Encapsulates a request as an independent object. |
| | Interpreter | Defines and evaluates expressions based on a grammar. |
| | Iterator | Provides a way to access collection elements one by one. |
| | Mediator | Centralizes communication between multiple objects. |
| | Memento | Saves and restores an object's previous state. |
| | Observer | Notifies multiple dependent objects when an object changes. |
| | State | Changes an object's behavior based on its internal state. |
| | Strategy | Provides interchangeable algorithms selected at runtime. |
| | Template Method | Defines an algorithm's structure while allowing subclasses to customize steps. |
| | Visitor | Adds new operations to existing object structures without modifying their classes. |
| **Total** | **23 GoF Design Patterns** | **5 Creational + 7 Structural + 11 Behavioral** |


---

# 1. Creational Design Patterns

**Purpose:** Focus on object creation. They help create objects without tightly coupling the application to their concrete implementations.

### 1. Singleton Pattern

<details>
<summary><strong>What is Singleton Pattern?</strong></summary>

Ensures that a class has only one instance throughout the application and provides a common access point to that instance.

**Example:** Configuration manager, shared application settings, Spring singleton-scoped beans.

**Java example:**
```java
public class DatabaseConfig {

    private static final DatabaseConfig INSTANCE =
            new DatabaseConfig();

    private DatabaseConfig() {}

    public static DatabaseConfig getInstance() {
        return INSTANCE;
    }
}
```

**Interview point:** Spring beans are singleton-scoped by default, meaning one bean instance per Spring IoC container, not necessarily one instance per JVM.
</details>

### 2. Factory Method Pattern

<details>
<summary><strong>What is Factory Method Pattern?</strong></summary>

Creates objects through a factory method instead of directly using the `new` keyword in client code. Subclasses or implementations can decide which concrete object to create.

**Example:** Notification service creating Email, SMS or Push notification objects.

**Java / Spring example:** `Calendar.getInstance()`, factory methods and configurable object creation.

**Interview point:** It hides object creation logic and reduces coupling between the client and concrete classes.
</details>

### 3. Abstract Factory Pattern

<details>
<summary><strong>What is Abstract Factory Pattern?</strong></summary>

Provides an interface for creating families of related objects without exposing their concrete implementations.

**Example:** Creating UI components for Windows and Mac platforms, where each platform has its own Button and Checkbox.

**Java example:**
```java
interface UIFactory {
    Button createButton();
    Checkbox createCheckbox();
}
```

**Interview point:** Factory Method creates an object, whereas Abstract Factory creates a family of related objects.
</details>

### 4. Builder Pattern

<details>
<summary><strong>What is Builder Pattern?</strong></summary>

Creates complex objects step by step, especially when an object has many optional parameters.

**Example:** Creating an Employee object with name, age, address, salary and department.

**Java example:**
```java
Employee employee = Employee.builder()
        .name("Yash")
        .age(30)
        .department("Engineering")
        .build();
```

**Java / Spring example:** Lombok `@Builder`, `ResponseEntity` builder API.

**Interview point:** Improves readability and avoids constructors with too many parameters.
</details>

### 5. Prototype Pattern

<details>
<summary><strong>What is Prototype Pattern?</strong></summary>

Creates a new object by copying an existing object instead of creating it from scratch.

**Example:** Cloning an existing employee configuration or document template.

**Java example:** Copy constructors or custom clone methods.

**Interview point:** Useful when object creation is expensive. Understand the difference between shallow copy and deep copy.
</details>

---

# 2. Structural Design Patterns

**Purpose:** Focus on how classes and objects are connected to build larger, flexible and maintainable structures.

### 6. Adapter Pattern

<details>
<summary><strong>What is Adapter Pattern?</strong></summary>

Converts one interface into another interface expected by the client. It allows incompatible classes to work together.

**Example:** Integrating a third-party payment gateway whose interface differs from our application interface.

**Java / Spring example:** `HandlerAdapter` in Spring MVC.

**Interview point:** Useful when integrating legacy systems or third-party libraries without changing their existing implementation.
</details>

### 7. Bridge Pattern

<details>
<summary><strong>What is Bridge Pattern?</strong></summary>

Separates abstraction from implementation so that both can evolve independently.

**Example:** A notification system supporting different notification types (Email, SMS) and delivery providers.

**Interview point:** Helps avoid a large inheritance hierarchy when two dimensions of functionality need to vary independently.
</details>

### 8. Composite Pattern

<details>
<summary><strong>What is Composite Pattern?</strong></summary>

Treats individual objects and groups of objects uniformly using a common interface.

**Example:** File system containing files and directories. A directory can contain files and other directories.

**Java example:** A tree structure representing organizational departments and employees.

**Interview point:** Useful for hierarchical or tree-like structures.
</details>

### 9. Decorator Pattern

<details>
<summary><strong>What is Decorator Pattern?</strong></summary>

Adds additional functionality to an existing object dynamically without modifying its original class.

**Example:** Adding compression and encryption to an input/output stream.

**Java example:**
```java
InputStream input =
    new BufferedInputStream(
        new FileInputStream("data.txt"));
```

**Java / Spring example:** Java I/O streams, Spring HTTP message wrappers.

**Interview point:** Provides flexible alternatives to creating multiple subclasses.
</details>

### 10. Facade Pattern

<details>
<summary><strong>What is Facade Pattern?</strong></summary>

Provides a simple interface to interact with a complex subsystem.

**Example:** An OrderService internally coordinates inventory, payment and notification services while exposing one simple method to the controller.

**Spring Boot example:** A service layer coordinating multiple repositories and integrations.

**Interview point:** Hides subsystem complexity and simplifies client interaction.
</details>

### 11. Flyweight Pattern

<details>
<summary><strong>What is Flyweight Pattern?</strong></summary>

Shares common objects between multiple consumers to reduce memory consumption.

**Example:** Reusing character objects in a text editor rather than creating separate objects for every character.

**Java example:** String Constant Pool, Integer cache for certain values.

**Interview point:** Useful when an application creates a very large number of similar objects.
</details>

### 12. Proxy Pattern

<details>
<summary><strong>What is Proxy Pattern?</strong></summary>

Provides a substitute object that controls access to the actual object.

**Example:** A proxy can perform security checks, logging or lazy initialization before invoking the actual service.

**Java / Spring example:** Spring AOP proxies, Spring Security method interception, `@Transactional`.

**Interview point:** The proxy controls access to the target object without changing its actual implementation.
</details>

---

# 3. Behavioral Design Patterns

**Purpose:** Focus on communication between objects, how responsibilities are distributed and how object interactions are managed.

### 13. Chain of Responsibility Pattern

<details>
<summary><strong>What is Chain of Responsibility Pattern?</strong></summary>

Passes a request through a chain of handlers. Each handler decides whether to process the request or pass it to the next handler.

**Example:** Authentication → Authorization → Validation → Business Processing.

**Java / Spring example:** Spring Security Filter Chain, Servlet Filter Chain.

**Interview point:** Reduces direct coupling between the sender and the receiver of a request.
</details>

### 14. Command Pattern

<details>
<summary><strong>What is Command Pattern?</strong></summary>

Encapsulates a request as an object so that it can be executed, queued, logged or undone independently.

**Example:** Bank transfer command, order processing command.

**Java / Spring example:** Task execution using `Runnable`, command handlers in application architectures.

**Interview point:** Separates the object that requests an operation from the object that performs it.
</details>

### 15. Interpreter Pattern

<details>
<summary><strong>What is Interpreter Pattern?</strong></summary>

Defines a grammar and provides a way to interpret expressions based on that grammar.

**Example:** Evaluating mathematical expressions such as `10 + 20`.

**Java example:** Expression evaluators, regular expression engines and custom query languages.

**Interview point:** Useful for simple domain-specific languages (DSLs) and expression evaluation.
</details>

### 16. Iterator Pattern

<details>
<summary><strong>What is Iterator Pattern?</strong></summary>

Provides a standard way to access elements of a collection one by one without exposing its internal structure.

**Example:** Iterating through a List without knowing how the collection stores its elements.

**Java example:**
```java
Iterator<String> iterator = names.iterator();

while (iterator.hasNext()) {
    System.out.println(iterator.next());
}
```

**Interview point:** Separates collection implementation from traversal logic.
</details>

### 17. Mediator Pattern

<details>
<summary><strong>What is Mediator Pattern?</strong></summary>

Provides a central object that coordinates communication between multiple objects instead of allowing them to communicate directly.

**Example:** An air traffic controller coordinates communication between multiple aircraft.

**Java / Spring example:** A workflow coordinator or an application service coordinating multiple components.

**Interview point:** Reduces direct dependencies between collaborating objects.
</details>

### 18. Memento Pattern

<details>
<summary><strong>What is Memento Pattern?</strong></summary>

Captures and stores an object's previous state so that it can be restored later without exposing its internal implementation.

**Example:** Undo functionality in a text editor.

**Java example:** Saving an object's previous state before performing an operation.

**Interview point:** Useful for undo/redo functionality, checkpoints and state restoration.
</details>

### 19. Observer Pattern

<details>
<summary><strong>What is Observer Pattern?</strong></summary>

Defines a one-to-many relationship. When one object changes its state, all registered observers are notified automatically.

**Example:** When an order is placed, notification, inventory and audit components receive updates.

**Java / Spring example:** Java `Observer`-style event listeners, Spring Application Events.

**Interview point:** Promotes loose coupling between event publishers and subscribers.
</details>

### 20. State Pattern

<details>
<summary><strong>What is State Pattern?</strong></summary>

Allows an object to change its behavior based on its internal state.

**Example:** Order lifecycle: CREATED → PAID → SHIPPED → DELIVERED.

**Java / Spring example:** Payment or order state management using separate state classes.

**Interview point:** Avoids large conditional blocks when behavior changes based on object state.
</details>

### 21. Strategy Pattern

<details>
<summary><strong>What is Strategy Pattern?</strong></summary>

Defines multiple interchangeable algorithms and allows the application to choose one at runtime.

**Example:** Payment processing using Credit Card, UPI or Net Banking.

**Java / Spring example:** Multiple implementations of a common interface injected into a service.

**Interview point:** Replaces large if-else or switch statements with independent strategies and supports the Open/Closed Principle.
</details>

### 22. Template Method Pattern

<details>
<summary><strong>What is Template Method Pattern?</strong></summary>

Defines the overall steps of an algorithm in a parent class while allowing subclasses to customize selected steps.

**Example:** A data processing workflow with common steps: read data → validate → process → save.

**Java / Spring example:** Spring's `JdbcTemplate` follows a related template-based approach.

**Interview point:** Promotes code reuse by keeping the common algorithm structure in one place.
</details>

### 23. Visitor Pattern

<details>
<summary><strong>What is Visitor Pattern?</strong></summary>

Allows new operations to be added to existing object structures without changing the classes of those objects.

**Example:** An employee hierarchy where different visitors calculate salary, generate reports or calculate bonuses.

**Java example:** Java compiler and Abstract Syntax Tree (AST) processing.

**Interview point:** Useful when the object structure is stable but new operations need to be added frequently.
</details>

---

# 4. Important Design Patterns in Java / Spring Boot Projects

For a Senior Java Developer interview, focus especially on understanding how patterns are applied in real applications.

| Pattern | Common Java / Spring usage |
|---|---|
| Singleton | Spring singleton-scoped beans |
| Factory | FactoryBean, object creation factories |
| Builder | Lombok `@Builder`, ResponseEntity |
| Proxy | Spring AOP, `@Transactional` |
| Adapter | Spring MVC HandlerAdapter |
| Decorator | Java I/O streams |
| Strategy | Payment, notification and pricing implementations |
| Observer | Spring Application Events |
| Template Method | JdbcTemplate, RestTemplate |
| Chain of Responsibility | Spring Security Filter Chain |
| Facade | Service layer coordinating subsystems |
| State | Order and payment lifecycle |
| Command | Task execution and command handlers |

---

# 5. Additional Enterprise and Microservices Patterns

These are not part of the original 23 GoF patterns, but they are equally important for senior-level Java and microservices interviews.

### 1. Dependency Injection (DI)

<details>
<summary><strong>What is Dependency Injection?</strong></summary>

Instead of creating dependent objects inside a class, dependencies are provided from outside.

**Example:** Spring injects a PaymentService into an OrderService using constructor injection.

**Benefit:** Loose coupling, easier testing and better maintainability.
</details>

### 2. Repository Pattern

<details>
<summary><strong>What is Repository Pattern?</strong></summary>

Separates database access logic from business logic by providing a common interface for accessing and managing data.

**Example:** Spring Data JPA `JpaRepository`.

**Benefit:** Separates persistence logic from service logic.
</details>

### 3. DTO Pattern

<details>
<summary><strong>What is DTO Pattern?</strong></summary>

Transfers data between application layers or between services without exposing internal entity structures.

**Example:** UserRequestDTO and UserResponseDTO.

**Benefit:** Protects internal entities, controls API data and separates API contracts from database models.
</details>

### 4. Circuit Breaker Pattern

<details>
<summary><strong>What is Circuit Breaker Pattern?</strong></summary>

Prevents repeated calls to an unhealthy downstream service. It temporarily stops requests and allows the system to recover.

**States:** CLOSED → OPEN → HALF_OPEN.

**Example:** Order service calling Payment service using Resilience4j.

**Benefit:** Prevents cascading failures and improves system resilience.
</details>

### 5. Retry Pattern

<details>
<summary><strong>What is Retry Pattern?</strong></summary>

Automatically retries a failed operation when the failure is considered temporary.

**Example:** Retrying a downstream API call after a temporary network timeout.

**Benefit:** Handles transient failures.

**Interview point:** Use bounded retries, exponential backoff and jitter. Avoid retrying non-idempotent operations without appropriate safeguards.
</details>

### 6. Saga Pattern

<details>
<summary><strong>What is Saga Pattern?</strong></summary>

Manages distributed transactions across multiple microservices using a sequence of local transactions and compensating actions.

**Example:** Order → Payment → Inventory.

If inventory fails after payment succeeds, a refund can be triggered as a compensating transaction.

**Types:**
- Choreography – Services communicate through events.
- Orchestration – A central coordinator manages the workflow.

**Benefit:** Manages distributed transactions without relying on a single database transaction.
</details>

### 7. API Gateway Pattern

<details>
<summary><strong>What is API Gateway Pattern?</strong></summary>

Provides a single entry point for clients to access multiple backend microservices.

**Example:** Routes `/orders`, `/payments` and `/users` to their respective services.

**Benefit:** Centralizes routing, authentication, rate limiting and other cross-cutting concerns.
</details>

### 8. Event-Driven Architecture

<details>
<summary><strong>What is Event-Driven Architecture?</strong></summary>

Services communicate through events rather than directly invoking one another for every operation.

**Example:** Order Service publishes `OrderCreated`; Inventory and Notification services consume the event.

**Java example:** Apache Kafka, RabbitMQ and Spring Kafka.

**Benefit:** Loose coupling, asynchronous processing and scalability.
</details>

### 9. Bulkhead Pattern

<details>
<summary><strong>What is Bulkhead Pattern?</strong></summary>

Isolates resources so that a failure in one component does not consume resources needed by other components.

**Example:** Separate thread pools for Payment and Notification service calls.

**Benefit:** Prevents one failing dependency from affecting the entire application.
</details>

### 10. Strangler Fig Pattern

<details>
<summary><strong>What is Strangler Fig Pattern?</strong></summary>

Gradually replaces a legacy application by routing selected functionality to new services while keeping the remaining functionality in the old system.

**Example:** Migrating a monolithic application module by module into Spring Boot microservices.

**Benefit:** Reduces migration risk compared to replacing the entire application at once.
</details>

---

# 6. Most Important Patterns to Prepare for Senior Java Interviews

Prioritize these patterns because they frequently appear in practical Java and Spring Boot architecture discussions.

| Priority | Pattern | What you should be able to explain |
|---|---|---|
| High | Singleton | Thread safety and Spring bean scope |
| High | Factory | Object creation and loose coupling |
| High | Builder | Complex object construction |
| High | Strategy | Replacing if-else conditions |
| High | Observer | Event-driven communication |
| High | Proxy | Spring AOP and transactions |
| High | Adapter | Third-party integration |
| High | Decorator | Dynamic behavior extension |
| High | Chain of Responsibility | Spring Security filters |
| High | Template Method | JdbcTemplate |
| High | Facade | Service orchestration |
| High | Circuit Breaker | Failure handling |
| High | Saga | Distributed transactions |
| High | Retry | Transient failure handling |
| High | Bulkhead | Resource isolation |

---

# 7. Common Interview Questions

<details>
<summary><strong>What are the three main categories of GoF design patterns?</strong></summary>

1. Creational – Object creation.
2. Structural – Object and class composition.
3. Behavioral – Object communication and responsibilities.
</details>

<details>
<summary><strong>What is the difference between Factory and Abstract Factory?</strong></summary>

Factory Method creates an object through a factory method. Abstract Factory provides an interface to create a family of related objects.
</details>

<details>
<summary><strong>What is the difference between Strategy and State patterns?</strong></summary>

Strategy allows selecting different algorithms at runtime. State changes an object's behavior depending on its internal state.
</details>

<details>
<summary><strong>What is the difference between Adapter and Decorator?</strong></summary>

Adapter changes an existing interface to match the interface expected by the client. Decorator keeps the same interface but adds extra functionality.
</details>

<details>
<summary><strong>What is the difference between Proxy and Decorator?</strong></summary>

Proxy controls access to the actual object. Decorator adds responsibilities or functionality to the object.
</details>

<details>
<summary><strong>Which design patterns have you used in Spring Boot?</strong></summary>

I have worked with several patterns:

- Singleton – Spring-managed singleton beans.
- Factory – Creating objects based on runtime conditions.
- Strategy – Selecting payment or business implementations.
- Proxy – Spring AOP and transaction management.
- Observer – Spring application events.
- Template Method – JdbcTemplate.
- Chain of Responsibility – Spring Security filter chain.
- Builder – Building DTOs and response objects.
</details>

<details>
<summary><strong>Why do we need design patterns if we already have SOLID principles?</strong></summary>

SOLID principles guide how we design maintainable classes and components. Design patterns provide reusable approaches to common design problems. Both complement each other.
</details>

---

## Final Interview Tip

Don't just memorize the definitions. For every pattern, prepare these four points:

1. **Problem:** What problem does the pattern solve?
2. **Solution:** How does the pattern solve it?
3. **Example:** Where have you used it in Java or Spring Boot?
4. **Benefit:** Why did you choose it instead of another approach?