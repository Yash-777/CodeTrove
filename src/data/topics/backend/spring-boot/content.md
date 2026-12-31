
# Spring Boot Auto-Configuration and `@Enable…` Annotations

> Examples target Spring Boot 3.x (Java 17+).

## Boot and auto-configuration

<details>
<summary><b>@SpringBootApplication</b>: application entry point</summary>

Combines `@SpringBootConfiguration`, `@EnableAutoConfiguration` and `@ComponentScan`.

```java
@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```

</details>

<details>
<summary><b>@SpringBootConfiguration</b>: marks the main configuration</summary>

A form of `@Configuration` that Boot tests search for.

```java
@SpringBootConfiguration
@EnableAutoConfiguration
@ComponentScan
public class DemoApplication { }
```

</details>

<details>
<summary><b>@EnableAutoConfiguration</b>: configure beans from the classpath</summary>

```java
@SpringBootConfiguration
@EnableAutoConfiguration(exclude = DataSourceAutoConfiguration.class)
public class DemoApplication { }
```

Run with `--debug` to see which conditions matched.

</details>

<details>
<summary><b>@ComponentScan</b>: find your own beans</summary>

```java
@Configuration
@ComponentScan(basePackages = {"com.example.app", "com.example.shared"})
class ScanConfig { }
```

</details>

<details>
<summary><b>@EnableConfigurationProperties</b>: typed properties</summary>

```java
@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(String host, int port) { }

@Configuration
@EnableConfigurationProperties(MailProperties.class)
class MailConfig { }
```

```properties
app.mail.host=smtp.example.com
app.mail.port=587
```

</details>

## Core features

<details>
<summary><b>@EnableTransactionManagement</b> + <b>@Transactional</b></summary>

Dependency: `spring-boot-starter-data-jpa` or `spring-boot-starter-jdbc`. Boot enables it when a transaction manager exists.

```java
@Service
class OrderService {
    @Transactional(rollbackFor = Exception.class)
    public void place(Order order) throws Exception {
        // several database writes, committed or rolled back together
    }
}
```

</details>

<details>
<summary><b>@EnableRetry</b> + <b>@Retryable</b> + <b>@Recover</b></summary>

Dependencies: `spring-retry`, `spring-boot-starter-aop`.

```java
@Configuration
@EnableRetry
class RetryConfig { }

@Service
class StockClient {
    @Retryable(retryFor = IllegalStateException.class, maxAttempts = 3,
               backoff = @Backoff(delay = 1000))
    public int stock(String sku) {
        throw new IllegalStateException("service down");
    }

    @Recover
    public int fallback(IllegalStateException e, String sku) {
        return 0;
    }
}
```

</details>

<details>
<summary><b>@EnableAsync</b> + <b>@Async</b></summary>

Dependency: `spring-boot-starter`.

```java
@Configuration
@EnableAsync
class AsyncConfig { }

@Service
class MailService {
    @Async
    public CompletableFuture<String> send(String to) {
        return CompletableFuture.completedFuture("sent to " + to);
    }
}
```

</details>

<details>
<summary><b>@EnableScheduling</b> + <b>@Scheduled</b></summary>

Dependency: `spring-boot-starter`.

```java
@Configuration
@EnableScheduling
class SchedulingConfig { }

@Component
class Jobs {
    @Scheduled(cron = "0 0 6 * * *", zone = "Asia/Kolkata")
    void daily() { }

    @Scheduled(fixedDelay = 5000)
    void poll() { }
}
```

</details>

<details>
<summary><b>@EnableCaching</b> + <b>@Cacheable</b> + <b>@CachePut</b> + <b>@CacheEvict</b></summary>

Dependency: `spring-boot-starter-cache`.

```java
@Configuration
@EnableCaching
class CacheConfig { }

@Service
class CarService {
    @Cacheable("cars")
    public Car find(Long id) { return new Car(id, "Swift"); }

    @CachePut(value = "cars", key = "#car.id")
    public Car update(Car car) { return car; }

    @CacheEvict(value = "cars", key = "#id")
    public void delete(Long id) { }
}

record Car(Long id, String name) { }
```

</details>

<details>
<summary><b>@EnableAspectJAutoProxy</b> + <b>@Aspect</b></summary>

Dependency: `spring-boot-starter-aop`. Boot enables proxying for you.

```java
@Aspect
@Component
class TimingAspect {
    @Around("within(com.example.app.service..*)")
    Object time(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            System.out.println(pjp.getSignature() + " " + (System.nanoTime() - start) + " ns");
        }
    }
}
```

</details>

<details>
<summary><b>@EnableResilientMethods</b> (Spring Framework 7 / Boot 4 only)</summary>

Built-in retry, with no `spring-retry` dependency. Its `@Retryable` comes from `org.springframework.resilience.annotation`.

