# @Primary vs @Qualifier — Resolving an Ambiguous Bean

Two beans, one type, one injection point. Spring cannot guess, so it fails fast at startup. The fix is always one of three moves:

> **Consider marking one of the beans as `@Primary`, updating the consumer to accept multiple beans, or using `@Qualifier` to identify the bean that should be consumed**

That sentence is Spring Boot's failure analysis for `NoUniqueBeanDefinitionException`, and it is the exact message we hit in the [Exceptions](https://github.com/Yash-777/SpringBootApp/wiki/Exceptions) notes with `SortAlgorithem` / `BubbleSort` / `QuickSort`. This page walks the same problem through a **car garage**, because a sorting algorithm hides the interesting part: a car has several genuinely different engines, and "which engine" is a business decision, not an accident.

Both annotations belong to the **Spring Framework**:

| Annotation | Group | Package | Scope |
|---|---|---|---|
| `@Primary` | Spring Framework (core container) | `org.springframework.context.annotation` | Declared **on the bean** — "pick me by default" |
| `@Qualifier` | Spring Framework (core container) | `org.springframework.beans.factory.annotation` | Declared **on the injection point** — "pick this one here" |

**How to read this page:** section 1 gives the whole picture in 4 checks, sections 2–7 reproduce the failure and then walk each fix from most to least recommended, section 8 gives the exact precedence, and the Q&A at the end is for revision.

## 1. The 4 checks at a glance

Three payment gateways, one injection point — which one does Spring inject?

```java
@Service
public class RazorpayGateway implements PaymentGateway {}

@Service
public class StripeGateway implements PaymentGateway {}

@Service
public class PaytmGateway implements PaymentGateway {}
```

```java
@Autowired
private PaymentGateway gateway;   // which one?
```

Spring answers with **4 checks, in order**:

| # | Check | Example |
|---|-------|---------|
| 1 | **Type** | `PaymentGateway` — finds all 3 candidates |
| 2 | **`@Qualifier`** | `@Qualifier("stripeGateway")` — keeps only the matching bean |
| 3 | **`@Primary`** | the bean marked as the default |
| 4 | **Field name = bean name** | `private PaymentGateway paytmGateway;` — last-resort fallback |

```java
@Autowired
private PaymentGateway paytmGateway;   // field name matches bean "paytmGateway"
```

> This is the short version. The full precedence also has `@Priority` between checks 3 and 4 — see section 8.

**Nothing matched?** The application fails to start. Section 2 shows exactly what that looks like.

## 2. Reproduce the failure

### 2.1 Constructor injection — the car garage

One interface, three implementations, one greedy consumer.

```java
public interface Engine {
    String start();
}
```

````codetrove-samelanguage

```java [file:PetrolEngine.java]
@Component
public class PetrolEngine implements Engine {

    private static final Log log = LogFactory.getLog(PetrolEngine.class);

    public String start() {
        log.info("Petrol engine ignited");
        return "petrol";
    }
}

```

```java [file:DieselEngine.java]
@Component
public class DieselEngine implements Engine {

    private static final Log log = LogFactory.getLog(DieselEngine.class);

    public String start() {
        log.info("Diesel engine ignited");
        return "diesel";
    }
}
```

```java [file:ElectricMotor.java]
@Component
public class ElectricMotor implements Engine {

    private static final Log log = LogFactory.getLog(ElectricMotor.class);

    public String start() {
        log.info("Electric motor spinning");
        return "electric";
    }
}
```

````

```java
@Service
public class CarService {

    private final Engine engine;

    // three candidates for one parameter -> startup fails
    public CarService(Engine engine) {
        this.engine = engine;
    }
}
```

Spring Boot refuses to start:

```text
***************************
APPLICATION FAILED TO START
***************************

Description:

Parameter 0 of constructor in com.garage.service.CarService required a single bean,
but 3 were found:
	- dieselEngine: defined in file [.../DieselEngine.class]
	- electricMotor: defined in file [.../ElectricMotor.class]
	- petrolEngine: defined in file [.../PetrolEngine.class]

Action:

Consider marking one of the beans as @Primary, updating the consumer to accept
multiple beans, or using @Qualifier to identify the bean that should be consumed
```

The underlying exception, worth recognising in logs:

```text
org.springframework.beans.factory.NoUniqueBeanDefinitionException:
No qualifying bean of type 'com.garage.Engine' available:
expected single matching bean but found 3: dieselEngine,electricMotor,petrolEngine
```

Two failure modes, two exceptions — keep them apart in an interview:

- **0 candidates** → `NoSuchBeanDefinitionException` ("no qualifying bean of type ... available: expected at least 1 bean").
- **more than 1 candidate** → `NoUniqueBeanDefinitionException` ("expected single matching bean but found N").

### 2.2 Field injection — the payment gateways

The same failure with the section 1 beans. The field is called `gateway`, which matches none of the bean names, and there is no `@Qualifier` or `@Primary`, so all 4 checks fail:

```java
@Service
public class PaymentService {

    @Autowired
    private PaymentGateway gateway;   // 3 candidates, no qualifier, no primary, name matches none
}
```

```text
$ ./mvnw spring-boot:run

***************************
APPLICATION FAILED TO START
***************************

Description:

Field gateway in PaymentService required a single bean, but 3 were found:
	- paytmGateway
	- razorpayGateway
	- stripeGateway
```

Only the first line changes between injection styles: `Field gateway in ...` for field injection, `Parameter 0 of constructor in ...` for constructor injection. The exception is the same `NoUniqueBeanDefinitionException`.

## 3. Fix 1 — `@Primary` on the default bean

`@Primary` says: when this type has several candidates and nobody asked for a specific one, use me.

```java
@Component
@Primary
public class PetrolEngine implements Engine {
    public String start() { return "petrol"; }
}
```

```java
@Service
public class CarService {
    private final Engine engine;
    public CarService(Engine engine) { this.engine = engine; }   // petrolEngine, no error
}
```

`@Primary` works identically on component classes and on `@Bean` factory methods:

```java
@Configuration
public class GarageConfig {

    @Bean
    @Primary
    public Engine petrolEngine() { return new PetrolEngine(); }

    @Bean
    public Engine dieselEngine() { return new DieselEngine(); }

    @Bean
    public Engine electricMotor() { return new ElectricMotor(); }
}
```

Characteristics:

- **One line, applies context-wide.** Every consumer that asks for `Engine` without a qualifier gets petrol.
- **Silent.** Nobody reading `CarService` can see which engine it gets — the knowledge lives on the bean.
- **Two local `@Primary` beans is still a failure**: `NoUniqueBeanDefinitionException: ... more than one 'primary' bean found among candidates: [...]`.
- A `@Primary` bean in the current context wins over a `@Primary` bean inherited from a parent context.

Use it when the interface has an obvious production default: a primary `DataSource`, the default `Clock`, the default payment provider.

## 4. Fix 2 — `@Qualifier` at the injection point

`@Qualifier` says: at *this* injection point, use the bean carrying this qualifier.

```java
@Service
public class CarService {

    private final Engine engine;

    public CarService(@Qualifier("dieselEngine") Engine engine) {
        this.engine = engine;
    }
}
```

The value `dieselEngine` matches the **bean name** (default = decapitalised class name, or the name you give in `@Component("dieselEngine")` / the `@Bean` method name). It is the fallback qualifier Spring documents: *the bean name is considered a default qualifier value.*

On a field (discouraged, but common in existing code):

```java
@Service
public class CarService {

    @Autowired
    @Qualifier("dieselEngine")
    private Engine engine;
}
```

The same fix for the section 2.2 payment failure:

```java
@Service
public class PaymentService {

    @Autowired
    @Qualifier("stripeGateway")
    private PaymentGateway gateway;   // stripeGateway, no error
}
```

Characteristics:

- **Explicit at the point of decision.** A reader of `CarService` sees exactly which engine is used.
- **Local.** Other consumers can keep the primary engine.
- **Fails loudly if wrong**: a typo produces `NoSuchBeanDefinitionException: No qualifying bean of type 'com.garage.Engine' available: expected at least 1 bean which qualifies as autowire candidate`, not silently the wrong engine.
- Works on constructor parameters, fields, setters and `@Bean` method parameters.

## 5. Fix 3 — `@Qualifier` on the bean declaration

You can attach a business name to the bean once, then ask for that name anywhere:

```java
@Component
@Qualifier("diesel")
public class DieselEngine implements Engine { ... }

@Component
@Qualifier("petrol")
public class PetrolEngine implements Engine { ... }
```

```java
public CarService(@Qualifier("diesel") Engine engine) { ... }
```

Spring resolves this by looking for the `@Qualifier` annotation on the target class (or factory method), not only on the bean definition, so the class-level qualifier is honoured.

**Two traps this surfaces — both are real interview material:**

1. **Trap 1**: Qualifier values are case-sensitive

   ```java
   @Component
   @Qualifier("Diesel")
   public class DieselEngine implements Engine { }
   
   @Service
   public class Car {
       public Car(@Qualifier("diesel") Engine engine) { } // does not match
   }
   ```
   
   `"Diesel"` and `"diesel"` are different strings, so this injection fails.
   
   Spring also falls back to the **bean name** when matching a qualifier. The default bean name of `DieselEngine` is `dieselEngine`, so `@Qualifier("dieselEngine")` works. This is why the bug can look inconsistent: it depends on which form you copied.
   
   **Fix:** copy the exact string, or use one constant for both places.

2. **Trap 2**: A qualifier is a label, not the bean name

   ```java
   @Component
   @Qualifier("diesel")
   public class DieselEngine implements Engine { }
   ```
   
   - The bean name is still `dieselEngine`. The qualifier does **not** rename it to `diesel`.
   - A qualifier is extra metadata used only for matching at injection points.
   - Several beans can share one qualifier, but bean names must be unique.
   
   If you want a stable **bean name**, rename the bean itself:
   
   ```java
   @Component("diesel")
   public class DieselEngine implements Engine { }
   ```
   
   Now `@Qualifier("diesel")` also matches through the bean-name fallback.
   
   > Use domain words for qualifiers
   
   Prefer names that describe the role (`"diesel"`, `"electric"`, `"stripe"`) over class names. Then a class can be renamed without breaking injection points.
   
   ```java
   @Component
   @Qualifier("diesel")
   public class DieselEngine implements Engine { }
   
   @Component
   @Qualifier("petrol")
   public class PetrolEngine implements Engine { }
   
   @Service
   public class Car {
       private final Engine engine;
   
       public Car(@Qualifier("diesel") Engine engine) {
           this.engine = engine;
       }
   }
   ```

Quick check:

| Question | Answer |
| --- | --- |
| Are qualifier values case-sensitive? | Yes. |
| Does `@Qualifier` change the bean name? | No. Use `@Component("name")` for that. |
| Does the bean name work as a qualifier? | Yes, as a fallback. |
| Can two beans share a qualifier? | Yes. Bean names must be unique. |

### Custom qualifier annotations (the production-grade version)

Stringly-typed values fail at runtime. A composed annotation fails at compile time:

```java
@Target({ ElementType.FIELD, ElementType.PARAMETER, ElementType.TYPE, ElementType.METHOD })
@Retention(RetentionPolicy.RUNTIME)
@Qualifier
public @interface Electric {
}
```

```java
@Component
@Electric
public class ElectricMotor implements Engine { ... }

@Service
public class EcoCarService {
    public EcoCarService(@Electric Engine engine) { ... }
}
```

Now a typo is a compilation error, and the annotation is discoverable in IDE searches.

## 6. Fix 4 — accept every candidate and choose at runtime

Sometimes the consumer genuinely needs several implementations. Inject the collection:

```java
@Service
public class FleetService {

    private final Map<String, Engine> engines;   // key = bean name

    public FleetService(Map<String, Engine> engines) {
        this.engines = engines;
    }

    public String start(String engineName) {
        return engines.get(engineName).start();
    }
}
```

`List<Engine>` works too, and `@Order` / `@Priority` decide the order:

```java
@Component
@Order(2)
public class DieselEngine implements Engine { ... }

@Component
@Order(1)
public class PetrolEngine implements Engine { ... }
```

This is the **strategy pattern**: the map key can come from configuration (`garage.default-engine=dieselEngine`), from a request field, or from a feature flag. Nothing is hard-coded, and adding a fourth engine requires no change to the consumer.

One caution: an injected `Map<String, Engine>` with no `@Qualifier` includes *all* `Engine` beans — including test doubles and third-party ones. Give the beans a marker qualifier if the collection must stay closed.

