# Spring Bean Lifecycle

A **Spring bean** is an object managed by the container. The container creates it, wires it, initialises it, hands it out and, for singletons, destroys it on shutdown.

**Memory trick: "I Populate Aware Before Init After, Use, Destroy"**

## The steps

| # | Step | What happens | Your hook |
|---|---|---|---|
| 1 | Instantiate | Constructor runs (constructor injection happens here) | constructor |
| 2 | Populate | Field and setter injection | `@Autowired` |
| 3 | Aware | Bean learns its name and container | `BeanNameAware`, `ApplicationContextAware` |
| 4 | Before init | Post-processors run; `@PostConstruct` is called in this phase | `@PostConstruct` |
| 5 | Init | Interface method, then custom method | `afterPropertiesSet()`, `initMethod` |
| 6 | After init | Post-processors may wrap the bean in a proxy | `BeanPostProcessor` |
| 7 | Use | Bean serves requests | business methods |
| 8 | Destroy | Context closes | `@PreDestroy`, `destroy()`, `destroyMethod` |

```mermaid
flowchart LR
    A[Bean definition] --> B[1. Instantiate]
    B --> C[2. Populate dependencies]
    C --> D[3. Aware callbacks]
    D --> E[4. Before-init processors and PostConstruct]
    E --> F[5. afterPropertiesSet then initMethod]
    F --> G[6. After-init processors, proxy]
    G --> H[7. Ready to use]
    H --> I[8. PreDestroy, destroy, destroyMethod]
```

## Examples

<details>
<summary><strong>Q1. Can I see every step in order?</strong></summary>

Needs `org.springframework:spring-context` and `jakarta.annotation:jakarta.annotation-api` (Spring 6+, Java 17+).

````codetrove-samelanguage

```java [file:LifecycleDemo.java]
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.BeanNameAware;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

public class LifecycleDemo {

    static class Repo { }

    static class OrderService implements BeanNameAware, InitializingBean, DisposableBean {
        OrderService() { System.out.println("1 constructor"); }

        @Autowired void setRepo(Repo repo) { System.out.println("2 inject"); }

        @Override public void setBeanName(String name) { System.out.println("3 aware: " + name); }

        @PostConstruct void post() { System.out.println("4 @PostConstruct"); }

        @Override public void afterPropertiesSet() { System.out.println("5a afterPropertiesSet"); }

        void customInit() { System.out.println("5b initMethod"); }

        @PreDestroy void pre() { System.out.println("8a @PreDestroy"); }

        @Override public void destroy() { System.out.println("8b destroy"); }

        void customDestroy() { System.out.println("8c destroyMethod"); }
    }

    static class Tracer implements BeanPostProcessor {
        @Override public Object postProcessAfterInitialization(Object bean, String name) {
            if (bean instanceof OrderService) System.out.println("6 after init");
            return bean;
        }
    }

    @Configuration
    static class Config {
        @Bean static Tracer tracer() { return new Tracer(); }
        @Bean Repo repo() { return new Repo(); }

        @Bean(initMethod = "customInit", destroyMethod = "customDestroy")
        OrderService orderService() { return new OrderService(); }
    }

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(Config.class)) {
            ctx.getBean(OrderService.class);
            System.out.println("7 in use");
        }
    }
}
```

```text [file:Expected order]
1 constructor
2 inject
3 aware: orderService
4 @PostConstruct
5a afterPropertiesSet
5b initMethod
6 after init
7 in use
8a @PreDestroy
8b destroy
8c destroyMethod
```

````

</details>

<details>
<summary><strong>Q2. Construction vs initialisation: what is the difference?</strong></summary>

| | Constructor | `@PostConstruct` |
|---|---|---|
| Constructor-injected dependencies | Available | Available |
| Field and setter dependencies | **Not yet** | Available |
| Good for | Assigning `final` fields | Validation, warming a small cache |

````codetrove-samelanguage

```java [file:PriceService.java]
import java.util.Map;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;

public class PriceService {
    @Autowired private PriceRepository repo;
    private Map<String, Integer> cache;

    public PriceService() {
        // repo is still null here
    }

    @PostConstruct
    void load() {
        cache = repo.findAll();   // repo is injected now
    }
}

interface PriceRepository {
    Map<String, Integer> findAll();
}
```

````

</details>

<details>
<summary><strong>Q3. How is a proxy applied?</strong></summary>

A `BeanPostProcessor` can return a **different object** after initialisation. That is usually how `@Transactional` and `@Async` proxies appear (circular references can create them earlier).

```mermaid
sequenceDiagram
    participant C as Caller
    participant P as Proxy
    participant B as Target bean
    C->>P: placeOrder()
    P->>P: begin transaction
    P->>B: placeOrder()
    B-->>P: return
    P->>P: commit
    P-->>C: return
```

`@PostConstruct` runs on the raw bean, so `@Transactional` does not apply there. A call from the bean to itself also skips the proxy.

</details>

<details>
<summary><strong>Q4. Do prototype beans get destroyed?</strong></summary>

| Scope | Created | Init callbacks | Destroy callbacks |
|---|---|---|---|
| singleton | At startup (unless lazy) | Yes | Yes, on context close |
| prototype | On every request | Yes | **No**, you clean up |
| request / session | Per request or session | Yes | Yes, when it ends |

````codetrove-samelanguage

```java [file:ReportBuilder.java]
import jakarta.annotation.PreDestroy;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Component
@Scope("prototype")
public class ReportBuilder {
    @PreDestroy
    void cleanup() {
        // Spring does NOT call this for a prototype
    }
}
```

````

</details>

<details>
<summary><strong>Q5. How does shutdown ordering work?</strong></summary>

A bean that **depends on** another is destroyed **first**, so a service can still use its pool while closing.

```mermaid
flowchart LR
    S[Start: DataSource] --> T[then OrderService]
    T --> U[Stop: OrderService]
    U --> V[then DataSource]
```

````codetrove-samelanguage

```java [file:ShutdownConfig.java]
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ShutdownConfig {
    @Bean(destroyMethod = "shutdown")
    ExecutorService workers() {
        return Executors.newFixedThreadPool(4);
    }
}
```

````

In a plain Java app, use try-with-resources or `ctx.registerShutdownHook()`. A forced kill (`kill -9`) runs no callbacks.

</details>

## Pitfalls

| Pitfall | Do this instead |
|---|---|
| Long or blocking work during startup | Run it after startup, or asynchronously |
| Business workflows in lifecycle callbacks | Call them from a service, event or scheduler |
| Expecting prototype beans to be destroyed | Close their resources yourself |
| Hand-managing clients and pools | Let the framework's lifecycle handle them |

## Interview points

- A `BeanPostProcessor` works on bean instances; a `BeanFactoryPostProcessor` changes bean definitions before those instances exist.
- Init order: `@PostConstruct`, `afterPropertiesSet()`, `initMethod`. Destroy order: `@PreDestroy`, `destroy()`, `destroyMethod`.
- Proxies are normally applied after initialisation.
- Dependents are destroyed before their dependencies.

**Related:** [IoC / DI](/content/tree/backend/spring/ioc-di), [Application Context](/content/tree/backend/spring/application-context).
