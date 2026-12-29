# Spring Annotation Interview Questions

Questions an interviewer actually asks about Spring annotations, answered the way you would answer them for a car-garage service: a short definition, the mechanism, the trade-off, and a runnable example with its output. Patterns follow the same style as the project's other interview pages.

**How to use the examples:** each question has a "Try it" block. Copy the files into the project from the setup question below and run the `Demo` class. Examples are standalone `main` programs, or small Spring Boot apps for the web and configuration questions.

<details>
<summary><strong>Setup. Project files shared by every example</strong></summary>

### Question
How do I run the examples on this page?

### Answer
Two small Maven projects. The **core** project (plain `spring-context`, no Boot) runs most examples with `mvn compile exec:java`. The **boot** project is used only where Boot is needed (`@SpringBootApplication`, `@ConfigurationProperties`, MVC). Every example that mentions `Engine` uses the interface below. Put it in `src/main/java` next to the example's files (default package in the core project).

````codetrove-samelanguage

```xml [file:pom-core.xml]
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>demo</groupId>
  <artifactId>garage-core</artifactId>
  <version>1.0</version>

  <properties>
    <maven.compiler.release>17</maven.compiler.release>
    <!-- use the Spring version you already work with (6.x or 7.x, Java 17+) -->
    <spring.version>6.2.11</spring.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.springframework</groupId>
      <artifactId>spring-context</artifactId>
      <version>${spring.version}</version>
    </dependency>
    <dependency>
      <groupId>org.springframework</groupId>
      <artifactId>spring-tx</artifactId>
      <version>${spring.version}</version>
    </dependency>
    <dependency>
      <groupId>jakarta.annotation</groupId>
      <artifactId>jakarta.annotation-api</artifactId>
      <version>2.1.1</version>
    </dependency>
    <dependency>
      <groupId>jakarta.inject</groupId>
      <artifactId>jakarta.inject-api</artifactId>
      <version>2.0.1</version>
    </dependency>
  </dependencies>
</project>
```

```xml [file:pom-boot.xml]
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <!-- use the Boot version you already work with -->
    <version>3.5.0</version>
  </parent>
  <groupId>demo</groupId>
  <artifactId>garage-boot</artifactId>
  <version>1.0</version>

  <properties>
    <java.version>17</java.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
  </dependencies>
</project>
```

```java [file:Engine.java]
/** The interface every "which bean?" example injects. */
public interface Engine {
    String start();
}
```

````

On Spring Boot 4 / Spring 7 some starters and packages were renamed, so adjust the Boot pom and imports to your version. Expected outputs on this page were traced from Spring's documented behaviour, not captured from a run, so treat a mismatch as a reason to check your version, not as a typo.

</details>

<details>
<summary><strong>Q1. What is the difference between @Component, @Service, @Repository and @Controller?</strong></summary>

### Question
Four stereotypes, one container. Are they interchangeable?

### Answer
They are all `@Component` meta-annotated and all become `BeanDefinition`s during component scanning. The differences are intent plus one behavioural extra:

| Annotation | Behaviour beyond `@Component` |
|---|---|
| `@Component` | none: generic scanned bean |
| `@Service` | none: marks the service layer |
| `@Repository` | adds persistence-exception translation to `DataAccessException` (where a `PersistenceExceptionTranslator` exists) |
| `@Controller` | marks an MVC handler; `RequestMappingHandlerMapping` discovers its `@RequestMapping` methods |
| `@RestController` | `@Controller` + `@ResponseBody` on every method |

**What the interviewer wants:** you know `@Service` is documentation, not behaviour, and that `@Repository` has one real effect.

### Try it

````codetrove-samelanguage

```java [file:Car.java]
import org.springframework.stereotype.Component;

@Component
public class Car { }
```

```java [file:CarRepository.java]
import org.springframework.stereotype.Repository;

@Repository
public class CarRepository { /* DAO-style access, exceptions translated */ }
```

```java [file:CarService.java]
import org.springframework.stereotype.Service;

@Service
public class CarService { }
```

```java [file:CarController.java]
import org.springframework.stereotype.Controller;

@Controller
public class CarController { }
```

```java [file:StereotypesDemo.java]
import java.lang.annotation.Annotation;

import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Controller;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;

public class StereotypesDemo {

    public static void main(String[] args) {
        System.out.println("Is the annotation meta-annotated with @Component?");
        check(Service.class);
        check(Repository.class);
        check(Controller.class);

        // classes are registered directly here; @ComponentScan would discover them the same way
        try (var ctx = new AnnotationConfigApplicationContext(
                Car.class, CarRepository.class, CarService.class, CarController.class)) {
            System.out.println("\nApplication beans (name -> class):");
            for (String name : ctx.getBeanDefinitionNames()) {
                if (ctx.getBeanFactory().getBeanDefinition(name).getRole() == BeanDefinition.ROLE_APPLICATION) {
                    System.out.printf("  %-15s -> %s%n", name, ctx.getType(name).getSimpleName());
                }
            }
        }
    }

    static void check(Class<? extends Annotation> annotation) {
        System.out.printf("  %-12s %s%n", "@" + annotation.getSimpleName(),
                AnnotatedElementUtils.isAnnotated(annotation, Component.class));
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=StereotypesDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

Is the annotation meta-annotated with @Component?
  @Service     true
  @Repository  true
  @Controller  true

Application beans (name -> class):
  car             -> Car
  carRepository   -> CarRepository
  carService      -> CarService
  carController   -> CarController
```

````

### What it shows
- All three stereotypes are meta-annotated with `@Component`, which is why scanning picks them up.
- The container treats the four classes identically: same default bean-name rule (decapitalised class name), same singleton scope.
- The `@Repository` exception translation is not visible here because it needs a persistence setup (`PersistenceExceptionTranslationPostProcessor` plus a translator).

</details>

<details>
<summary><strong>Q2. @Component vs @Bean: which one and when?</strong></summary>

### Question
Both register beans. Why do we need both?

### Answer
`@Component` is discovered by **classpath scanning**; the container instantiates the class and does constructor injection. `@Bean` is a **factory method**; you write the construction logic yourself, which allows builders, third-party classes, conditional creation and setting properties that have no setter.

Use `@Bean` for classes you cannot annotate (libraries), for `@Conditional` variants, and when the bean name must be stable (the method name becomes the bean name). Use `@Component` for your own plain classes.

**Trap:** inside `@Configuration(proxyBeanMethods = false)`, calling one `@Bean` method from another runs the method as plain Java and creates a **new instance** instead of returning the singleton. The default (`proxyBeanMethods = true`) makes the configuration class a CGLIB proxy that intercepts those calls.

### Try it

````codetrove-samelanguage

```java [file:PetrolEngine.java]
import org.springframework.stereotype.Component;

@Component
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:ElectricMotor.java]
import java.util.concurrent.atomic.AtomicInteger;

/** Not annotated: only a @Bean method creates it. Counts how many times it is constructed. */
public class ElectricMotor implements Engine {

    static final AtomicInteger CREATED = new AtomicInteger();

    public ElectricMotor() { CREATED.incrementAndGet(); }

    public String start() { return "electric"; }
}
```

