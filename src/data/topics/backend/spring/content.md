# Singleton: per ClassLoader (Java) vs per container (Spring)

Two meanings of "singleton". The Gang of Four (GoF) singleton is enforced by the **class**. A Spring singleton is enforced by the **container**.

| | GoF singleton | Spring singleton |
|---|---|---|
| Scope of "one" | One instance per **ClassLoader** | One instance per **ApplicationContext** per **bean definition** |
| Enforced by | `private` constructor + static field | Container registry (`singletonObjects`: bean name -> instance) |
| Broken by | Reflection (`setAccessible`), a second ClassLoader | A second `ApplicationContext`; `new` bypasses the container |

Every program below is a standalone `main` method. Run it locally and compare with the output shown.

---

## 1. Singleton in plain Java

<details>
<summary><strong>Q1. What are the ways to write a Java singleton, and which are thread-safe?</strong></summary>

### Question
Eager, lazy in `getInstance()`, synchronized lazy, double-checked locking: how do they differ, and which ones break under multiple threads?

### Answer

| Way | Created | Thread-safe | Cost / catch |
|---|---|---|---|
| Eager (`static final` field) | At class load | Yes (JVM class-init lock) | Created even if never used |
| Lazy in `getInstance()` | On first call | **No** | Two threads can each create an object |
| Lazy + `synchronized` method | On first call | Yes | Lock taken on **every** call |
| Double-checked locking | On first call | Yes, **only with `volatile`** | More code; easy to get wrong |
| Holder class (bonus) | On first call | Yes | None; usually the simplest lazy option |
| Enum (bonus) | At class load | Yes | No laziness, no inheritance; also reflection-proof |

````codetrove-samelanguage

```java [file:EagerSingleton.java]
/**
 * Singleton, way 1: <b>eager initialisation</b>.
 *
 * <p>The instance is created when the class is loaded and initialised, before any
 * caller asks for it. The JVM runs class initialisation exactly once per ClassLoader
 * and under an internal lock, so this is thread-safe without any extra code.
 *
 * <p><b>Use when</b> the object is cheap to create or is always needed.
 * <b>Downside:</b> it is created even if {@link #getInstance()} is never called.
 */
public final class EagerSingleton {

    /** The one instance, created at class-initialisation time. */
    private static final EagerSingleton INSTANCE = new EagerSingleton();

    /** Private constructor: nobody outside this class can call {@code new}. */
    private EagerSingleton() {
    }

    /**
     * Returns the single instance.
     *
     * @return the shared {@code EagerSingleton}
     */
    public static EagerSingleton getInstance() {
        return INSTANCE;
    }
}
```

```java [file:LazySingleton.java]
/**
 * Singleton, way 2: <b>lazy initialisation inside {@code getInstance()}</b>.
 *
 * <p>The instance is created on the first call. <b>NOT thread-safe:</b> two threads can
 * both see {@code instance == null} and each create an object, so you end up with
 * more than one "singleton". Fine for single-threaded code, wrong everywhere else.
 */
public final class LazySingleton {

    /** Starts as {@code null}; assigned on the first call to {@link #getInstance()}. */
    private static LazySingleton instance;

    /**
     * Private constructor. The short sleep only widens the race window so the demo in
     * {@code SingletonWaysDemo} can show the bug reliably; real code would not have it.
     */
    private LazySingleton() {
        try {
            Thread.sleep(50);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /**
     * Returns the instance, creating it on first use.
     *
     * <p>Check-then-act without synchronisation: this is the race condition.
     *
     * @return the shared instance (in a multi-threaded program, possibly one of several)
     */
    public static LazySingleton getInstance() {
        if (instance == null) {
            instance = new LazySingleton();
        }
        return instance;
    }
}
```

```java [file:SynchronizedLazySingleton.java]
/**
 * Singleton, way 3: <b>lazy initialisation with a synchronized method</b>.
 *
 * <p>Making {@code getInstance()} {@code synchronized} lets only one thread at a time
 * run the null check and the creation, so exactly one object is ever made.
 *
 * <p><b>Downside:</b> every call takes the lock, even long after the instance exists.
 * That is a small cost, but it is paid on every access.
 */
public final class SynchronizedLazySingleton {

    /** Created on first use; guarded by the class lock held in {@link #getInstance()}. */
    private static SynchronizedLazySingleton instance;

    private SynchronizedLazySingleton() {
    }

    /**
     * Returns the instance, creating it on first use, safely across threads.
     *
     * @return the shared {@code SynchronizedLazySingleton}
     */
    public static synchronized SynchronizedLazySingleton getInstance() {
        if (instance == null) {
            instance = new SynchronizedLazySingleton();
        }
        return instance;
    }
}
```

