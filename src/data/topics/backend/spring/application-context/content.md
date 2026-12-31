# Spring ApplicationContext vs BeanFactory

`BeanFactory` is the **basic container**: it creates, wires and returns beans. `ApplicationContext` **extends it** and adds what applications need: automatic post-processors, events, messages, resources and environment properties.

**Memory trick:** ApplicationContext = BeanFactory + automation + application services.

```mermaid
classDiagram
    BeanFactory <|-- ListableBeanFactory
    BeanFactory <|-- HierarchicalBeanFactory
    ListableBeanFactory <|-- ApplicationContext
    HierarchicalBeanFactory <|-- ApplicationContext
    MessageSource <|-- ApplicationContext
    ApplicationEventPublisher <|-- ApplicationContext
    ResourcePatternResolver <|-- ApplicationContext
    EnvironmentCapable <|-- ApplicationContext
```

## Comparison

| Feature | Plain `BeanFactory` | `ApplicationContext` |
|---|---|---|
| Singleton creation | On first request (lazy) | At refresh (eager, unless lazy) |
| `@Autowired`, `@PostConstruct` | Only if you add the processors | Automatic with annotation-based or component-scanned contexts |
| `BeanPostProcessor` registration | Manual | Automatic |
| AOP / `@Transactional` proxies | Manual setup | Works once the feature is enabled |
| Events | No | Yes |
| Messages (i18n) | No | Yes |
| Environment and resources | No | Yes |
| Typical use | Framework internals, learning | Applications and tests |

## Refresh in short

```mermaid
flowchart TD
    A[Load bean definitions] --> B[Run BeanFactoryPostProcessors, including configuration and scanning]
    B --> C[Register BeanPostProcessors]
    C --> D[Set up messages and events]
    D --> E[Create non-lazy singletons]
    E --> F[Publish ContextRefreshedEvent]
```

## Examples

<details>
<summary><strong>Q1. What is the visible difference between the two?</strong></summary>

Needs `spring-context` and `jakarta.annotation-api`.

````codetrove-samelanguage

```java [file:FactoryVsContext.java]
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.beans.factory.support.RootBeanDefinition;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class FactoryVsContext {

    static class Greeter {
        Greeter() { System.out.println("  constructor"); }

        @PostConstruct void init() { System.out.println("  @PostConstruct"); }
    }

    public static void main(String[] args) {
        System.out.println("BeanFactory");
        var factory = new DefaultListableBeanFactory();
        factory.registerBeanDefinition("greeter", new RootBeanDefinition(Greeter.class));
        System.out.println("  ready");
        factory.getBean("greeter");

        System.out.println("ApplicationContext");
        try (var ctx = new AnnotationConfigApplicationContext(Greeter.class)) {
            System.out.println("  ready");
        }
    }
}
```

```text [file:Expected output]
BeanFactory
  ready
  constructor
ApplicationContext
  constructor
  @PostConstruct
  ready
```

````

</details>

<details>
<summary><strong>Q2. How are beans registered?</strong></summary>

| Way | Use for |
|---|---|
| `@Component`, `@Service`, `@Repository` + `@ComponentScan` | Your own classes |
| `@Configuration` + `@Bean` | Third-party classes or custom construction |
| `@Import` | Pulling in other configuration |

````codetrove-samelanguage

```java [file:AppConfig.java]
import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

@Configuration
@ComponentScan("demo.service")
public class AppConfig {
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
```

````

</details>

<details>
<summary><strong>Q3. How is a dependency resolved?</strong></summary>

Spring finds candidates **by type**. A `@Qualifier` narrows them. If several remain, it looks at `@Primary`, then priority, then the parameter or field name. A required dependency that stays ambiguous or missing fails startup.

````codetrove-samelanguage

```java [file:PaymentConfig.java]
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class PaymentConfig {
    interface Gateway { }

    @Bean @Primary Gateway card() { return new Gateway() { }; }
    @Bean Gateway upi() { return new Gateway() { }; }

    @Bean String defaultCheckout(Gateway gateway) {          // gets card
        return "card checkout";
    }

    @Bean String upiCheckout(@Qualifier("upi") Gateway gateway) {
        return "upi checkout";
    }
}
```

````

</details>

<details>
<summary><strong>Q4. What extra services does the context give?</strong></summary>

````codetrove-samelanguage

```java [file:ContextServicesDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;

public class ContextServicesDemo {

    record OrderPlaced(long id) { }

    @Configuration
    static class Listeners {
        @EventListener
        void on(OrderPlaced event) { System.out.println("order " + event.id()); }
    }

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(Listeners.class)) {
            ctx.publishEvent(new OrderPlaced(7));
            System.out.println(ctx.getEnvironment().getProperty("java.version"));
            System.out.println(ctx.getResource("classpath:app.properties").exists());
        }
    }
}
```

````

</details>

<details>
<summary><strong>Q5. Why avoid using the context as a service locator?</strong></summary>

````codetrove-samelanguage

```java [file:InjectionStyle.java]
import org.springframework.context.ApplicationContext;

class Hidden {
    private final ApplicationContext ctx;
    Hidden(ApplicationContext ctx) { this.ctx = ctx; }

    void pay() { ctx.getBean(Biller.class).bill(); }   // dependency is hidden
}

class Clear {
    private final Biller biller;
    Clear(Biller biller) { this.biller = biller; }     // visible and easy to test

    void pay() { biller.bill(); }
}

interface Biller { void bill(); }
```

````

</details>

## Pitfalls

| Pitfall | Effect |
|---|---|
| Context used as a service locator | Hidden dependencies |
| Many different test contexts | Slow test suites |
| Static access to the container | Harder lifecycle and isolation |
| Expensive work during refresh | Slow startup |

## Interview points

- `ApplicationContext` is a `BeanFactory` with more features.
- In Spring Boot, `SpringApplication.run` creates and refreshes the context.
- Scanning and configuration register **definitions** first; objects are created later.

**Related:** [IoC / DI](/content/tree/backend/spring/ioc-di), [Bean Lifecycle](/content/tree/backend/spring/bean-lifecycle), [Spring Boot Auto-Configuration](/content/tree/backend/spring-boot/auto-configuration).