```java
@Configuration
@EnableResilientMethods
class ResilienceConfig { }

@Service
class QuoteService {
    @Retryable
    public String quote() { return "ok"; }
}
```

</details>

## Web and security

<details>
<summary><b>@EnableWebSecurity</b></summary>

Dependency: `spring-boot-starter-security`.

```java
@Configuration
@EnableWebSecurity
class SecurityConfig {
    @Bean
    SecurityFilterChain chain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/public/**").permitAll()
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }
}
```

</details>

<details>
<summary><b>@EnableMethodSecurity</b> + <b>@PreAuthorize</b></summary>

Dependency: `spring-boot-starter-security`. Not enabled by default.

```java
@Configuration
@EnableMethodSecurity
class MethodSecurityConfig { }

@Service
class AdminService {
    @PreAuthorize("hasRole('ADMIN')")
    public void purge() { }
}
```

</details>

<details>
<summary><b>@EnableWebMvc</b>: usually leave it out in Boot</summary>

It switches off Boot's MVC auto-configuration. To customise and keep the defaults, implement `WebMvcConfigurer` without it.

```java
@Configuration
class WebConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**").allowedOrigins("https://example.com");
    }
}
```

</details>

## Data

<details>
<summary><b>@EnableJpaRepositories</b> + <b>@EntityScan</b></summary>

Dependency: `spring-boot-starter-data-jpa` and a driver. Needed mainly when these classes sit outside the application's package.

```java
@Configuration
@EnableJpaRepositories("com.example.data.repo")
@EntityScan("com.example.data.entity")
class JpaConfig { }
```

</details>

<details>
<summary><b>@EnableJpaAuditing</b> + <b>@CreatedDate</b></summary>

Dependency: `spring-boot-starter-data-jpa`.

```java
@Configuration
@EnableJpaAuditing
class AuditConfig { }

@Entity
@EntityListeners(AuditingEntityListener.class)
class Invoice {
    @Id @GeneratedValue Long id;
    @CreatedDate Instant createdAt;
    @LastModifiedDate Instant updatedAt;
}
```

</details>

## Messaging and cloud

<details>
<summary><b>@EnableKafka</b> + <b>@KafkaListener</b></summary>

Dependency: `spring-kafka`. Boot enables it for you.

```java
@Component
class OrderListener {
    @KafkaListener(topics = "orders", groupId = "billing")
    void on(String message) { }
}
```

</details>

<details>
<summary><b>@EnableRabbit</b> + <b>@RabbitListener</b></summary>

Dependency: `spring-boot-starter-amqp`. Boot enables it for you.

```java
@Component
class EmailListener {
    @RabbitListener(queues = "emails")
    void on(String message) { }
}
```

</details>

<details>
<summary><b>@EnableJms</b> + <b>@JmsListener</b></summary>

Dependency: `spring-boot-starter-artemis`. Boot enables it for you.

```java
@Component
class AuditListener {
    @JmsListener(destination = "audit")
    void on(String message) { }
}
```

</details>

<details>
<summary><b>@EnableFeignClients</b> + <b>@FeignClient</b></summary>

Dependency: `spring-cloud-starter-openfeign`, with the Spring Cloud BOM.

```java
@SpringBootApplication
@EnableFeignClients
public class DemoApplication { }

@FeignClient(name = "users", url = "https://api.example.com")
interface UserClient {
    @GetMapping("/users/{id}")
    String user(@PathVariable("id") Long id);
}
```

</details>

## Build a starter

<details>
<summary><b>@AutoConfiguration</b> + conditions (Boot 2.7+)</summary>

```java
@AutoConfiguration
@ConditionalOnClass(name = "org.slf4j.Logger")
@ConditionalOnProperty(name = "api.request.logging.enabled", havingValue = "true")
public class ApiRequestLoggingAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public RequestLogger requestLogger() {
        return new RequestLogger(); // illustrative class
    }
}
```

For Boot older than 2.7, use `@Configuration(proxyBeanMethods = false)` instead of `@AutoConfiguration`.

</details>

<details>
<summary><b>Registration files</b></summary>

`META-INF/spring.factories` (Boot 2.x):

```properties
org.springframework.boot.autoconfigure.EnableAutoConfiguration=\
  com.github.yash777.apirequestlogging.autoconfigure.ApiRequestLoggingAutoConfiguration
```

`META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (Boot 2.7+):

```text
com.github.yash777.apirequestlogging.autoconfigure.ApiRequestLoggingAutoConfiguration
```

</details>

---

**Proxy pitfall:** with default proxying, a call within the same class skips `@Transactional`, `@Retryable`, `@Async` and `@Cacheable`. Put the annotated method in another bean.