## 7. Fix 5 — match by field or parameter name (fallback, avoid as a design)

When type matching leaves several candidates and there is no `@Qualifier` and no `@Primary`, Spring makes one last attempt: it compares the **field name** (or constructor/setter parameter name) with the bean names.

```java
@Autowired
private PaymentGateway paytmGateway;   // field name == bean name "paytmGateway" -> injected
```

Bean names default to the class name with a lowercase first letter: `PaytmGateway` becomes `paytmGateway`.

Why this is the weakest fix:

- **Renaming breaks it silently.** Renaming the field to `gateway` brings back the startup failure from section 2.2.
- **Constructor and setter parameters need the `-parameters` compiler flag** to expose parameter names. Spring Boot's Maven/Gradle setup usually enables it, but plain builds may not.
- **Nobody reads a variable name as a routing decision.** `@Qualifier` makes the same choice visible.

Use it to understand why code "works on my machine", never as the design.

## 8. The order Spring applies

Spring first collects and filters candidates, then picks one:

| Step | Action | Annotation |
|---|---|---|
| 1 | Collect candidates by **type** | — |
| 2 | Drop candidates that do not match the **qualifier** | `@Qualifier`, custom qualifiers |
| 3 | If one candidate remains, use it | — |
| 4 | Otherwise pick the **primary** candidate | `@Primary` |
| 5 | Otherwise pick the highest **priority** | `@Priority` (not `@Order`) |
| 6 | Otherwise match the field/parameter **name** to a bean name | — |
| 7 | Still ambiguous → `NoUniqueBeanDefinitionException` | — |

Points worth knowing:

- **`@Qualifier` beats `@Primary`.** Qualifier filtering happens before the primary check, so an injection point can override the default.
- **A parameter name can resolve ambiguity.** With beans `petrolEngine` and `dieselEngine`, a parameter named `dieselEngine` selects diesel when several candidates exist. This needs the `-parameters` compiler flag and is fragile, so never design around it. It only explains "why does it work on my machine".

## 9. `@Primary` and `@Qualifier` together

They compose, with the qualifier winning:

```java
@Component
@Primary
public class PetrolEngine implements Engine { ... }   // default

@Service
public class RacingCarService {
    public RacingCarService(@Qualifier("dieselEngine") Engine engine) { ... }  // overrides default
}
```

A practical rule for a real codebase:

- `@Primary` for the **one obvious default** of an infrastructure type.
- `@Qualifier` (preferably a custom annotation) for **every consumer where the choice is semantically important** — payment provider, storage backend, notification channel.
- Never rely on field/parameter-name matching as the design.

## 10. The same pattern in other domains

The shape is always the same: one interface, several implementations, and one injection point that must choose.

### Sorting strategies

```java
public interface SortAlgorithm {
    int[] sort(int[] numbers);
}

@Component
@Qualifier("bubble")
public class BubbleSort implements SortAlgorithm { }

@Component
@Qualifier("quick")
public class QuickSort implements SortAlgorithm { }

@Service
public class BinarySearchImpl {
    private final SortAlgorithm sorter;

    public BinarySearchImpl(@Qualifier("quick") SortAlgorithm sorter) {
        this.sorter = sorter;
    }
}
```

### Payment gateways

```java
public interface PaymentGateway {
    PaymentResult pay(PaymentRequest request);
}

@Service
@Primary
public class StripeGateway implements PaymentGateway { }   // default provider

@Service
public class BilldeskGateway implements PaymentGateway { }

@Service
public class RazorGateway implements PaymentGateway { }

@Service
public class BoxpayGateway implements PaymentGateway { }

@Service
public class CheckoutService {
    private final PaymentGateway gateway;

    // These gateways have no @Qualifier of their own, so the bean name matches.
    public CheckoutService(@Qualifier("billdeskGateway") PaymentGateway gateway) {
        this.gateway = gateway;
    }
}
```

`@Primary` makes Stripe the default. `CheckoutService` overrides it for this one injection point.

> For payments, a domain-word qualifier or a custom annotation (such as `@Billdesk`) is safer than a bean name. Renaming the class would otherwise break the injection silently at startup.

### One decision, three designs

Both examples solve the same problem, and only the vocabulary changes. When several beans match, Spring Boot's startup error suggests three fixes:

- Mark one bean as `@Primary`.
- Use `@Qualifier` to name the bean you want.
- Accept all candidates (`List` or `Map`) and choose at runtime.

These are three legitimate designs, not three workarounds. Choose by who should decide: the bean (`@Primary`), the consumer (`@Qualifier`), or runtime logic (collection injection).

## 11. Verify the wiring

```java
@SpringBootTest
class EngineWiringTest {

    @Autowired CarService carService;
    @Autowired FleetService fleetService;

    @Test
    void defaultConsumerUsesPrimaryEngine() {
        assertThat(carService.ignite()).contains("petrol");
    }

    @Test
    void collectionContainsEveryEngine() {
        assertThat(fleetService.start("dieselEngine")).contains("diesel");
    }
}
```

At runtime, `/actuator/beans` lists every bean with its name, type and qualifiers — the fastest way to answer "what did the container actually create?" See [Spring Boot Actuator](/content/tree/backend/spring-boot/actuator).


<details>
<summary><strong>Q1. Several beans implement one interface. Which one does @Autowired inject?</strong></summary>

### Question
`RazorpayGateway`, `StripeGateway` and `PaytmGateway` all implement `PaymentGateway`, and a field `@Autowired private PaymentGateway gateway;` asks for one. Which bean is injected?

### Answer
Spring decides with **4 checks, in order**:

| # | Check | Example |
|---|-------|---------|
| 1 | **Type** | `PaymentGateway` — all 3 are candidates |
| 2 | **`@Qualifier`** | `@Qualifier("stripeGateway")` keeps only Stripe |
| 3 | **`@Primary`** | the bean marked as the default |
| 4 | **Field name = bean name** | a field named `paytmGateway` selects `PaytmGateway` |

The first check that leaves exactly one candidate wins. With none of 2–4 present, the startup fails.

</details>

<details>
<summary><strong>Q2. What happens if nothing matches?</strong></summary>

### Question
There are 3 `PaymentGateway` beans, the field is named `gateway`, and there is no `@Qualifier` or `@Primary`. What happens?

### Answer
The application **fails to start** with `NoUniqueBeanDefinitionException`:

```text
$ ./mvnw spring-boot:run

***************************
APPLICATION FAILED TO START
***************************

Field gateway in PaymentService required a single bean, but 3 were found:
	- paytmGateway
	- razorpayGateway
	- stripeGateway
```

This is a **startup** failure, not a runtime surprise — that is the feature. The alternative would be a random gateway handling real payments. Fix it with `@Qualifier`, `@Primary`, or by injecting all candidates.

Zero candidates is a different exception: `NoSuchBeanDefinitionException`.

</details>

<details>
<summary><strong>Q3. Two beans implement one interface. What happens, and what are your options?</strong></summary>

### Question
`PetrolEngine` and `DieselEngine` both implement `Engine`, and `CarService(Engine engine)` fails at startup. Why, and what are the fixes?

### Answer
IoC resolves **by type**; two candidates for a single parameter is ambiguous, so the container fails fast with:

```text
NoUniqueBeanDefinitionException: No qualifying bean of type 'com.garage.Engine'
available: expected single matching bean but found 2: dieselEngine,petrolEngine
```

Spring Boot's failure analyzer then prints: *"Consider marking one of the beans as @Primary, updating the consumer to accept multiple beans, or using @Qualifier to identify the bean that should be consumed."* Those are exactly the three designs:

1. `@Primary` on the default engine.
2. `@Qualifier("dieselEngine")` on the injection point.
3. `Map<String, Engine>` / `List<Engine>` and select at runtime.

Zero candidates is a different exception: `NoSuchBeanDefinitionException`.

</details>

<details>
<summary><strong>Q4. Can the field name choose the bean?</strong></summary>

### Question
Why does `@Autowired private PaymentGateway paytmGateway;` work when `@Autowired private PaymentGateway gateway;` fails?

### Answer
When type matching leaves several candidates and there is no `@Qualifier` or `@Primary`, Spring falls back to comparing the **field name** (or constructor/setter parameter name) with the bean names. `paytmGateway` equals the default bean name of `PaytmGateway`, so it is injected. `gateway` equals none of them, so the startup fails.

```java
@Autowired
private PaymentGateway paytmGateway;   // field name == bean name
```