```java [file:DoubleCheckedSingleton.java]
/**
 * Singleton, way 4: <b>double-checked locking</b>.
 *
 * <p>Lazy and thread-safe, but the lock is taken only while the instance is still
 * {@code null}. After that, callers pass the first check and never touch the lock.
 *
 * <p>The field <b>must be {@code volatile}</b>. Without it, the JVM may let another
 * thread see a non-null reference to an object whose constructor has not finished
 * (instruction reordering), so it would use a half-built singleton.
 */
public final class DoubleCheckedSingleton {

    /** {@code volatile} makes the write visible to all threads and forbids the reordering. */
    private static volatile DoubleCheckedSingleton instance;

    private DoubleCheckedSingleton() {
    }

    /**
     * Returns the instance, creating it on first use.
     *
     * @return the shared {@code DoubleCheckedSingleton}
     */
    public static DoubleCheckedSingleton getInstance() {
        DoubleCheckedSingleton local = instance;      // 1st check: no lock, one volatile read
        if (local == null) {
            synchronized (DoubleCheckedSingleton.class) {
                local = instance;                      // 2nd check: now holding the lock
                if (local == null) {
                    instance = local = new DoubleCheckedSingleton();
                }
            }
        }
        return local;
    }
}
```

```java [file:HolderSingleton.java]
/**
 * Singleton, way 5 (bonus): <b>initialization-on-demand holder</b>.
 *
 * <p>Lazy and thread-safe with no explicit locking. The nested {@code Holder} class is
 * not loaded until {@link #getInstance()} first touches it, and the JVM initialises a
 * class once, under its own lock. Often the simplest correct lazy singleton.
 */
public final class HolderSingleton {

    private HolderSingleton() {
    }

    /** Loaded and initialised only when {@link #getInstance()} first reads {@code INSTANCE}. */
    private static final class Holder {
        private static final HolderSingleton INSTANCE = new HolderSingleton();
    }

    /**
     * Returns the instance.
     *
     * @return the shared {@code HolderSingleton}
     */
    public static HolderSingleton getInstance() {
        return Holder.INSTANCE;
    }
}
```

```java [file:EnumSingleton.java]
/**
 * Singleton, way 6 (bonus): <b>enum singleton</b>.
 *
 * <p>The JVM guarantees one instance per enum constant. It is thread-safe, survives
 * serialization, and cannot be broken by reflection: {@code Constructor.newInstance}
 * refuses to create enum instances. Recommended when you do not need lazy creation
 * or inheritance.
 */
public enum EnumSingleton {

    /** The single instance. */
    INSTANCE;

    /**
     * Example behaviour on the singleton.
     *
     * @return a short description
     */
    public String describe() {
        return "I am the only " + name();
    }
}
```

````

</details>

<details>
<summary><strong>Q2. How do I prove the thread-safety difference?</strong></summary>

### Question
How can I show that the plain lazy version really creates several "singletons"?

### Answer
`SingletonWaysDemo` releases 8 threads at the same moment and counts the distinct objects `getInstance()` returned. The plain lazy class has a 50 ms sleep in its constructor only to make the race visible.

````codetrove-samelanguage

```java [file:SingletonWaysDemo.java]
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Calls each singleton from 8 threads released at the same moment and counts distinct objects. */
public class SingletonWaysDemo {

    public static void main(String[] args) throws Exception {
        check("Eager",                  EagerSingleton::getInstance);
        check("Lazy (not thread-safe)", LazySingleton::getInstance);
        check("Lazy synchronized",      SynchronizedLazySingleton::getInstance);
        check("Double-checked locking", DoubleCheckedSingleton::getInstance);
        check("Holder",                 HolderSingleton::getInstance);
        check("Enum",                   () -> EnumSingleton.INSTANCE);
    }

    static void check(String name, Callable<Object> getInstance) throws Exception {
        int threads = 8;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        Set<Object> distinct = ConcurrentHashMap.newKeySet();
        List<Future<?>> futures = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                start.await();                         // all threads leave the gate together
                distinct.add(getInstance.call());
                return null;
            }));
        }
        start.countDown();
        for (Future<?> f : futures) {
            f.get();
        }
        pool.shutdown();

        System.out.printf("%-24s distinct instances from %d threads: %d%s%n",
                name, threads, distinct.size(), distinct.size() == 1 ? "" : "   <-- BROKEN");
    }
}
```