```java [file:Garage.java]
public class Garage {

    private final Engine engine;

    public Garage(Engine engine) { this.engine = engine; }

    public Engine engine() { return engine; }
}
```

```java [file:FullConfig.java]
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration                                   // proxyBeanMethods = true (default)
public class FullConfig {

    @Bean
    public Engine electricMotor() { return new ElectricMotor(); }

    @Bean
    public Garage garage() { return new Garage(electricMotor()); }   // intercepted -> same singleton
}
```

```java [file:LiteConfig.java]
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class LiteConfig {

    @Bean
    public Engine electricMotor() { return new ElectricMotor(); }

    @Bean
    public Garage garage() { return new Garage(electricMotor()); }   // plain call -> NEW ElectricMotor
}
```

```java [file:ComponentVsBeanDemo.java]
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class ComponentVsBeanDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(PetrolEngine.class, FullConfig.class)) {
            System.out.println("Application beans: " + appBeans(ctx));
        }
        System.out.println();
        check("@Configuration (full)", FullConfig.class);
        check("proxyBeanMethods = false", LiteConfig.class);
    }

    static List<String> appBeans(ConfigurableApplicationContext ctx) {
        return Arrays.stream(ctx.getBeanDefinitionNames())
                .filter(n -> ctx.getBeanFactory().getBeanDefinition(n).getRole() == BeanDefinition.ROLE_APPLICATION)
                .toList();
    }

    static void check(String label, Class<?> config) {
        ElectricMotor.CREATED.set(0);
        try (var ctx = new AnnotationConfigApplicationContext(config)) {
            boolean sameBean = ctx.getBean(Garage.class).engine() == ctx.getBean("electricMotor");
            boolean cglib = ctx.getBean(config).getClass().getName().contains("CGLIB");
            System.out.printf("%-26s engines created=%d  garage uses the bean=%-5s  config is CGLIB proxy=%s%n",
                    label, ElectricMotor.CREATED.get(), sameBean, cglib);
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=ComponentVsBeanDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

Application beans: [petrolEngine, fullConfig, electricMotor, garage]

@Configuration (full)      engines created=1  garage uses the bean=true   config is CGLIB proxy=true
proxyBeanMethods = false   engines created=2  garage uses the bean=false  config is CGLIB proxy=false
```

````

### What it shows
- `@Component` gives the bean name `petrolEngine` (decapitalised class name). The `@Bean` method names `electricMotor` and `garage` become bean names.
- Full mode: one `ElectricMotor` and the garage uses it, because the configuration class is a CGLIB proxy.
- Lite mode: two `ElectricMotor` objects. The one the garage holds is **not** the container's bean.

</details>

<details>
<summary><strong>Q3. How do you inject every implementation of an interface?</strong></summary>

### Question
A fleet admin should be able to start any engine. Do we need a lookup service?

### Answer
No, inject a collection. Spring populates `List<T>`, `Set<T>` and `Map<String, T>` (map key = bean name).

`List<Engine>` ordering comes from `@Order`/`@Priority` (lower value first). The map keeps **registration order** and is not sorted by `@Order`. This is the **strategy pattern** with the container as registry, the right choice when the selection is data (config, request field) rather than code.

### Try it

````codetrove-samelanguage

```java [file:PetrolEngine.java]
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(2)
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:DieselEngine.java]
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class DieselEngine implements Engine {
    public String start() { return "diesel"; }
}
```

```java [file:ElectricMotor.java]
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(3)
public class ElectricMotor implements Engine {
    public String start() { return "electric"; }
}
```

```java [file:FleetService.java]
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

@Service
public class FleetService {

    private final Map<String, Engine> engines;   // key = bean name, registration order
    private final List<Engine> ordered;          // sorted by @Order

    public FleetService(Map<String, Engine> engines, List<Engine> ordered) {
        this.engines = engines;
        this.ordered = ordered;
    }

    public String start(String engineName) { return engines.get(engineName).start(); }

    public Set<String> names() { return engines.keySet(); }

    public List<String> startOrder() { return ordered.stream().map(Engine::start).toList(); }
}
```

```java [file:FleetDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class FleetDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(
                PetrolEngine.class, DieselEngine.class, ElectricMotor.class, FleetService.class)) {

            FleetService fleet = ctx.getBean(FleetService.class);
            System.out.println("Map keys (bean names) : " + fleet.names());
            System.out.println("List order (@Order)   : " + fleet.startOrder());
            System.out.println("start(\"dieselEngine\") : " + fleet.start("dieselEngine"));
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=FleetDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

Map keys (bean names) : [petrolEngine, dieselEngine, electricMotor]
List order (@Order)   : [diesel, petrol, electric]
start("dieselEngine") : diesel
```

````

### What it shows
- The map holds all three beans keyed by bean name, in the order they were registered.
- The list is sorted by `@Order` (diesel 1, petrol 2, electric 3), not by registration order.
- A new engine class needs no change to `FleetService`.

</details>

<details>
<summary><strong>Q4. Field injection, setter injection or constructor injection?</strong></summary>

### Question
`@Autowired` works on all three. Which do you use in production and why?

### Answer
Constructor injection, with `final` fields. Reasons: dependencies are explicit and immutable, the class cannot exist half-built, a circular constructor dependency fails at startup instead of hiding, and `new CarService(engine)` works in a plain unit test with no container.

Field injection (`@Autowired private Engine engine;`) hides the dependency list, blocks `final`, and pushes tests towards reflection or `@SpringBootTest`. Setter injection is fine for genuinely optional dependencies, better expressed today as `ObjectProvider<Engine>` or `@Autowired(required = false)`.

### Try it

````codetrove-samelanguage

```java [file:ConstructorCarService.java]
import org.springframework.stereotype.Service;

@Service
public class ConstructorCarService {

    private final Engine engine;

    public ConstructorCarService(Engine engine) { this.engine = engine; }

    public String drive() { return "started " + engine.start(); }
}
```

```java [file:FieldCarService.java]
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class FieldCarService {

    @Autowired
    private Engine engine;            // not final, invisible from outside

    public String drive() { return "started " + engine.start(); }
}
```

```java [file:SetterCarService.java]
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class SetterCarService {

    private Engine engine;

    @Autowired(required = false)      // optional dependency
    public void setEngine(Engine engine) { this.engine = engine; }

    public String drive() { return engine == null ? "no engine available" : "started " + engine.start(); }
}
```

```java [file:CircularA.java]
import org.springframework.stereotype.Component;

@Component
public class CircularA {
    public CircularA(CircularB b) { }
}
```

```java [file:CircularB.java]
import org.springframework.stereotype.Component;

@Component
public class CircularB {
    public CircularB(CircularA a) { }
}
```