It works, but it is the **weakest** mechanism: renaming the field silently breaks the wiring, and constructor or setter parameter names need the `-parameters` compiler flag. Prefer `@Qualifier`.

</details>

<details>
<summary><strong>Q5. @Primary vs @Qualifier — which wins, and does the order matter?</strong></summary>

### Question
If `PetrolEngine` is `@Primary` and a consumer asks for `@Qualifier("dieselEngine")`, which engine is injected?

### Answer
The qualifier wins, because of **when** each is consulted:

1. candidates are collected by type,
2. candidates that do not match the requested qualifier are removed,
3. `@Primary` picks a default only if more than one candidate survives,
4. `@Priority`/`@Order`,
5. dependency-name (field/parameter name) to bean-name match,
6. `NoUniqueBeanDefinitionException`.

```java
@Service
public class RacingCarService {
    // petrol is @Primary, but this injection point asks for diesel explicitly
    public RacingCarService(@Qualifier("dieselEngine") Engine engine) { ... }
}
```

`@Primary` is a bean-side default; `@Qualifier` is a consumer-side decision, so it must be able to override the default.

</details>

<details>
<summary><strong>Q6. Can you have two @Primary beans?</strong></summary>

### Question
What if two implementations of `Engine` are both `@Primary`?

### Answer
Locally, no — resolution throws:

```text
NoUniqueBeanDefinitionException: No qualifying bean of type 'com.garage.Engine' available:
more than one 'primary' bean found among candidates: [petrolEngine, dieselEngine]
```

Across parent/child contexts it is tolerated: a `@Primary` bean in the child context takes precedence over a `@Primary` bean inherited from the parent.

This is the main argument for `@Primary` being a *single* default per type, and for using qualifiers once a second "special" implementation exists.

</details>

<details>
<summary><strong>Q7. Does @Qualifier match the bean name? Is it case-sensitive?</strong></summary>

### Question
`@Qualifier("diesel")` versus `@Qualifier("dieselEngine")` versus `@Qualifier("DieselEngine")` — which ones work?

### Answer
Spring's documented fallback is: **the bean name is considered a default qualifier value.** So:

- `@Qualifier("dieselEngine")` — matches the bean **name** (decapitalised class name, or the value in `@Component("dieselEngine")` / the `@Bean` method name). Works.
- `@Qualifier("diesel")` — works only if the bean declares `@Qualifier("diesel")` on the class or factory method, or is named `diesel`.
- `@Qualifier("DieselEngine")` — does not match: the comparison is **case-sensitive**.

```java
@Component
@Qualifier("diesel")
public class DieselEngine implements Engine { }
```

```java
public CarService(@Qualifier("diesel") Engine engine) { ... }   // matches the annotation
public CarService(@Qualifier("dieselEngine") Engine engine) { ... } // matches the bean name
```

Case mismatch is the classic bug in copied examples — including the sorting example in the project wiki, where `@Qualifier("Quick")` sits on the class and `@Qualifier("quick")` is injected.

</details>


## 12. Interview points

- State the precedence precisely: **type → qualifier → primary → priority/order → dependency name → exception**. "Qualifier wins over primary" is the sentence interviewers listen for.
- Know both exception names and which one means "none" vs "too many".
- Explain why `@Primary` is a *bean-side default* and `@Qualifier` is a *consumer-side decision*, and which one is easier to review in code.
- Mention the bean-name fallback of `@Qualifier` and its case sensitivity.
- Explain that field/parameter-name matching is a fallback that works but should never be the design.
- Describe the collection/strategy alternative (`Map<String, Engine>`) and when it is better than either annotation.
- Finish with the operational detail: `NoUniqueBeanDefinitionException` is a **startup** failure — failing fast is the feature, because the alternative is a random engine at runtime.


**Related:** 
 * [Annotations Catalogue](/content/tree/backend/spring/annotations/annotation-catalogue)
 * [Annotation Interview Questions](/content/tree/backend/spring/annotations/annotation-interview-questions)
 * [Spring IoC and Dependency Injection](/content/tree/backend/spring/ioc-di)
 * [Application Context](/content/tree/backend/spring/application-context)
 * [Bean Lifecycle](/content/tree/backend/spring/bean-lifecycle)