```text [file:Run and output]
# compile all the singleton classes together with the demo
mkdir out
javac -d out *.java
java -cp out SingletonWaysDemo

# output (verified on JDK 21; the broken count can vary between runs)
Eager                    distinct instances from 8 threads: 1
Lazy (not thread-safe)   distinct instances from 8 threads: 8   <-- BROKEN
Lazy synchronized        distinct instances from 8 threads: 1
Double-checked locking   distinct instances from 8 threads: 1
Holder                   distinct instances from 8 threads: 1
Enum                     distinct instances from 8 threads: 1
```

````

- Plain lazy: all 8 threads saw `instance == null`, so 8 objects were created.
- Synchronized, double-checked, holder and enum: exactly 1 object.
- The "broken" count can vary between 2 and 8 depending on timing. Without the sleep it fails less often, which is what makes this bug hard to find in production.

</details>

<details>
<summary><strong>Q3. Why is a GoF singleton "one per ClassLoader", and can reflection break it?</strong></summary>

### Question
If the constructor is `private`, how can a second instance exist?

### Answer
`private` is only a compile-time rule, and the static `INSTANCE` belongs to a **Class object**, which belongs to a **ClassLoader**.

````codetrove-samelanguage

```java [file:AppConfig.java]
/** Classic GoF singleton: one instance per ClassLoader. */
public final class AppConfig {

    private static final AppConfig INSTANCE = new AppConfig();

    private AppConfig() {
        System.out.println("  [ctor] AppConfig created, defined by loader: "
                + getClass().getClassLoader());
    }

    public static AppConfig getInstance() {
        return INSTANCE;
    }
}
```

```java [file:ClassLoaderSingletonTest.java]
import java.lang.reflect.Constructor;
import java.net.URL;
import java.net.URLClassLoader;

public class ClassLoaderSingletonTest {

    public static void main(String[] args) throws Exception {

        System.out.println("TEST 1: same ClassLoader -> same instance");
        AppConfig a = AppConfig.getInstance();
        AppConfig b = AppConfig.getInstance();
        System.out.println("  a == b                  : " + (a == b));
        System.out.println("  identityHashCode a / b  : " + System.identityHashCode(a)
                + " / " + System.identityHashCode(b));

        System.out.println("\nTEST 2: reflection breaks the singleton (private ctor + setAccessible)");
        Constructor<AppConfig> ctor = AppConfig.class.getDeclaredConstructor();
        ctor.setAccessible(true);
        AppConfig c = ctor.newInstance();
        System.out.println("  a == c (reflection)     : " + (a == c));

        System.out.println("\nTEST 3: two ClassLoaders -> two 'singletons'");
        URL classes = AppConfig.class.getProtectionDomain().getCodeSource().getLocation();
        // parent = null -> bootstrap only, so each loader must define AppConfig itself
        try (URLClassLoader loader1 = new URLClassLoader(new URL[]{classes}, null);
             URLClassLoader loader2 = new URLClassLoader(new URL[]{classes}, null)) {

            Class<?> k1 = loader1.loadClass("AppConfig");
            Class<?> k2 = loader2.loadClass("AppConfig");
            Object o1 = k1.getMethod("getInstance").invoke(null);
            Object o2 = k2.getMethod("getInstance").invoke(null);

            System.out.println("  same Class object      : " + (k1 == k2));
            System.out.println("  k1 loader / k2 loader  : " + k1.getClassLoader().hashCode()
                    + " / " + k2.getClassLoader().hashCode());
            System.out.println("  o1 == o2               : " + (o1 == o2));
            System.out.println("  app-loader instance == o1 : " + (a == o1));
        }
    }
}
```

```text [file:Run and output]
# no packages, so keep both files in one folder
mkdir out
javac -d out AppConfig.java ClassLoaderSingletonTest.java
java -cp out ClassLoaderSingletonTest

# output (verified on JDK 21; hash codes and loader ids differ per run)
TEST 1: same ClassLoader -> same instance
  [ctor] AppConfig created, defined by loader: jdk.internal.loader.ClassLoaders$AppClassLoader@639fee48
  a == b                  : true
  identityHashCode a / b  : 1554874502 / 1554874502

TEST 2: reflection breaks the singleton (private ctor + setAccessible)
  [ctor] AppConfig created, defined by loader: jdk.internal.loader.ClassLoaders$AppClassLoader@639fee48
  a == c (reflection)     : false

TEST 3: two ClassLoaders -> two 'singletons'
  [ctor] AppConfig created, defined by loader: java.net.URLClassLoader@355da254
  [ctor] AppConfig created, defined by loader: java.net.URLClassLoader@4dc63996
  same Class object      : false
  k1 loader / k2 loader  : 895328852 / 1304836502
  o1 == o2               : false
  app-loader instance == o1 : false
```

````