```java [file:InjectionStylesDemo.java]
import org.springframework.beans.BeansException;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.NestedExceptionUtils;

public class InjectionStylesDemo {

    public static void main(String[] args) {
        // 1. constructor injection: a plain unit test, no container
        Engine fake = () -> "fake";
        System.out.printf("%-40s: %s%n", "1. constructor injection, no container",
                new ConstructorCarService(fake).drive());

        // 2. field injection: nothing can set the private field without the container
        String result;
        try {
            new FieldCarService().drive();
            result = "worked";
        } catch (NullPointerException e) {
            result = "NullPointerException (field never injected)";
        }
        System.out.printf("%-40s: %s%n", "2. field injection, no container", result);

        // 3. constructor cycle: fails when the container starts
        try (var ctx = new AnnotationConfigApplicationContext(CircularA.class, CircularB.class)) {
            result = "started";
        } catch (BeansException e) {
            result = NestedExceptionUtils.getRootCause(e).getClass().getSimpleName();
        }
        System.out.printf("%-40s: %s%n", "3. constructor cycle, container start", result);

        // 4. optional setter dependency with no Engine bean registered
        try (var ctx = new AnnotationConfigApplicationContext(SetterCarService.class)) {
            System.out.printf("%-40s: %s%n", "4. optional setter, no Engine bean",
                    ctx.getBean(SetterCarService.class).drive());
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=InjectionStylesDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

1. constructor injection, no container  : started fake
2. field injection, no container        : NullPointerException (field never injected)
3. constructor cycle, container start   : BeanCurrentlyInCreationException
4. optional setter, no Engine bean      : no engine available
```

````

### What it shows
- Constructor injection: the service is testable with a lambda. The compiler forces you to pass the dependency.
- Field injection: outside the container the field is `null`. Nothing in the constructor tells you it is needed.
- A constructor cycle fails at startup (root cause `BeanCurrentlyInCreationException`) instead of surfacing later at runtime.
- An optional setter dependency lets the container start without the bean.

</details>

<details>
<summary><strong>Q5. Does Spring match a field name to a bean name automatically?</strong></summary>

### Question
I removed `@Qualifier` and it still works. Why?

### Answer
Because the last fallback before failing is **dependency-name matching**: if several candidates remain and one bean name equals the field or parameter name, it is chosen.

It works, but it is incidental design: renaming the field or the bean silently changes the wiring, and it stops mattering the moment a `@Primary` appears (primary is checked first). Treat it as a debugging explanation, not a technique.

### Try it

````codetrove-samelanguage

```java [file:PetrolEngine.java]
import org.springframework.stereotype.Component;

@Component
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:PrimaryPetrolEngine.java]
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
@Primary
public class PrimaryPetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:DieselEngine.java]
import org.springframework.stereotype.Component;

@Component
public class DieselEngine implements Engine {
    public String start() { return "diesel"; }
}
```

```java [file:ByNameService.java]
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class ByNameService {

    @Autowired
    private Engine dieselEngine;      // field name matches bean "dieselEngine"

    public String which() { return dieselEngine.start(); }
}
```

```java [file:AnyNameService.java]
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class AnyNameService {

    @Autowired
    private Engine engine;            // matches no bean name

    public String which() { return engine.start(); }
}
```

```java [file:FieldNameDemo.java]
import org.springframework.beans.BeansException;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.NestedExceptionUtils;

public class FieldNameDemo {

    public static void main(String[] args) {
        run("no @Primary, field named dieselEngine", ByNameService.class,
                PetrolEngine.class, DieselEngine.class);
        run("@Primary petrol beats the name match", ByNameService.class,
                PrimaryPetrolEngine.class, DieselEngine.class);
        run("field named engine, no @Primary", AnyNameService.class,
                PetrolEngine.class, DieselEngine.class);
    }

    static void run(String label, Class<?> service, Class<?>... engines) {
        Class<?>[] all = new Class<?>[engines.length + 1];
        System.arraycopy(engines, 0, all, 0, engines.length);
        all[engines.length] = service;

        String result;
        try (var ctx = new AnnotationConfigApplicationContext(all)) {
            Object bean = ctx.getBean(service);
            result = bean instanceof ByNameService b ? b.which() : ((AnyNameService) bean).which();
        } catch (BeansException e) {
            result = NestedExceptionUtils.getRootCause(e).getClass().getSimpleName();
        }
        System.out.printf("%-40s: %s%n", label, result);
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=FieldNameDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

no @Primary, field named dieselEngine   : diesel
@Primary petrol beats the name match    : petrol
field named engine, no @Primary         : NoUniqueBeanDefinitionException
```

````

### What it shows
- Without `@Primary`, the field name `dieselEngine` selects the bean `dieselEngine`.
- With `@Primary` on another candidate, the primary wins and the name is never consulted.
- A field name that matches nothing leaves two candidates, so startup fails.

</details>

<details>
<summary><strong>Q6. @Autowired vs @Resource vs @Inject</strong></summary>

### Question
Are there alternatives to `@Autowired`, and do they differ?

### Answer
- `@Autowired` (Spring): resolves **by type**, supports `required = false`, works on constructors, fields, setters and methods.
- `@Inject` (JSR-330, `jakarta.inject`): resolves by type; Spring supports it. No `required` attribute. Pair it with `@Named` to pick by name.
- `@Resource` (JSR-250, `jakarta.annotation`): resolves **by name first** (explicit `name`, otherwise the field name), then by type.

Prefer the Spring annotation in Spring code (better diagnostics and the `required` flag), and the JSR-330 one in framework-neutral modules. Do not mix them in the same class, because reviewers cannot see the resolution rule.

### Try it

````codetrove-samelanguage

```java [file:PetrolEngine.java]
import org.springframework.stereotype.Component;

@Component
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:DieselEngine.java]
import org.springframework.stereotype.Component;

@Component
public class DieselEngine implements Engine {
    public String start() { return "diesel"; }
}
```

```java [file:AutowiredCar.java]
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;

@Component
public class AutowiredCar {
    @Autowired
    @Qualifier("dieselEngine")
    private Engine engine;

    public String engineName() { return engine.start(); }
}
```

```java [file:InjectCar.java]
import jakarta.inject.Inject;
import jakarta.inject.Named;
import org.springframework.stereotype.Component;

@Component
public class InjectCar {
    @Inject
    @Named("petrolEngine")
    private Engine engine;

    public String engineName() { return engine.start(); }
}
```

```java [file:ResourceCar.java]
import jakarta.annotation.Resource;
import org.springframework.stereotype.Component;

@Component
public class ResourceCar {
    @Resource(name = "dieselEngine")   // by name, whatever the field is called
    private Engine engine;

    public String engineName() { return engine.start(); }
}
```

```java [file:ResourceByFieldCar.java]
import jakarta.annotation.Resource;
import org.springframework.stereotype.Component;

@Component
public class ResourceByFieldCar {
    @Resource                          // no name: the field name is the bean name
    private Engine petrolEngine;

    public String engineName() { return petrolEngine.start(); }
}
```

```java [file:ResolutionDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class ResolutionDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(
                PetrolEngine.class, DieselEngine.class,
                AutowiredCar.class, InjectCar.class, ResourceCar.class, ResourceByFieldCar.class)) {

            System.out.printf("%-38s -> %s%n", "@Autowired + @Qualifier(\"dieselEngine\")",
                    ctx.getBean(AutowiredCar.class).engineName());
            System.out.printf("%-38s -> %s%n", "@Inject + @Named(\"petrolEngine\")",
                    ctx.getBean(InjectCar.class).engineName());
            System.out.printf("%-38s -> %s%n", "@Resource(name = \"dieselEngine\")",
                    ctx.getBean(ResourceCar.class).engineName());
            System.out.printf("%-38s -> %s%n", "@Resource on field petrolEngine",
                    ctx.getBean(ResourceByFieldCar.class).engineName());
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=ResolutionDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

@Autowired + @Qualifier("dieselEngine") -> diesel
@Inject + @Named("petrolEngine")       -> petrol
@Resource(name = "dieselEngine")       -> diesel
@Resource on field petrolEngine        -> petrol
```

