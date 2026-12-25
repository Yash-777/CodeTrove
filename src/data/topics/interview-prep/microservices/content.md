Microservices – Scenario-Based Architecture Questions

<details>
<summary>1. An Order Service calls Payment Service. Payment Service is down. How do you handle this?</summary>

Configure connection and response timeouts, Circuit Breaker, bounded retries with exponential backoff, and fallback behavior.

For payment processing, never assume a timeout means payment failure. Check transaction status or reconcile using a payment identifier before retrying.

</details>

<details>
<summary>2. How do you process 10,000 records received from another microservice?</summary>

Use pagination or chunk-based processing, validate records, process them in manageable batches, and use batch database operations.

For asynchronous processing, Kafka or another message broker can distribute the workload.

</details>

<details>
<summary>3. How do you handle partial failure while processing 10,000 records?</summary>

Use chunk-level transactions, track successful and failed records, maintain processing status, and retry only failed records when safe.

</details>

<details>
<summary>4. How do you scale a microservice when request volume increases?</summary>

Use horizontal scaling by adding more application instances, load balancing, stateless application design, database optimization, caching, and asynchronous processing.

</details>

<details>
<summary>5. How do you prevent duplicate event processing in Kafka?</summary>

Use event IDs, idempotent consumers, unique database constraints, and transactional processing of business changes and processed-event records.

</details>

<details>
<summary>6. How do you handle communication when a service is temporarily unavailable?</summary>

For synchronous communication, use timeouts and Circuit Breaker. For asynchronous communication, use message retention, retries, dead-letter topics, and idempotent consumers.

</details>

<details> <summary>7. How do you maintain consistency when multiple microservices update data?</summary>

Use Saga orchestration or choreography with compensating transactions. Use the Outbox pattern for reliable event publishing and design for eventual consistency.

</details>

<details> <summary>8. How do you monitor microservices in production?</summary>

Use centralized logs, application metrics, distributed tracing, health checks, dashboards, and alerts.

Examples: Grafana, Prometheus, OpenTelemetry, and ELK.

</details>

<details open>
<summary>9. Explain a request-response flow end to end, including database data and validation.</summary>

Validate at the API boundary before business logic or database access. A synchronous flow is: gateway/load balancer forwards the request; Spring MVC deserializes JSON into a request DTO; `@Valid` runs Bean Validation and returns `400 Bad Request` for invalid input; the service checks business rules; a repository writes the entity in a transaction; the service maps the entity to a response DTO; and the controller returns `201 Created` with a resource ID and trace ID. Keep request DTOs, persistence entities, and response DTOs separate so clients cannot set fields such as IDs, timestamps, or internal status. Database constraints remain the final safety net because application validation cannot prevent concurrent requests from racing.

````codetrove-samelanguage

```java [file:CreateOrderRequest.java]
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CreateOrderRequest(
        @NotBlank String customerId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal total
) {}
```

```java [file:Order.java]
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity // @Table(name="Orders")
@lombok.Getter
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name="customer_Id", nullable = false)
    private String customerId;
    private BigDecimal total;
    private String status;

    protected Order() {}
    public Order(String customerId, BigDecimal total) {
        this.customerId = customerId;
        this.total = total;
        this.status = "CREATED";
    }
}
```

```java [file:OrderRepository.java]
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {
    boolean existsByCustomerId(String customerId);
}
```

```java [file:OrderService.java]
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final OrderRepository orders;
    public OrderService(OrderRepository orders) { this.orders = orders; }

    @Transactional
    public OrderResponse create(CreateOrderRequest request) {
        if (!orders.existsByCustomerId(request.customerId())) {
            throw new CustomerNotFoundException(request.customerId());
        }
        Order saved = orders.save(new Order(request.customerId(), request.total()));
        return new OrderResponse(saved.getId(), saved.getCustomerId(), saved.getTotal(), saved.getStatus());
    }
}
```

```java [file:OrderController.java]
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class OrderController {
    private final OrderService service;
    public OrderController(OrderService service) { this.service = service; }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@Valid @RequestBody CreateOrderRequest request) {
        return service.create(request);
    }

    // @GetMapping(path="/init", produces = "application/json")
    // @GetMapping("/init")
}
```