- Test 1: inside one ClassLoader, `getInstance()` always returns the same object.
- Test 2: reflection (`setAccessible(true)`) calls the private constructor, so a second instance exists. An `enum` singleton is the usual fix, because `Constructor.newInstance` refuses to create enum instances.
- Test 3: the "same" class loaded by two ClassLoaders is two different `Class` objects, each with its own static `INSTANCE`. That is why GoF singleton means one per ClassLoader.

</details>

---

## 2. Singleton in Spring

<details>
<summary><strong>Q4. Is a Spring singleton "one per JVM"? Prove it is one per ApplicationContext.</strong></summary>

### Question
`@Component` beans are singletons by default. Singleton of what: the class, the JVM or something else?

### Answer
Of the **bean definition inside one container**. Same class, same ClassLoader, two `ApplicationContext`s: two instances. No Spring Boot is needed, only `spring-context`.

````codetrove-samelanguage

```xml [file:pom.xml]
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>demo</groupId>
  <artifactId>spring-singleton-proof</artifactId>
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
  </dependencies>
</project>
```

```java [file:SpringSingletonProof.java]
import java.lang.reflect.Field;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.beans.factory.support.DefaultSingletonBeanRegistry;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

public class SpringSingletonProof {

    static final AtomicInteger CREATED = new AtomicInteger();

    @Component("paymentService")                       // default scope = singleton
    public static class PaymentService {
        public PaymentService() {
            System.out.println("  [ctor] PaymentService #" + CREATED.incrementAndGet());
        }
    }

    @Component("hidden")
    public static class Hidden {
        private Hidden() {                              // NOT public
            System.out.println("  [ctor] Hidden: private constructor, called by Spring via reflection");
        }
    }

    @Component("ticket")
    @Scope("prototype")
    public static class Ticket { }

    public static void main(String[] args) throws Exception {

        System.out.println("Starting context 1 and context 2 (singletons are created at startup)");
        try (var ctx1 = new AnnotationConfigApplicationContext(
                     PaymentService.class, Hidden.class, Ticket.class);
             var ctx2 = new AnnotationConfigApplicationContext(PaymentService.class)) {

            var bf1 = (DefaultListableBeanFactory) ctx1.getBeanFactory();

            System.out.println("\nTEST 1: same ApplicationContext -> same instance");
            PaymentService s1  = ctx1.getBean(PaymentService.class);
            PaymentService s1b = ctx1.getBean("paymentService", PaymentService.class);
            System.out.println("  s1 == s1b                  : " + (s1 == s1b));
            System.out.println("  isSingleton(paymentService): " + bf1.isSingleton("paymentService"));
            System.out.println("  constructor calls so far   : " + CREATED.get() + "  (1 per context)");

            System.out.println("\nTEST 2: the instance sits in the container's registry");
            System.out.println("  containsSingleton          : " + bf1.containsSingleton("paymentService"));
            System.out.println("  getSingleton(name) == s1   : " + (bf1.getSingleton("paymentService") == s1));

            System.out.println("\nTEST 3: peek into the private singletonObjects map (bean name -> instance)");
            Field f = DefaultSingletonBeanRegistry.class.getDeclaredField("singletonObjects");
            f.setAccessible(true);
            Map<?, ?> singletonObjects = (Map<?, ?>) f.get(bf1);
            System.out.println("  map type                   : " + singletonObjects.getClass().getSimpleName());
            System.out.println("  containsKey(paymentService): " + singletonObjects.containsKey("paymentService"));
            System.out.println("  map.get(paymentService)==s1: " + (singletonObjects.get("paymentService") == s1));

            System.out.println("\nTEST 4: second ApplicationContext -> second instance (same class, same ClassLoader)");
            PaymentService s2 = ctx2.getBean(PaymentService.class);
            System.out.println("  s1 == s2                   : " + (s1 == s2));
            System.out.println("  same Class                 : " + (s1.getClass() == s2.getClass()));
            System.out.println("  same ClassLoader           : "
                    + (s1.getClass().getClassLoader() == s2.getClass().getClassLoader()));
            System.out.println("  identityHashCode s1 / s2   : " + System.identityHashCode(s1)
                    + " / " + System.identityHashCode(s2));

            System.out.println("\nTEST 5: 'new' bypasses the container");
            PaymentService manual = new PaymentService();
            System.out.println("  manual == s1               : " + (manual == s1));
            System.out.println("  registry still returns s1  : " + (bf1.getSingleton("paymentService") == s1));

            System.out.println("\nTEST 6: prototype scope -> new object per request, not cached");
            Ticket t1 = ctx1.getBean(Ticket.class);
            Ticket t2 = ctx1.getBean(Ticket.class);
            System.out.println("  t1 == t2                   : " + (t1 == t2));
            System.out.println("  isPrototype(ticket)        : " + bf1.isPrototype("ticket"));
            System.out.println("  containsSingleton(ticket)  : " + bf1.containsSingleton("ticket"));

            System.out.println("\nTEST 7: private constructor is fine for a plain bean");
            System.out.println("  Hidden bean obtained       : " + (ctx1.getBean(Hidden.class) != null));
            System.out.println("  class is a CGLIB proxy?    : "
                    + ctx1.getBean(Hidden.class).getClass().getName().contains("CGLIB"));
        }
    }
}
```