````

### What it shows
- All four resolve one of two candidates, each through a different rule.
- `@Resource` is the only one where the field name itself can be the selector.
- `@Inject` needs `jakarta.inject-api` on the classpath; `@Resource` needs `jakarta.annotation-api` (both are in the core pom).

</details>

<details>
<summary><strong>Q7. Is @Entity a Spring annotation? What about @Valid and @Slf4j?</strong></summary>

### Question
Name the annotations in a typical Spring Boot service that are not Spring's.

### Answer
| Annotation | Actually from |
|---|---|
| `@Entity`, `@Table`, `@Id`, `@Column`, `@ManyToOne` | Jakarta Persistence (`jakarta.persistence`) |
| `@Valid`, `@NotNull`, `@Size`, `@Email` | Jakarta Bean Validation (`jakarta.validation`) |
| `@JsonProperty`, `@JsonIgnore` | Jackson |
| `@Slf4j`, `@Data`, `@RequiredArgsConstructor` | Lombok |
| `@Named`, `@Inject`, `@PostConstruct` | JSR-330 / JSR-250 (`jakarta.inject`, `jakarta.annotation`) |
| `@Override`, `@FunctionalInterface` | `java.lang` |

Spring merely *interprets* them: Hibernate provides the JPA implementation, Spring MVC triggers validation, Boot auto-configures a Jackson `ObjectMapper`, and `CommonAnnotationBeanPostProcessor` honours `@PostConstruct`.

Another clue is **retention**. Only `RUNTIME` annotations can be read by Spring at run time. `@Override` is `SOURCE` (gone after compilation), and Lombok's `@Slf4j` is `SOURCE` too: Lombok rewrites your code at compile time, and Spring never sees it.

**Why it matters:** it shows you understand who reads each annotation, and when, instead of memorising a list.

### Try it

````codetrove-samelanguage

```java [file:AnnotationOriginDemo.java]
import java.lang.annotation.Annotation;
import java.lang.annotation.Retention;

import jakarta.annotation.PostConstruct;
import jakarta.inject.Inject;
import org.springframework.stereotype.Component;

public class AnnotationOriginDemo {

    public static void main(String[] args) {
        System.out.printf("%-20s %-30s %s%n", "annotation", "package", "retention");
        show(Component.class);
        show(Inject.class);
        show(PostConstruct.class);
        show(FunctionalInterface.class);
        show(Override.class);
    }

    static void show(Class<? extends Annotation> annotation) {
        Retention retention = annotation.getAnnotation(Retention.class);
        System.out.printf("%-20s %-30s %s%n", "@" + annotation.getSimpleName(),
                annotation.getPackageName(), retention.value());
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=AnnotationOriginDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

annotation           package                        retention
@Component           org.springframework.stereotype RUNTIME
@Inject              jakarta.inject                 RUNTIME
@PostConstruct       jakarta.annotation             RUNTIME
@FunctionalInterface java.lang                      RUNTIME
@Override            java.lang                      SOURCE
```

````

### What it shows
- `@Component` is the only one from Spring itself; the others come from Jakarta or the JDK.
- `@Override` has `SOURCE` retention: it exists only for the compiler, so no framework could read it at run time.

</details>

<details>
<summary><strong>Q8. What does @SpringBootApplication actually do?</strong></summary>

### Question
One annotation starts the whole application. What is inside it?

### Answer
It is a composed annotation of three:

```java
@SpringBootConfiguration     // a @Configuration for this application
@EnableAutoConfiguration     // apply auto-configurations from the classpath, filtered by @ConditionalOn...
@ComponentScan               // scan the package of this class and below
```

Consequences worth mentioning:

- Putting the class in `garage` means `garage.service` is scanned but `outside` is not; `@ComponentScan("garage, outside")` (or `scanBasePackages`) fixes that.
- Auto-configuration runs **after** user configuration and backs off via `@ConditionalOnMissingBean`, which is why your own `@Bean` replaces Boot's default.
- `@SpringBootTest` finds this class as the configuration entry point.

### Try it

````codetrove-samelanguage

```java [file:garage/GarageApplication.java]
package garage;

import java.util.Arrays;
import java.util.Map;

import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.AutoConfigurationPackages;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

@SpringBootApplication
public class GarageApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(GarageApplication.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setBannerMode(Banner.Mode.OFF);
        app.setDefaultProperties(Map.of("logging.level.root", "WARN"));

        try (ConfigurableApplicationContext ctx = app.run(args)) {
            System.out.println("Spring meta-annotations of @SpringBootApplication:");
            Arrays.stream(SpringBootApplication.class.getAnnotations())
                    .map(a -> a.annotationType())
                    .filter(t -> t.getName().startsWith("org.springframework"))
                    .map(Class::getSimpleName)
                    .sorted()
                    .forEach(n -> System.out.println("  @" + n));

            System.out.println("Scan base package                  : " + AutoConfigurationPackages.get(ctx));
            System.out.println("garage.service.CarService scanned  : " + ctx.containsBean("carService"));
            System.out.println("outside.OutsideBean scanned        : " + ctx.containsBean("outsideBean"));
        }
    }
}
```

```java [file:garage/service/CarService.java]
package garage.service;

import org.springframework.stereotype.Service;

@Service
public class CarService { }
```

```java [file:outside/OutsideBean.java]
package outside;

import org.springframework.stereotype.Component;

@Component
public class OutsideBean { }
```

```text [file:Output]
# boot project: mvn spring-boot:run
# expected output (traced from Spring's documented behaviour, not captured from a run)

Spring meta-annotations of @SpringBootApplication:
  @ComponentScan
  @EnableAutoConfiguration
  @SpringBootConfiguration
Scan base package                  : [garage]
garage.service.CarService scanned  : true
outside.OutsideBean scanned        : false
```

````

### What it shows
- The three Spring annotations are the ones listed above (the exact set can differ in other Boot major versions).
- The scan starts at the package of the main class (`garage`), so `carService` is found and `outsideBean` is not.
- Boot's own start-up log lines are lowered to `WARN` so only the demo output shows.

</details>

<details>
<summary><strong>Q9. Why does @Transactional not work when I call the method from inside the same class?</strong></summary>

### Question
`CarService.save()` is `@Transactional` and `CarService.importFleet()` calls `this.save(...)`. No transaction is applied. Why?

### Answer
`@Transactional` is implemented by a **proxy**. `@EnableTransactionManagement` registers an auto-proxy creator (`InfrastructureAdvisorAutoProxyCreator`) that wraps the bean in a CGLIB or JDK proxy. The transaction starts when the **proxy** receives the call. An internal `this.save(...)` goes straight to the target object and never crosses the proxy, so no advice runs.

Fixes:

1. Move the transactional method to another bean and inject it.
2. Make `importFleet` itself `@Transactional` (one boundary, usually what you want).
3. `TransactionTemplate` for programmatic, proxy-free control.

The same proxy rule applies to `@Async`, `@Cacheable`, `@PreAuthorize` and `@Scheduled`.

### Try it

````codetrove-samelanguage

```java [file:LoggingTransactionManager.java]
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;

/** A transaction manager that only prints, so the transaction boundaries become visible. */
public class LoggingTransactionManager extends AbstractPlatformTransactionManager {

    @Override protected Object doGetTransaction() { return new Object(); }

    @Override protected void doBegin(Object tx, TransactionDefinition def) {
        System.out.println("  >> BEGIN " + def.getName());
    }

    @Override protected void doCommit(DefaultTransactionStatus status) {
        System.out.println("  << COMMIT");
    }

    @Override protected void doRollback(DefaultTransactionStatus status) {
        System.out.println("  << ROLLBACK");
    }
}
```

```java [file:TxConfig.java]
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableTransactionManagement
public class TxConfig {

    @Bean
    public PlatformTransactionManager transactionManager() {
        return new LoggingTransactionManager();
    }
}
```

```java [file:CarWriter.java]
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CarWriter {

    @Transactional
    public void save(String plate) {
        System.out.println("    saving " + plate);
    }
}
```

```java [file:CarService.java]
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CarService {

    private final CarWriter writer;

    public CarService(CarWriter writer) { this.writer = writer; }

    @Transactional
    public void save(String plate) {
        System.out.println("    saving " + plate);
    }

    /** BUG: this.save(...) never crosses the proxy, so there is no transaction. */
    public void importFleetSelfCall(List<String> plates) {
        plates.forEach(this::save);
    }

    /** FIX 1: another bean, so each call goes through that bean's proxy. */
    public void importFleetViaWriter(List<String> plates) {
        plates.forEach(writer::save);
    }

    /** FIX 2: one boundary around the whole import. */
    @Transactional
    public void importFleetTx(List<String> plates) {
        plates.forEach(this::save);
    }
}
```

```java [file:SelfInvocationDemo.java]
import java.util.List;

import org.springframework.aop.support.AopUtils;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class SelfInvocationDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(
                TxConfig.class, CarWriter.class, CarService.class)) {

            CarService service = ctx.getBean(CarService.class);
            List<String> plates = List.of("KA01", "KA02");
            System.out.println("CarService is a CGLIB proxy: " + AopUtils.isCglibProxy(service));

            System.out.println("\n1. importFleetSelfCall -> this.save(...)   [self-invocation: no transaction]");
            service.importFleetSelfCall(plates);

            System.out.println("\n2. importFleetViaWriter -> writer.save(...)   [one transaction per call]");
            service.importFleetViaWriter(plates);

            System.out.println("\n3. importFleetTx (@Transactional on the outer method)   [one transaction]");
            service.importFleetTx(plates);
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=SelfInvocationDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

CarService is a CGLIB proxy: true

1. importFleetSelfCall -> this.save(...)   [self-invocation: no transaction]
    saving KA01
    saving KA02

2. importFleetViaWriter -> writer.save(...)   [one transaction per call]
  >> BEGIN CarWriter.save
    saving KA01
  << COMMIT
  >> BEGIN CarWriter.save
    saving KA02
  << COMMIT

3. importFleetTx (@Transactional on the outer method)   [one transaction]
  >> BEGIN CarService.importFleetTx
    saving KA01
    saving KA02
  << COMMIT
```

````

### What it shows
- `CarService` is a proxy (CGLIB, because it has no interface), yet case 1 prints no `BEGIN`: the self-call bypasses it.
- Case 2: calls reach `CarWriter` through its proxy, so each `save` gets its own transaction.
- Case 3: one boundary on the outer method; the inner `this.save` is just a plain call inside it.

</details>

<details>
<summary><strong>Q10. @Value vs @ConfigurationProperties</strong></summary>

### Question
Both read `application.properties`. When do you use which?

### Answer
`@Value` is a single-expression injection (with an optional default after the colon); `@ConfigurationProperties` binds a whole prefix to a typed object with relaxed binding and validation.

Use `@ConfigurationProperties` for anything with more than one or two values: it supports `kebab-case`, lists, nested objects, `@Validated`, constructor binding on records, and IDE metadata (when the annotation processor is present). `@Value` needs the exact property key in each place it is used, has no validation, and produces no IDE metadata.

### Try it

````codetrove-samelanguage

```properties [file:src/main/resources/application.properties]
spring.main.web-application-type=none
spring.main.banner-mode=off
logging.level.root=warn

garage.fleet-size=8
garage.default-engine=diesel
garage.workshops=north,south,east
```

```java [file:garage/GarageProperties.java]
package garage;

import java.util.List;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@ConfigurationProperties(prefix = "garage")
@Validated
public record GarageProperties(
        @Min(1) int fleetSize,
        String defaultEngine,
        List<String> workshops) { }
```

```java [file:garage/FleetReport.java]
package garage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class FleetReport implements CommandLineRunner {

    @Value("${garage.fleet-size:12}")
    private int fleetSize;

    @Value("${garage.max-age:12}")          // key is not in the file -> default 12
    private int maxAge;

    private final GarageProperties props;

    public FleetReport(GarageProperties props) { this.props = props; }

    @Override
    public void run(String... args) {
        System.out.println("@Value fleet-size            : " + fleetSize);
        System.out.println("@Value max-age (default)     : " + maxAge);
        System.out.println("@ConfigurationProperties     : " + props);
        System.out.println("workshops (List<String>)     : " + props.workshops());
    }
}
```

```java [file:garage/GarageApplication.java]
package garage;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class GarageApplication {

    public static void main(String[] args) {
        SpringApplication.run(GarageApplication.class, args);
    }
}
```

```text [file:Output]
# boot project: mvn spring-boot:run
# expected output (traced from Spring's documented behaviour, not captured from a run)

@Value fleet-size            : 8
@Value max-age (default)     : 12
@ConfigurationProperties     : GarageProperties[fleetSize=8, defaultEngine=diesel, workshops=[north, south, east]]
workshops (List<String>)     : [north, south, east]

# now set garage.fleet-size=0 in application.properties: startup fails (abbreviated, exact layout varies by Boot version)
***************************
APPLICATION FAILED TO START
***************************

Binding to target ... GarageProperties failed:

    Value: "0"
    Reason: must be greater than or equal to 1
```

````

### What it shows
- Both read `garage.fleet-size`; `@Value` also supports a default for a key that does not exist.
- `@ConfigurationProperties` turns the kebab-case key into `fleetSize` and the comma-separated value into a real `List<String>`.
- A value that breaks `@Min(1)` stops the application at startup instead of failing later in a calculation.

</details>

<details>
<summary><strong>Q11. Where do @PostConstruct and @PreDestroy fit in the lifecycle?</strong></summary>

### Question
When exactly do they run, and what replaces them in newer Java?

### Answer
Order for a singleton bean:

1. instantiate (constructor),
2. populate properties and dependencies (`@Autowired`, `@Value`),
3. `BeanNameAware` / `BeanFactoryAware` / `ApplicationContextAware` callbacks,
4. `@PostConstruct`, which is itself run by a `BeanPostProcessor` (`CommonAnnotationBeanPostProcessor`) during `postProcessBeforeInitialization`,
5. your own `BeanPostProcessor.postProcessBeforeInitialization`,
6. `InitializingBean.afterPropertiesSet()`, then the custom `initMethod`,
7. `BeanPostProcessor.postProcessAfterInitialization` (where proxies are created),
8. bean is ready; on shutdown `@PreDestroy`, then `DisposableBean.destroy()`, then the custom `destroyMethod`.

Step 4 comes before 5 because `CommonAnnotationBeanPostProcessor` is priority-ordered, so it runs ahead of ordinary custom processors. Many diagrams draw it the other way round.

`javax.annotation` was removed from the JDK in Java 11; on Boot 3 you import `jakarta.annotation.PostConstruct`. Never do real work in a constructor when it depends on injected fields, because they are not set yet.

### Try it

````codetrove-samelanguage

```java [file:Garage.java]
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.BeanNameAware;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ApplicationContextAware;

public class Garage implements BeanNameAware, ApplicationContextAware, InitializingBean, DisposableBean {

    private Engine engine;

    public Garage() {
        System.out.println(" 1 constructor (engine is null: " + (engine == null) + ")");
    }

    @Autowired
    public void setEngine(Engine engine) {
        this.engine = engine;
        System.out.println(" 2 @Autowired setEngine (dependency injected)");
    }

    @Override public void setBeanName(String name) {
        System.out.println(" 3 BeanNameAware.setBeanName(" + name + ")");
    }

    @Override public void setApplicationContext(ApplicationContext ctx) throws BeansException {
        System.out.println(" 4 ApplicationContextAware.setApplicationContext");
    }

    @PostConstruct
    void warmUp() {
        System.out.println(" 5 @PostConstruct warmUp (engine injected: " + (engine != null) + ")");
    }

    @Override public void afterPropertiesSet() {
        System.out.println(" 7 InitializingBean.afterPropertiesSet");
    }

    public void customInit() {
        System.out.println(" 8 @Bean(initMethod) customInit");
    }

    @PreDestroy
    void parkFleet() {
        System.out.println("10 @PreDestroy parkFleet");
    }

    @Override public void destroy() {
        System.out.println("11 DisposableBean.destroy");
    }

    public void customDestroy() {
        System.out.println("12 @Bean(destroyMethod) customDestroy");
    }
}
```

```java [file:LifecycleConfig.java]
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class LifecycleConfig {

    @Bean
    public Engine engine() { return () -> "petrol"; }

    @Bean(initMethod = "customInit", destroyMethod = "customDestroy")
    public Garage garage() { return new Garage(); }

    /** static, so the post-processor itself is created early without instantiating this config class. */
    @Bean
    public static BeanPostProcessor tracer() {
        return new BeanPostProcessor() {
            @Override
            public Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
                if ("garage".equals(beanName)) {
                    System.out.println(" 6 BeanPostProcessor.postProcessBeforeInitialization(" + beanName + ")");
                }
                return bean;
            }

            @Override
            public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
                if ("garage".equals(beanName)) {
                    System.out.println(" 9 BeanPostProcessor.postProcessAfterInitialization(" + beanName + ")");
                }
                return bean;
            }
        };
    }
}
```

```java [file:LifecycleDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class LifecycleDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(LifecycleConfig.class)) {
            System.out.println("-- context ready, closing --");
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=LifecycleDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

 1 constructor (engine is null: true)
 2 @Autowired setEngine (dependency injected)
 3 BeanNameAware.setBeanName(garage)
 4 ApplicationContextAware.setApplicationContext
 5 @PostConstruct warmUp (engine injected: true)
 6 BeanPostProcessor.postProcessBeforeInitialization(garage)
 7 InitializingBean.afterPropertiesSet
 8 @Bean(initMethod) customInit
 9 BeanPostProcessor.postProcessAfterInitialization(garage)
-- context ready, closing --
10 @PreDestroy parkFleet
11 DisposableBean.destroy
12 @Bean(destroyMethod) customDestroy
```

````

### What it shows
- The step numbers are in the print statements, so you can compare the real order with the list above.
- `@PostConstruct` (5) runs **before** the custom `BeanPostProcessor` (6), because the annotation is itself handled by a priority-ordered post-processor.
- Destruction order is `@PreDestroy`, then `DisposableBean.destroy()`, then the custom destroy method.

</details>

<details>
<summary><strong>Q12. @ControllerAdvice vs @RestControllerAdvice</strong></summary>

### Question
How do you return a consistent JSON error for every controller?

### Answer
`@RestControllerAdvice` = `@ControllerAdvice` + `@ResponseBody`, so returned objects are serialised by Jackson instead of being resolved as views.

`@ControllerAdvice` can be narrowed to a package or annotation (`basePackages`, `annotations`). Keep the advice for *known* domain errors; let Boot's fallback handle unexpected exceptions, and never leak stack traces. See [Global Exception Handling](/content/tree/backend/spring-web/global-exception-handling).

### Try it

````codetrove-samelanguage

```java [file:garage/Car.java]
package garage;

public record Car(String plate, int seats) { }
```

```java [file:garage/CarNotFound.java]
package garage;

public class CarNotFound extends RuntimeException {
    public CarNotFound(String plate) { super("No car with plate " + plate); }
}
```

```java [file:garage/CarController.java]
package garage;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CarController {

    private final Map<String, Car> cars = Map.of("KA01", new Car("KA01", 5));

    @GetMapping("/cars/{plate}")
    public Car byPlate(@PathVariable String plate) {
        Car car = cars.get(plate);
        if (car == null) {
            throw new CarNotFound(plate);
        }
        return car;
    }
}
```

```java [file:garage/ApiErrors.java]
package garage;

import java.net.URI;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiErrors {

    @ExceptionHandler(CarNotFound.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail carNotFound(CarNotFound ex, HttpServletRequest request) {
        ProblemDetail detail = ProblemDetail.forStatus(HttpStatus.NOT_FOUND);
        detail.setTitle("Car not found");
        detail.setDetail(ex.getMessage());
        detail.setInstance(URI.create(request.getRequestURI()));
        return detail;
    }
}
```

```java [file:garage/GarageApplication.java]
package garage;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class GarageApplication {

    public static void main(String[] args) {
        SpringApplication.run(GarageApplication.class, args);
    }
}
```

```text [file:Output]
# boot project: mvn spring-boot:run, then in another terminal
# expected output (traced from Spring's documented behaviour, not captured from a run)

$ curl -s localhost:8080/cars/KA01
{"plate":"KA01","seats":5}

$ curl -s -i localhost:8080/cars/KA99          (headers trimmed to the relevant ones)
HTTP/1.1 404
Content-Type: application/problem+json

{"type":"about:blank","title":"Car not found","status":404,"detail":"No car with plate KA99","instance":"/cars/KA99"}
```

````

### What it shows
- The controller only throws `CarNotFound`; it knows nothing about HTTP error shapes.
- The advice turns the exception into an RFC 7807 `ProblemDetail`, served as `application/problem+json`.
- Every controller in the application gets the same error format without repeating handler code.