```java [file:OrderResponse.java]
import java.math.BigDecimal;

public record OrderResponse(Long id, String customerId, BigDecimal total, String status) {}
```

```yaml [file:application.yml]
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
    username: orders_app
    password: ${ORDERS_DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
```

````

Example response:

```json
{
  "id": 42,
  "customerId": "customer-7",
  "total": 129.99,
  "status": "CREATED"
}
```

For production, add an idempotency key for retried `POST` requests, a unique database constraint, optimistic locking for updates, and an outbox event when another service must react to order creation.

</details>

<details open>
<summary>10. How do you configure Jackson's ObjectMapper for a web service?</summary>

Spring Boot auto-configures an `ObjectMapper` for HTTP message conversion. MVC uses it to deserialize request JSON into DTOs and serialize response objects back to JSON. Prefer Boot properties for standard behavior and a `Jackson2ObjectMapperBuilderCustomizer` for focused application-wide changes. Define a complete `ObjectMapper` bean only when the application must own the entire mapper configuration.

Keep serialization rules at the web boundary. Do not expose JPA entities directly because lazy relationships, bidirectional references, and persistence details can leak into the API. Use DTOs and configure date/time, unknown fields, null handling, and naming deliberately.

````codetrove-samelanguage

```java [file:JacksonWebConfiguration.java]
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.TimeZone;

@Configuration
public class JacksonWebConfiguration {
    @Bean
    Jackson2ObjectMapperBuilderCustomizer webJsonDefaults() {
        return builder -> builder
                .timeZone(TimeZone.getTimeZone("UTC"))
                .featuresToDisable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                .featuresToDisable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    }
}
```

```java [file:ApiResponse.java]
import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse(String id, Instant createdAt, String optionalNote) {}
```

```java [file:JacksonWebController.java]
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.time.Instant;

@RestController
public class JacksonWebController {
    @GetMapping("/api/sample")
    public ApiResponse sample() {
        return new ApiResponse("sample-1", Instant.now(), null);
    }
}
```

```yaml [file:application.yml]
spring:
  jackson:
    property-naming-strategy: SNAKE_CASE
    default-property-inclusion: non_null
    deserialization:
      fail-on-unknown-properties: false
    serialization:
      write-dates-as-timestamps: false
```

````

The customizer and properties apply to Boot's HTTP message converters. If only one endpoint needs a different representation, use a dedicated DTO or field-level annotation rather than changing the global mapper.

</details>

<details open>
<summary>11. What is the difference between local exception handling and global exception handling in Spring Boot microservices?</summary>

Local handling is appropriate when one endpoint has a special recovery or response contract. Global handling is the normal choice for consistent API errors across controllers. A global handler converts validation failures, domain exceptions, and unexpected failures into a stable error shape without duplicating `try/catch` blocks in every controller.

Do not return stack traces or database messages to clients. Log the exception with a correlation ID, return an appropriate status, and expose only safe details. Consistent errors make gateway behavior, client retries, and observability easier to reason about across services.

````codetrove-samelanguage

```java [file:OrderController.java]
import org.springframework.web.bind.annotation.*;

@RestController
public class OrderController {
    private final OrderService service;
    public OrderController(OrderService service) { this.service = service; }

    @GetMapping("/api/orders/{id}")
    public OrderResponse find(@PathVariable long id) {
        return service.find(id);
    }
}
```

```java [file:OrderService.java]
import org.springframework.stereotype.Service;

@Service
public class OrderService {
    private final OrderRepository orders;
    public OrderService(OrderRepository orders) { this.orders = orders; }

    public OrderResponse find(long id) {
        Order order = orders.findById(id)
                .orElseThrow(() -> new OrderNotFoundException(id));
        return OrderResponse.from(order);
    }
}
```

```java [file:OrderNotFoundException.java]
public class OrderNotFoundException extends RuntimeException {
    public OrderNotFoundException(long id) {
        super("Order was not found: " + id);
    }
}

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class FileNotFoundExceptionCustom extends RuntimeException {
	private static final long serialVersionUID = 1L;

	public FileNotFoundExceptionCustom(String message) { super (message); }
	
	public FileNotFoundExceptionCustom(String message, Throwable cause) { super(message, cause); }
	
	public static void throwException() throws FileNotFoundExceptionCustom {
		throw new FileNotFoundExceptionCustom("Custom File Exception");
	}
}
```