```text [file:Run and expected output]
# project layout: pom.xml + src/main/java/SpringSingletonProof.java
mvn -q compile exec:java -Dexec.mainClass=SpringSingletonProof

# not captured on the author's side, so your numbers will differ. What must hold:

Starting context 1 and context 2 (singletons are created at startup)
  [ctor] PaymentService #1
  [ctor] Hidden: private constructor, called by Spring via reflection
  [ctor] PaymentService #2

TEST 1  -> s1 == s1b: true, isSingleton: true, constructor calls so far: 2 (one per context)
TEST 2  -> containsSingleton: true, getSingleton(name) == s1: true
TEST 3  -> map type ConcurrentHashMap, containsKey: true, map.get(...) == s1: true
TEST 4  -> s1 == s2: false, same Class: true, same ClassLoader: true
TEST 5  -> (ctor #3 printed) manual == s1: false, registry still returns s1: true
TEST 6  -> t1 == t2: false, isPrototype: true, containsSingleton(ticket): false
TEST 7  -> Hidden bean obtained: true, CGLIB proxy: false
```

````

- Test 1 and 2: Spring returns the cached instance from its registry, so repeated `getBean` calls give the same object.
- Test 3: the registry is a `Map<String, Object>` (bean name -> instance), the same field as in `DefaultSingletonBeanRegistry` (see Q6).
- Test 4: the singleton is **per container**, not per ClassLoader.
- Test 5: objects made with `new` are invisible to the container.
- Test 6: prototype beans are created on every request and never enter `singletonObjects`.
- Test 7: no public constructor is needed, and a plain bean is not a CGLIB proxy.

If Test 3 fails with `NoSuchFieldException`, your Spring version renamed or moved the field. Test 2 (`getSingleton`) proves the same thing through the public API.

</details>

<details>
<summary><strong>Q5. How do I run the same proof in my Spring Boot application?</strong></summary>

### Question
Can I show "one singleton per container" with `UserServiceApplication` instead of a standalone context?

### Answer
`SpringApplication.run` returns the `ApplicationContext`, so two runs give two containers. Use `WebApplicationType.NONE` to avoid a port clash:

```java
SpringApplication app = new SpringApplication(UserServiceApplication.class);
app.setWebApplicationType(WebApplicationType.NONE);

ConfigurableApplicationContext ctxA = app.run(args);
ConfigurableApplicationContext ctxB = app.run(args);

Object a = ctxA.getBean(SomeService.class);
Object b = ctxB.getBean(SomeService.class);
System.out.println(a == b);   // false: one singleton per container
```

</details>

<details>
<summary><strong>Q6. Where does Spring keep singletons? (DefaultSingletonBeanRegistry source)</strong></summary>

### Question
What does the container's singleton registry look like inside, and how does `getSingleton` find a bean?