</details>

<details>
<summary><strong>Q13. @RequestParam vs @PathVariable vs @RequestBody</strong></summary>

### Question
Three ways to get data in. When is each correct?

### Answer
| Annotation | Source | Typical use |
|---|---|---|
| `@PathVariable` | URI template segment | `/cars/{plate}`: identifies a resource |
| `@RequestParam` | query string or form field | `/cars?seats=5`: filters, optional modifiers |
| `@RequestBody` | HTTP body, deserialised by message converters | `POST /cars` with a JSON payload |

`@RequestBody` is for `POST`/`PUT` payloads; `@PathVariable` is for REST-style addressing; `@RequestParam` is the safe default for anything optional or filter-like.

### Try it

````codetrove-samelanguage

```java [file:garage/Car.java]
package garage;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record Car(@NotBlank String plate, @Min(1) int seats) { }
```

```java [file:garage/CarController.java]
package garage;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CarController {

    private final Map<String, Car> cars = new LinkedHashMap<>();

    public CarController() {
        cars.put("KA01", new Car("KA01", 5));
        cars.put("KA02", new Car("KA02", 7));
        cars.put("KA03", new Car("KA03", 7));
    }

    @GetMapping("/cars/{plate}")
    public Car byPlate(@PathVariable String plate) {
        return cars.get(plate);
    }

    @GetMapping("/cars")
    public List<Car> search(@RequestParam(defaultValue = "0") int seats) {
        return new ArrayList<>(cars.values().stream().filter(c -> c.seats() >= seats).toList());
    }

    @PostMapping("/cars")
    @ResponseStatus(HttpStatus.CREATED)
    public Car add(@Valid @RequestBody Car car) {
        cars.put(car.plate(), car);
        return car;
    }
}
```

```java [file:garage/GarageApplication.java]
package garage;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class GarageApplication {

    public static void main(String[] args) {
        SpringApplication.run(GarageApplication.class, args);
    }
}
```

```text [file:Output]
# boot project: mvn spring-boot:run, then in another terminal
# expected output (traced from Spring's documented behaviour, not captured from a run)

$ curl -s localhost:8080/cars/KA01                      # @PathVariable
{"plate":"KA01","seats":5}

$ curl -s "localhost:8080/cars?seats=7"                 # @RequestParam
[{"plate":"KA02","seats":7},{"plate":"KA03","seats":7}]

$ curl -s localhost:8080/cars                           # @RequestParam default (0)
[{"plate":"KA01","seats":5},{"plate":"KA02","seats":7},{"plate":"KA03","seats":7}]

$ curl -s -X POST localhost:8080/cars -H "Content-Type: application/json" \
       -d '{"plate":"KA09","seats":4}' -w "  -> HTTP %{http_code}\n"      # @RequestBody
{"plate":"KA09","seats":4}  -> HTTP 201

$ curl -s -o /dev/null -X POST localhost:8080/cars -H "Content-Type: application/json" \
       -d '{"plate":"","seats":0}' -w "HTTP %{http_code}\n"                # @Valid fails
HTTP 400
```

````

### What it shows
- The path segment identifies one car, the query parameter filters the collection, and the body creates a new one.
- `defaultValue = "0"` makes `seats` optional, so `/cars` returns everything.
- `@Valid` on the body rejects an invalid payload with `400` before the method body runs.

</details>

<details>
<summary><strong>Q14. How do you write a custom qualifier annotation, and why bother?</strong></summary>

### Question
String qualifiers break at runtime. Can the compiler catch it?

### Answer
Yes: annotate a custom annotation with `@Qualifier`. Benefits: typos fail to compile, IDEs can find every usage, the qualifier carries domain meaning, and it can carry attributes (`@Provider(region = "eu")`) that Spring matches by attribute value.

### Try it

````codetrove-samelanguage

```java [file:Petrol.java]
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import org.springframework.beans.factory.annotation.Qualifier;

@Target({ ElementType.FIELD, ElementType.PARAMETER, ElementType.TYPE, ElementType.METHOD })
@Retention(RetentionPolicy.RUNTIME)
@Qualifier
public @interface Petrol {
}
```

```java [file:Diesel.java]
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import org.springframework.beans.factory.annotation.Qualifier;

@Target({ ElementType.FIELD, ElementType.PARAMETER, ElementType.TYPE, ElementType.METHOD })
@Retention(RetentionPolicy.RUNTIME)
@Qualifier
public @interface Diesel {
}
```

```java [file:PetrolEngine.java]
import org.springframework.stereotype.Component;

@Component
@Petrol
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:DieselEngine.java]
import org.springframework.stereotype.Component;

@Component
@Diesel
public class DieselEngine implements Engine {
    public String start() { return "diesel"; }
}
```

```java [file:PetrolCarService.java]
import org.springframework.stereotype.Service;

@Service
public class PetrolCarService {

    private final Engine engine;

    public PetrolCarService(@Petrol Engine engine) { this.engine = engine; }   // compile-time checked

    public String engineName() { return engine.start(); }
}
```

```java [file:DieselCarService.java]
import org.springframework.stereotype.Service;

@Service
public class DieselCarService {

    private final Engine engine;

    public DieselCarService(@Diesel Engine engine) { this.engine = engine; }

    public String engineName() { return engine.start(); }
}
```

```java [file:QualifierDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class QualifierDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(
                PetrolEngine.class, DieselEngine.class,
                PetrolCarService.class, DieselCarService.class)) {

            System.out.println("PetrolCarService  (@Petrol) -> " + ctx.getBean(PetrolCarService.class).engineName());
            System.out.println("DieselCarService  (@Diesel) -> " + ctx.getBean(DieselCarService.class).engineName());
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=QualifierDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

PetrolCarService  (@Petrol) -> petrol
DieselCarService  (@Diesel) -> diesel

# a typo such as @Petrl does not compile:
#   error: cannot find symbol   symbol: class Petrl
# whereas @Qualifier("petrolEngnie") compiles and only fails when the container starts
```

````

### What it shows
- Each service gets the engine carrying its qualifier, with no string in sight.
- A misspelled annotation is a compile error; a misspelled string qualifier is a startup error.

</details>

<details>
<summary><strong>Q15. @Order vs @Priority vs @Primary</strong></summary>

### Question
Three ordering-ish annotations. Are they interchangeable?

### Answer
No:

- `@Primary`: chooses **one bean** for a single injection point when several candidates match. Highest precedence among these three.
- `@Priority`: a JSR-250 annotation Spring also honours; lower value = higher priority. Consulted after `@Primary`, so it can break a tie between non-primary candidates. It must sit on the **class**.
- `@Order`: ordering within a **collection** (`List<Engine>`), advisor ordering, interceptor ordering. It is **not** a tie-breaker for a single `@Autowired` by type.

Use `@Order` when the order of processing matters (filters, aspects), `@Priority` for a ranking that also decides a single injection, `@Primary` for a default implementation.

### Try it

````codetrove-samelanguage