```java [file:ApiError.java]
import java.time.Instant;
import java.util.List;

public record ApiError(
        Instant timestamp, int status, String code,
        String message, List<String> details, String traceId
) {}
```

```java [file:GlobalExceptionHandler.java]
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ResponseEntity<ApiError> notFound(OrderNotFoundException ex, HttpServletRequest request) {
        return response(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", ex.getMessage(), List.of(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> invalid(MethodArgumentNotValidException ex, HttpServletRequest request) {
        List<String> details = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .toList();
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Request validation failed", details, request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> unexpected(Exception ex, HttpServletRequest request) {
        // Log ex with the trace ID; do not send its internal message to the client.
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Unexpected server error", List.of(), request);
    }

    private ResponseEntity<ApiError> response(HttpStatus status, String code, String message,
                                               List<String> details, HttpServletRequest request) {
        String traceId = request.getHeader("X-Trace-Id");
        return ResponseEntity.status(status).body(new ApiError(
                Instant.now(), status.value(), code, message, details, traceId));
    }
}
```

````

Use a controller-level `@ExceptionHandler` when behavior is genuinely local. Use `@RestControllerAdvice` for cross-cutting translation and keep exception mapping close to the API boundary. `ProblemDetail` is another option when the service wants an RFC 7807-compatible response.

</details>

<details open>
<summary>12. What happens inside <code>@SpringBootApplication</code>?</summary>

`@SpringBootApplication` combines `@SpringBootConfiguration`, `@EnableAutoConfiguration`, and `@ComponentScan`.

- `@SpringBootConfiguration` identifies the application configuration class.
- `@ComponentScan` searches from the main class package downward by default. Put the main class in a root package above controllers, services, repositories, and configuration classes, or configure an explicit base package.
- `@EnableAutoConfiguration` loads candidates from dependencies on the classpath. Conditions such as `@ConditionalOnClass`, `@ConditionalOnMissingBean`, and `@ConditionalOnProperty` decide whether each candidate applies.
- Values come from `application.properties`, `application.yml`, profile-specific files, environment variables, command-line arguments, and other property sources. Higher-precedence sources override lower-precedence values.

When Spring Data JPA and a JDBC driver are present, a datasource and JPA infrastructure can be auto-configured if the required properties exist and the application has not supplied equivalent beans. If a user-defined `DataSource` exists, a `@ConditionalOnMissingBean` condition usually makes the default configuration back off.

````codetrove-samelanguage

```java [file:OrderApplication.java]
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class OrderApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderApplication.class, args);
    }
}
```

```java [file:OrderProperties.java]
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "orders")
public record OrderProperties(String region, int timeoutMs) {}
```

```java [file:OrderConfiguration.java]
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(OrderProperties.class)
public class OrderConfiguration {
    // Bound values are available through constructor injection.
}
```

```java [file:CustomDataSourceConfiguration.java]
import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@Configuration
public class CustomDataSourceConfiguration {
    @Bean
    DataSource orderDataSource() {
        var dataSource = new DriverManagerDataSource();
        dataSource.setUrl("jdbc:postgresql://localhost:5432/orders");
        dataSource.setUsername("orders_app");
        dataSource.setPassword(System.getenv("ORDERS_DB_PASSWORD"));
        return dataSource;
    }
}
```

```yaml [file:application.yml]
spring:
  application:
    name: order-service
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
    username: orders_app
    password: ${ORDERS_DB_PASSWORD}
orders:
  region: ${AWS_REGION:local}
  timeout-ms: 1500
```

```xml [file:pom.xml]
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
</dependencies>
```

````

At startup, Spring creates an application context, discovers components, binds configuration properties, evaluates auto-configuration conditions, creates beans, and wires dependencies. Use the Actuator `conditions` endpoint or the `--debug` flag to inspect why auto-configuration matched or backed off. The exact result depends on the classpath, properties, profiles, and existing user-defined beans.

</details>