### Answer
`DefaultSingletonBeanRegistry` holds the singleton cache. `DefaultListableBeanFactory` (the `ApplicationContext`'s bean factory) inherits from it, and `AbstractBeanFactory#doGetBean` calls `getSingleton(...)` when you ask for a bean.

The code below is a **simplified, Spring 5.x-style excerpt** (only the three cache fields and `getSingleton`). The names have been stable across versions, but map types and locking changed. Check the full source of your version through the links under the code.

````codetrove-samelanguage

```java [file:DefaultSingletonBeanRegistry.java]
package org.springframework.beans.factory.support;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import org.springframework.beans.factory.ObjectFactory;
import org.springframework.core.SimpleAliasRegistry;
import org.springframework.lang.Nullable;

/**
 * SIMPLIFIED excerpt (Spring 5.x style): only the three singleton caches and getSingleton.
 * The real class also tracks creation state, dependencies, disposable beans and more.
 */
public class DefaultSingletonBeanRegistry extends SimpleAliasRegistry implements SingletonBeanRegistry {

	/** Logger available to subclasses */
	protected final Log logger = LogFactory.getLog(getClass());

	/** Level 1: cache of singleton objects: bean name --> bean instance */
	private final Map<String, Object> singletonObjects = new ConcurrentHashMap<>(256);

	/** Level 3: cache of singleton factories: bean name --> ObjectFactory */
	private final Map<String, ObjectFactory<?>> singletonFactories = new HashMap<>(16);

	/** Level 2: cache of early singleton objects: bean name --> bean instance
	 *  (a ConcurrentHashMap in later 5.x versions) */
	private final Map<String, Object> earlySingletonObjects = new HashMap<>(16);

	@Nullable
	protected Object getSingleton(String beanName, boolean allowEarlyReference) {
		// 1. finished bean? (the normal path)
		Object singletonObject = this.singletonObjects.get(beanName);

		// isSingletonCurrentlyInCreation(...) is defined elsewhere in the real class
		if (singletonObject == null && isSingletonCurrentlyInCreation(beanName)) {
			synchronized (this.singletonObjects) {
				// 2. early reference already produced?
				singletonObject = this.earlySingletonObjects.get(beanName);
				if (singletonObject == null && allowEarlyReference) {
					// 3. ask the factory, promote the result to level 2, drop the factory
					ObjectFactory<?> singletonFactory = this.singletonFactories.get(beanName);
					if (singletonFactory != null) {
						singletonObject = singletonFactory.getObject();
						this.earlySingletonObjects.put(beanName, singletonObject);
						this.singletonFactories.remove(beanName);
					}
				}
			}
		}
		return singletonObject;
	}
}
```

```java [file:ObjectFactory.java]
package org.springframework.beans.factory;

import org.springframework.beans.BeansException;

/** Defines a factory which can return an Object instance (possibly shared or independent) when invoked. */
@FunctionalInterface
public interface ObjectFactory<T> {

	T getObject() throws BeansException;
}
```

````

**The three caches**

| Level | Field | Holds |
|---|---|---|
| 1 | `singletonObjects` | Fully created and initialised beans (bean name -> instance) |
| 2 | `earlySingletonObjects` | Beans that were created but not yet fully initialised (early references) |
| 3 | `singletonFactories` | Factories (`ObjectFactory`) that can produce an early reference |

**What `getSingleton(beanName, allowEarlyReference)` does**

1. Look in `singletonObjects`. If found, return it. This is the normal path for every finished bean.
2. If not found **and** the bean is currently being created, take the lock and look in `earlySingletonObjects`.
3. If still not found and early references are allowed, ask the `ObjectFactory` in `singletonFactories`, move the result into `earlySingletonObjects` and remove the factory.
4. Return the object (or `null`).

Levels 2 and 3 exist so beans that depend on each other can be wired while still being created (circular references through setters or fields).

**Read the real source**

- GitHub, latest: [DefaultSingletonBeanRegistry.java (main)](https://github.com/spring-projects/spring-framework/blob/main/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java)
- GitHub, pinned to a release: [DefaultSingletonBeanRegistry.java (v6.1.8)](https://github.com/spring-projects/spring-framework/blob/v6.1.8/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java)
- Browsable full source of an older release: [spring-beans 5.3.3 on code.yawk.at](https://code.yawk.at/org.springframework/spring-beans/5.3.3/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java) (a GrepCode-style viewer)
- Why the lock changed over time: [spring-framework issue #25667, "Avoid full singleton lock"](https://github.com/spring-projects/spring-framework/issues/25667)
- Official explanation of singleton scope: [Bean Scopes](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html)

The `main` branch moves, so line numbers and field types there may differ from the excerpt. Use the pinned link or open the file in your own IDE for the version you run.

</details>

<details>
<summary><strong>Q7. Where should I put breakpoints to watch this happen?</strong></summary>

### Question
Which methods show a singleton being stored and found?

### Answer

| Breakpoint | What you see |
|---|---|
| `DefaultSingletonBeanRegistry#addSingleton` | The only place a finished singleton is put into `singletonObjects` |
| `DefaultSingletonBeanRegistry#getSingleton(String, boolean)` | The 3-level cache lookup from the excerpt above |
| `AbstractBeanFactory#doGetBean` | The caller that asks the registry first, before creating a bean |
| `DefaultListableBeanFactory#determineAutowireCandidate` | `@Primary` / `@Priority` / field-name resolution when several beans match |

Tip: set `logging.level.org.springframework.beans=TRACE` to see "Creating shared instance of singleton bean ..." as each singleton is created.

</details>

## 3. Spring `@Enable…` annotations (no Spring Boot)

Most `@Enable…` annotations come from the Spring Framework and its sister projects. Transactions, async, scheduling, caching and MVC are in the Framework. Security, Retry, Data JPA and Kafka are separate Spring projects, and Feign comes from Spring Cloud.

Without Boot, **you** add each dependency and declare the supporting beans. These examples use the Spring 6.2 line and Java 17+.

<details>
<summary><strong>Q8. How do <code>@EnableAsync</code>, <code>@EnableScheduling</code> and <code>@EnableCaching</code> work?</strong></summary>

### Question
Which annotations need only `spring-context`?

### Answer
All three. Caching also needs a `CacheManager` bean.

````codetrove-samelanguage

```java [file:EnableCoreDemo.java]
import java.util.concurrent.CompletableFuture;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

public class EnableCoreDemo {

    @Configuration
    @EnableAsync
    @EnableScheduling
    @EnableCaching
    static class Config {
        @Bean CacheManager cacheManager() { return new ConcurrentMapCacheManager("cars"); }
        @Bean Worker worker() { return new Worker(); }
    }

    public static class Worker {
        @Async
        public CompletableFuture<String> threadName() {
            return CompletableFuture.completedFuture(Thread.currentThread().getName());
        }

        @Scheduled(fixedDelay = 500)
        public void tick() { System.out.println("tick"); }

        @Cacheable("cars")
        public String find(long id) {
            System.out.println("loading car " + id);
            return "car-" + id;
        }
    }

    public static void main(String[] args) throws Exception {
        try (var ctx = new AnnotationConfigApplicationContext(Config.class)) {
            Worker w = ctx.getBean(Worker.class);
            System.out.println("async ran on: " + w.threadName().get());
            w.find(1);
            w.find(1);          // cached: "loading" prints once
            Thread.sleep(1200); // let the scheduler tick
        }
    }
}
```

````

For a daily 06:00 job use `@Scheduled(cron = "0 0 6 * * *")`.

</details>

<details>
<summary><strong>Q9. How do I enable <code>@Transactional</code>?</strong></summary>

### Question
What does plain Spring need besides the annotation?

### Answer
A `DataSource` and a transaction manager. Add `spring-jdbc` and `com.h2database:h2`.

````codetrove-samelanguage

```java [file:EnableTxDemo.java]
import javax.sql.DataSource;

import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.annotation.Transactional;

public class EnableTxDemo {

    @Configuration
    @EnableTransactionManagement
    static class Config {
        @Bean DataSource dataSource() {
            return new EmbeddedDatabaseBuilder().setType(EmbeddedDatabaseType.H2).build();
        }
        @Bean PlatformTransactionManager transactionManager(DataSource ds) {
            return new DataSourceTransactionManager(ds);
        }
        @Bean JdbcTemplate jdbc(DataSource ds) { return new JdbcTemplate(ds); }
        @Bean Accounts accounts(JdbcTemplate jdbc) { return new Accounts(jdbc); }
    }

    public static class Accounts {
        private final JdbcTemplate jdbc;
        Accounts(JdbcTemplate jdbc) { this.jdbc = jdbc; }

        @Transactional
        public void insertThenFail() {
            jdbc.update("insert into account values (1)");
            throw new IllegalStateException("boom");
        }
    }

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(Config.class)) {
            JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);
            jdbc.execute("create table account(id int)");
            try {
                ctx.getBean(Accounts.class).insertThenFail();
            } catch (IllegalStateException expected) {
                System.out.println("rolled back");
            }
            System.out.println(jdbc.queryForObject("select count(*) from account", Integer.class)); // 0
        }
    }
}
```

````

</details>

<details>
<summary><strong>Q10. How do I enable retry?</strong></summary>

### Question
What enables `@Retryable`?

### Answer
`@EnableRetry`, with `org.springframework.retry:spring-retry` (2.0.x) and `org.springframework:spring-aspects`.

````codetrove-samelanguage

```java [file:EnableRetryDemo.java]
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.EnableRetry;
import org.springframework.retry.annotation.Retryable;

public class EnableRetryDemo {

    @Configuration
    @EnableRetry
    static class Config {
        @Bean Client client() { return new Client(); }
    }

    public static class Client {
        private int calls;

        @Retryable(retryFor = IllegalStateException.class, maxAttempts = 3,
                   backoff = @Backoff(delay = 200))
        public String call() {
            if (++calls < 3) throw new IllegalStateException("fail " + calls);
            return "ok on attempt " + calls;
        }
    }

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(Config.class)) {
            System.out.println(ctx.getBean(Client.class).call()); // ok on attempt 3
        }
    }
}
```

````

</details>

<details>
<summary><strong>Q11. How do I enable MVC and web security?</strong></summary>

### Question
How are they started in a WAR without Boot?

### Answer
Add `spring-webmvc`, `spring-security-web`, `spring-security-config` (6.x) and the Servlet API (`provided`). Deploy to a servlet container such as Tomcat 10.1.

````codetrove-samelanguage

```java [file:WebConfig.java]
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

@Configuration
@EnableWebMvc
public class WebConfig { }
```

```java [file:SecurityConfig.java]
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain chain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }

    @Bean
    UserDetailsService users() {   // demo only: plain-text password
        return new InMemoryUserDetailsManager(
                User.withUsername("demo").password("{noop}demo").roles("USER").build());
    }
}
```

```java [file:WebInit.java]
import org.springframework.web.servlet.support.AbstractAnnotationConfigDispatcherServletInitializer;

public class WebInit extends AbstractAnnotationConfigDispatcherServletInitializer {
    @Override protected Class<?>[] getRootConfigClasses() { return new Class<?>[] { SecurityConfig.class }; }
    @Override protected Class<?>[] getServletConfigClasses() { return new Class<?>[] { WebConfig.class }; }
    @Override protected String[] getServletMappings() { return new String[] { "/" }; }
}
```

```java [file:SecurityInit.java]
import org.springframework.security.web.context.AbstractSecurityWebApplicationInitializer;

/** Registers the Spring Security filter chain with the servlet container. */
public class SecurityInit extends AbstractSecurityWebApplicationInitializer { }
```

````

</details>

<details>
<summary><strong>Q12. How do I enable Spring Data JPA?</strong></summary>

### Question
What must be declared by hand?

### Answer
`@EnableJpaRepositories`, an `entityManagerFactory` and a `transactionManager`. Add `spring-data-jpa` (3.5.x), `hibernate-core` (6.6.x) and `h2`.

````codetrove-samelanguage

```java [file:JpaConfig.java]
import javax.sql.DataSource;
import jakarta.persistence.EntityManagerFactory;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableTransactionManagement
@EnableJpaRepositories("demo.repo")
public class JpaConfig {

    @Bean
    DataSource dataSource() {
        return new EmbeddedDatabaseBuilder().setType(EmbeddedDatabaseType.H2).build();
    }

    @Bean
    LocalContainerEntityManagerFactoryBean entityManagerFactory(DataSource ds) {
        var factory = new LocalContainerEntityManagerFactoryBean();
        factory.setDataSource(ds);
        factory.setPackagesToScan("demo.entity");
        var vendor = new HibernateJpaVendorAdapter();
        vendor.setGenerateDdl(true);
        factory.setJpaVendorAdapter(vendor);
        return factory;
    }

    @Bean
    PlatformTransactionManager transactionManager(EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }
}
```

````

</details>

<details>
<summary><strong>Q13. How do I enable Kafka listeners?</strong></summary>

### Question
What does `@EnableKafka` need?

### Answer
`spring-kafka` (3.3.x), a listener container factory and a running broker.

````codetrove-samelanguage

```java [file:KafkaConfig.java]
import java.util.Map;

import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.annotation.EnableKafka;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;

@Configuration
@EnableKafka
public class KafkaConfig {

    @Bean
    ConcurrentKafkaListenerContainerFactory<String, String> kafkaListenerContainerFactory() {
        var factory = new ConcurrentKafkaListenerContainerFactory<String, String>();
        factory.setConsumerFactory(new DefaultKafkaConsumerFactory<>(Map.of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092",
                ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class,
                ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class)));
        return factory;
    }

    @KafkaListener(topics = "orders", groupId = "billing")
    void on(String message) { System.out.println("received " + message); }
}
```

````

</details>

---

## Interview points

- GoF singleton: **one per ClassLoader**, enforced by the class. Reflection and extra ClassLoaders break it. An `enum` is the safest form.
- Know the four Java ways and the catch of each: eager (always created), plain lazy (not thread-safe), synchronized (lock on every call), double-checked (needs `volatile`).
- Spring singleton: **one per container per bean definition**, enforced by the registry. A second `ApplicationContext` creates a second instance, and `new` bypasses it.
- Spring's singleton cache is a map of bean name to instance, plus two extra caches for beans still being created.
- Spring singletons are shared, so keep them stateless. Use `prototype` (or request/session scope) for stateful beans.
- An `@Enable…` annotation registers the infrastructure behind a feature. You still supply beans such as a `CacheManager` or a transaction manager.
- With default proxying, `@Transactional`, `@Async`, `@Cacheable` and `@Retryable` are skipped on calls within the same class.
- `@EnableFeignClients` is left out: it belongs to Spring Cloud OpenFeign, which is designed to run with Spring Boot.