```java [file:Scenarios.java]
import java.util.List;

import jakarta.annotation.Priority;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Primary;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/** Three pairs of engines, identical except for the ordering annotation. Bean names are explicit. */
public class Scenarios {

    @Component("petrolEngine") @Primary
    public static class PrimaryPetrol implements Engine { public String start() { return "petrol"; } }

    @Component("dieselEngine")
    public static class PrimaryDiesel implements Engine { public String start() { return "diesel"; } }


    @Component("petrolEngine") @Priority(2)
    public static class PriorityPetrol implements Engine { public String start() { return "petrol"; } }

    @Component("dieselEngine") @Priority(1)
    public static class PriorityDiesel implements Engine { public String start() { return "diesel"; } }


    @Component("petrolEngine") @Order(2)
    public static class OrderPetrol implements Engine { public String start() { return "petrol"; } }

    @Component("dieselEngine") @Order(1)
    public static class OrderDiesel implements Engine { public String start() { return "diesel"; } }


    /** One injection point: which single engine wins? */
    @Component("single")
    public static class SingleConsumer {
        @Autowired private Engine engine;
        public String pick() { return engine.start(); }
    }

    /** One collection injection point: in which order do the engines arrive? */
    @Component("many")
    public static class ListConsumer {
        @Autowired private List<Engine> all;
        public List<String> order() { return all.stream().map(Engine::start).toList(); }
    }
}
```

```java [file:OrderingDemo.java]
import java.util.Arrays;

import org.springframework.beans.BeansException;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.NestedExceptionUtils;

public class OrderingDemo {

    public static void main(String[] args) {
        single("@Primary", Scenarios.PrimaryPetrol.class, Scenarios.PrimaryDiesel.class);
        single("@Priority", Scenarios.PriorityPetrol.class, Scenarios.PriorityDiesel.class);
        single("@Order", Scenarios.OrderPetrol.class, Scenarios.OrderDiesel.class);

        many("@Primary", Scenarios.PrimaryPetrol.class, Scenarios.PrimaryDiesel.class);
        many("@Priority", Scenarios.PriorityPetrol.class, Scenarios.PriorityDiesel.class);
        many("@Order", Scenarios.OrderPetrol.class, Scenarios.OrderDiesel.class);
    }

    static void single(String label, Class<?>... engines) {
        String result;
        try (var ctx = new AnnotationConfigApplicationContext(with(Scenarios.SingleConsumer.class, engines))) {
            result = ctx.getBean(Scenarios.SingleConsumer.class).pick();
        } catch (BeansException e) {
            result = NestedExceptionUtils.getRootCause(e).getClass().getSimpleName();
        }
        System.out.printf("%-10s single : %s%n", label, result);
    }

    static void many(String label, Class<?>... engines) {
        try (var ctx = new AnnotationConfigApplicationContext(with(Scenarios.ListConsumer.class, engines))) {
            System.out.printf("%-10s list   : %s%n", label, ctx.getBean(Scenarios.ListConsumer.class).order());
        }
    }

    static Class<?>[] with(Class<?> consumer, Class<?>[] engines) {
        Class<?>[] all = Arrays.copyOf(engines, engines.length + 1);
        all[engines.length] = consumer;
        return all;
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=OrderingDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

@Primary   single : petrol
@Priority  single : diesel
@Order     single : NoUniqueBeanDefinitionException
@Primary   list   : [petrol, diesel]
@Priority  list   : [diesel, petrol]
@Order     list   : [diesel, petrol]
```

````

### What it shows
- Single injection: `@Primary` and `@Priority` both pick a winner (primary first); `@Order` does not, so startup fails.
- List injection: `@Order` and `@Priority` both sort the list; `@Primary` has no effect on the order (registration order is kept).
- The field is called `engine`, so no bean name matches and the name fallback cannot rescue the `@Order` case.

</details>

<details>
<summary><strong>Q16. How would you debug "the wrong bean got injected" in production?</strong></summary>

### Question
No exception, just unexpected behaviour. What do you check, in what order?

### Answer
1. **`/actuator/beans`**: every bean name, type, qualifiers and dependencies; confirms whether a duplicate or a Boot auto-configured default exists.
2. **Startup condition report**: run with `--debug` to print the auto-configuration report (`positiveMatches`/`negativeMatches`), showing which `@ConditionalOnMissingBean` decisions were taken.
3. **Look for `@Primary`** on the interface's implementations and any `@Qualifier` at the injection point; then check the field/parameter name, because the name fallback can silently choose a bean.
4. **Check proxies**: if the correct bean is injected but the behaviour is missing, the annotation may be bypassed by self-invocation (`@Transactional`, `@Async`, `@Cacheable`).
5. **Add an assertion to the test suite**: a test asserting the injected type is cheap insurance against a future `@Primary` change.

Being able to name a debugging path (not just the annotation semantics) is what separates a senior answer here. In a running Boot app, expose the endpoints with `management.endpoints.web.exposure.include=beans,conditions` and call `GET /actuator/beans`. The program below does the same inspection in plain Java.

### Try it

````codetrove-samelanguage

```java [file:PetrolEngine.java]
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
@Primary                                   // the silent reason CarService gets petrol
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java [file:DieselEngine.java]
import org.springframework.stereotype.Component;

@Component
public class DieselEngine implements Engine {
    public String start() { return "diesel"; }
}
```

```java [file:CarService.java]
import org.springframework.stereotype.Service;

@Service
public class CarService {

    private final Engine engine;

    public CarService(Engine engine) { this.engine = engine; }   // no qualifier: nothing in this file says "petrol"

    public String engineClass() { return engine.getClass().getSimpleName(); }
}
```

```java [file:BeanInspectorDemo.java]
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class BeanInspectorDemo {

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(
                PetrolEngine.class, DieselEngine.class, CarService.class)) {

            System.out.printf("%-14s %-14s %s%n", "bean name", "type", "primary");
            for (String name : ctx.getBeanNamesForType(Engine.class)) {
                BeanDefinition definition = ctx.getBeanFactory().getBeanDefinition(name);
                System.out.printf("%-14s %-14s %s%n", name, ctx.getType(name).getSimpleName(), definition.isPrimary());
            }
            System.out.println("\nCarService actually got: " + ctx.getBean(CarService.class).engineClass());
        }
    }
}
```

```text [file:Output]
# core project: mvn -q compile exec:java -Dexec.mainClass=BeanInspectorDemo
# expected output (traced from Spring's documented behaviour, not captured from a run)

bean name      type           primary
petrolEngine   PetrolEngine   true
dieselEngine   DieselEngine   false

CarService actually got: PetrolEngine
```

````

### What it shows
- Two `Engine` beans exist and one is primary, which explains the injection without any exception being thrown.
- Reading the bean definitions (what `/actuator/beans` shows) answers "who is primary?" faster than reading source files.

</details>

## Related

- [Annotations Catalogue](/content/tree/backend/spring/annotations/annotation-catalogue): every Spring annotation grouped by purpose, plus the ones that are not Spring's.
- [@Primary vs @Qualifier](/content/tree/backend/spring/annotations/primary-qualifier): the full worked car-garage example.
- [Spring IoC and Dependency Injection](/content/tree/backend/spring/ioc-di), [Bean Lifecycle](/content/tree/backend/spring/bean-lifecycle), [Spring AOP](/content/tree/backend/spring/aop).
