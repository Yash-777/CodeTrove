# Java 8 Features & Java Streams — Concept-wise Interview Notes

---

# 1. Java 8 feature overview

Java 8 introduced several major language and library features. The most relevant for day-to-day Java development and interviews are:

| Feature | What it provides | Typical use |
|---|---|---|
| Lambda expressions | Concise implementation of a functional interface | `list.forEach(x -> System.out.println(x))` |
| Functional interfaces | Target types for lambdas and method references | `Predicate<T>`, `Function<T,R>` |
| Method references | Refer to an existing method using `::` | `String::toUpperCase` |
| Default methods | Implementations inside interfaces | Interface evolution |
| Static interface methods | Utility methods belonging to an interface | `Comparator.comparing(...)` |
| Stream API | Declarative data-processing pipelines | Filter, transform, aggregate |
| Optional | Explicit representation of a possibly absent value | `findFirst()`, `orElse()` |
| Date/Time API | Immutable, thread-safe date/time types | `LocalDate`, `Instant`, `ZonedDateTime` |
| `StringJoiner` | Join strings with delimiter, prefix, and suffix | `[Java, Spring, Kafka]` |
| Spliterator | Supports traversal and partitioning of data | Stream/parallel traversal |
| Nashorn | JavaScript engine shipped with Java 8 | Execute JavaScript from Java (removed in later JDKs) |

> **Version note:** Nashorn was deprecated and later removed from the JDK. Do not describe it as a current Java 17/21 built-in engine. Java 8 also introduced many API additions beyond this summary.

---

# 2. Functional interfaces

## 2.1 What is a functional interface?

A functional interface is an interface with exactly **one abstract method** (SAM — Single Abstract Method). It can be implemented using a lambda expression or method reference.

- `@FunctionalInterface` is optional, but recommended. It makes the compiler validate the SAM rule.
- Any number of `default` and `static` methods are allowed.
- An abstract method matching a public method of `java.lang.Object` does not add another SAM requirement.

```java
@FunctionalInterface
interface Calculator {
    int calculate(int a, int b);

    default void description() {
        System.out.println("Calculator functional interface");
    }

    static void help() {
        System.out.println("Pass two integers");
    }
}

public class FunctionalInterfaceDemo {
    public static void main(String[] args) {
        Calculator addition = (a, b) -> a + b;

        System.out.println(addition.calculate(10, 20)); // 30
        addition.description();
        Calculator.help();
    }
}
```

## 2.2 Common `java.util.function` interfaces

| Interface | Abstract method | Input | Output | Example |
|---|---|---|---|---|
| `Predicate<T>` | `test(T)` | One `T` | `boolean` | `n -> n % 2 == 0` |
| `BiPredicate<T,U>` | `test(T,U)` | Two values | `boolean` | `(a,b) -> a > b` |
| `Function<T,R>` | `apply(T)` | One `T` | `R` | `s -> s.length()` |
| `BiFunction<T,U,R>` | `apply(T,U)` | Two values | `R` | `(a,b) -> a + b` |
| `Consumer<T>` | `accept(T)` | One `T` | `void` | `System.out::println` |
| `BiConsumer<T,U>` | `accept(T,U)` | Two values | `void` | `(k,v) -> map.put(k,v)` |
| `Supplier<T>` | `get()` | No input | `T` | `() -> new ArrayList<>()` |
| `UnaryOperator<T>` | `apply(T)` | One `T` | Same type `T` | `n -> n * 2` |
| `BinaryOperator<T>` | `apply(T,T)` | Two `T` values | Same type `T` | `Integer::sum` |

```java
Predicate<Integer> isEven = n -> n % 2 == 0;
Function<String, Integer> length = String::length;
Consumer<String> printer = System.out::println;
Supplier<String> greeting = () -> "Hello";
BiFunction<Integer, Integer, Integer> add = Integer::sum;
UnaryOperator<Integer> square = n -> n * n;
BinaryOperator<Integer> max = Integer::max;

System.out.println(isEven.test(10));       // true
System.out.println(length.apply("Java"));  // 4
printer.accept(greeting.get());            // Hello
System.out.println(add.apply(10, 20));     // 30
System.out.println(square.apply(5));       // 25
System.out.println(max.apply(10, 20));     // 20
```

---

# 3. Lambda expressions

A lambda expression is an anonymous function-like expression used to provide an implementation of a functional interface.

**Syntax:**

```java
(parameters) -> expression

(parameters) -> {
    // statements
    return result;
}
```

```java
@FunctionalInterface
interface Addable {
    int add(int a, int b);
}

public class LambdaDemo {
    public static void main(String[] args) {
        // Expression body
        Addable add1 = (a, b) -> a + b;

        // Block body
        Addable add2 = (int a, int b) -> {
            return a + b;
        };

        System.out.println(add1.add(10, 20));  // 30
        System.out.println(add2.add(100, 200)); // 300
    }
}
```

## 3.1 Anonymous class vs lambda

<table>
<tr><th>Anonymous inner class</th><th>Lambda expression</th></tr>
<tr>
<td>

```java
Runnable task = new Runnable() {
    @Override
    public void run() {
        System.out.println("Running");
    }
};
```

</td>
<td>

```java
Runnable task =
    () -> System.out.println("Running");
```

</td>
</tr>
</table>

A lambda does not introduce a new `this` scope like an anonymous inner class. Inside a lambda, `this` refers to the enclosing instance.

## 3.2 Effectively final variables

A local variable captured by a lambda must be final or effectively final: it cannot be reassigned after initialization.

```java
int factor = 10;

Function<Integer, Integer> multiply =
        number -> number * factor;

// factor = 20; // Compile-time error: captured local variable is not effectively final
```

---

# 4. Method references

Method references are concise forms of lambdas when the lambda only calls an existing method. They use the `::` operator.

There are four common forms:

| Kind | Syntax | Example |
|---|---|---|
| Static method | `ClassName::staticMethod` | `Integer::parseInt` |
| Instance method of a particular object | `object::instanceMethod` | `System.out::println` |
| Instance method of an arbitrary object of a type | `ClassName::instanceMethod` | `String::toUpperCase` |
| Constructor reference | `ClassName::new` | `ArrayList::new` |

```java
import java.util.*;
import java.util.function.*;

public class MethodReferenceDemo {

    static int add(int a, int b) {
        return a + b;
    }

    public static void main(String[] args) {
        // Static method reference
        BiFunction<Integer, Integer, Integer> sum =
                MethodReferenceDemo::add;

        // Particular object's instance method
        Consumer<String> printer = System.out::println;

        // Arbitrary String object's instance method
        Function<String, String> upper = String::toUpperCase;

        // Constructor reference
        Supplier<List<String>> listFactory = ArrayList::new;

        System.out.println(sum.apply(10, 20)); // 30
        printer.accept(upper.apply("java"));   // JAVA
        System.out.println(listFactory.get()); // []
    }
}
```

---

# 5. Default and static methods in interfaces

Java 8 allows interfaces to contain `default` and `static` methods.

- A `default` method has an implementation and is inherited by implementing classes.
- A `static` interface method belongs to the interface and is called using the interface name.
- If two interfaces provide the same default method, the implementing class must resolve the conflict.

```java
interface I1 {
    default void print() {
        System.out.println("I1 print");
    }

    static void help() {
        System.out.println("I1 help");
    }
}

interface I2 {
    default void print() {
        System.out.println("I2 print");
    }
}

public class MultipleInheritanceDemo implements I1, I2 {

    @Override
    public void print() {
        I1.super.print(); // Explicitly select I1's implementation
        // I2.super.print(); // Can also call I2's implementation
    }

    public static void main(String[] args) {
        new MultipleInheritanceDemo().print();
        I1.help();
    }
}
```

---

# 6. Stream API fundamentals

## 6.1 What is a Stream?

A Stream (`java.util.stream.Stream<T>`) is a sequence of elements from a source such as a collection, array, or generator. It supports declarative, pipelined operations such as `filter`, `map`, `sorted`, and `reduce`.

A Stream is **not a data structure**. It does not store elements; it processes data from a source.

### Key characteristics

| Characteristic | Explanation |
|---|---|
| Not a data structure | Does not store elements |
| Source is not modified | Stream operations generally produce a result without modifying the source |
| Lazy | Intermediate operations run when a terminal operation triggers the pipeline |
| Single-use | A consumed stream cannot be reused |
| Can be unbounded | `iterate()` and `generate()` can produce infinite streams |
| Internal iteration | The Stream library controls traversal |
| Can be parallel | A stream can be executed in parallel when appropriate |

## 6.2 Collection vs Stream

<table>
<tr><th>Collection</th><th>Stream</th></tr>
<tr><td>Stores data.</td><td>Processes data from a source.</td></tr>
<tr><td>Generally reusable.</td><td>Single-use; create a new stream for another traversal.</td></tr>
<tr><td>External iteration, such as a loop.</td><td>Internal iteration through stream operations.</td></tr>
<tr><td>Collection operations are generally eager.</td><td>Intermediate stream operations are lazy.</td></tr>
<tr><td>Normally represents a finite set of elements.</td><td>Can represent an unbounded sequence.</td></tr>
</table>

## 6.3 Basic Stream example

```java
import java.util.*;
import java.util.stream.Collectors;

public class BasicStreamDemo {
    public static void main(String[] args) {
        List<String> names = Arrays.asList("Ann", "Bob", "Cy", "Dee");

        List<String> result = names.stream()
                .filter(name -> name.length() > 2)
                .map(String::toUpperCase)
                .collect(Collectors.toList());

        System.out.println(result); // [ANN, BOB, DEE]
        System.out.println(names);  // Original source is unchanged
    }
}
```

---

# 7. Stream pipeline and lazy evaluation

Every Stream pipeline has three parts:

```text
SOURCE  ->  INTERMEDIATE OPERATIONS (zero or more)  ->  TERMINAL OPERATION
List        filter(), map(), sorted()                   collect(), count(), forEach()
```

| Pipeline part | Returns | Execution |
|---|---|---|
| Source | A stream | Creates the stream |
| Intermediate operation | Another stream | Lazy; records the next operation |
| Terminal operation | Result or `void` | Triggers processing |

## 7.1 Lazy evaluation — no terminal operation

```java
import java.util.*;

public class StreamLazinessDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(1, 2, 3, 4, 5);

        numbers.stream()
                .filter(n -> {
                    System.out.println("Filtering: " + n);
                    return n % 2 == 0;
                });

        System.out.println("Stream processing completed");
    }
}
```

Why? `filter()` is an intermediate operation. No terminal operation was called, so the pipeline was never evaluated.

## 7.2 Lazy evaluation — terminal operation triggers execution

```java
List<Integer> evenNumbers = numbers.stream()
        .filter(n -> {
            System.out.println("Filtering: " + n);
            return n % 2 == 0;
        }) // Filtering: 1, 2, 3, 4, 5
        .collect(Collectors.toList());

System.out.println(evenNumbers); // [2, 4]
```

## 7.3 Elements flow through the pipeline

Stream pipelines commonly process an element through the chain before moving to the next element.

```java
Stream.of("one", "two", "three")
        .filter(s -> {
            System.out.println("filter: " + s); // filter: one, two, three
            return s.length() > 3;
        }) // Filtering: three
        .map(s -> {
            System.out.println("map: " + s); // map: three
            return s.toUpperCase();
        })
        .forEach(s -> System.out.println("forEach: " + s)); // forEach: THREE
```

## 7.4 Short-circuiting

Short-circuiting operations can stop processing without consuming every element.

Examples: `findFirst()`, `findAny()`, `anyMatch()`, `allMatch()`, `noneMatch()`, and `limit()`.

```java
boolean found = Stream.of(1, 2, 3, 4, 5)
        .peek(n -> System.out.println("Checking: " + n))
        .anyMatch(n -> n == 3);

// Checks stop once 3 matches.
```

## 7.5 Stream reuse

```java
Stream<Integer> stream = Stream.of(1, 2, 3);

stream.forEach(System.out::println);

// stream.count(); // IllegalStateException: stream already operated upon or closed
```

Create a new stream from the source for each traversal.

## 7.6 `count()` optimization interview trap

A terminal operation does not guarantee every intermediate lambda will execute. If the Stream implementation can derive the count directly from a known-size source, it may elide operations that do not affect the result.

```java
List<Integer> numbers = Arrays.asList(1, 2, 3, 4, 5);

long count = numbers.stream()
        .map(n -> {
            System.out.println("Mapping: " + n);
            return n * 2;
        })
        .count();

System.out.println("Count: " + count); // 5
```

The `map()` operation preserves the number of elements, so it may be skipped. Do not depend on side effects in `map()` or `peek()`.

By contrast, `filter()` changes the number of elements, so its predicate generally must be evaluated to calculate the count.

---

# 8. Creating streams

```java
import java.util.*;
import java.util.stream.*;

public class StreamCreationDemo {
    public static void main(String[] args) {

        // 1. From a Collection
        List<Integer> list = Arrays.asList(1, 2, 3);
        Stream<Integer> s1 = list.stream();

        // 2. From an array
        String[] arr = {"a", "b", "c"};
        Stream<String> s2 = Arrays.stream(arr);

        // 3. From individual values
        Stream<String> s3 = Stream.of("Java", "Spring", "Kafka");

        // 4. Primitive ranges
        IntStream s4 = IntStream.range(0, 5);       // 0,1,2,3,4
        IntStream s5 = IntStream.rangeClosed(1, 5); // 1,2,3,4,5

        // 5. Infinite streams — use limit
        Stream<Integer> s6 = Stream.iterate(0, n -> n + 2).limit(5);
        Stream<Double> s7 = Stream.generate(Math::random).limit(3);

        // 6. From String characters
        IntStream s8 = "hello".chars();

        // 7. From Map
        Map<String, Integer> map = new HashMap<>();
        map.put("a", 1);
        map.put("b", 2);
        Stream<Map.Entry<String, Integer>> s9 = map.entrySet().stream();

        // 8. Empty stream
        Stream<String> s10 = Stream.empty();

        System.out.println(s6.collect(Collectors.toList())); // [0, 2, 4, 6, 8]
        System.out.println(s4.sum()); // 10
    }
}
```

**Java 9+ additions:**

```java
// Java 9: finite iterate with a stopping predicate
Stream<Integer> finite = Stream.iterate(1, n -> n <= 100, n -> n * 2);

// Java 9: stream of zero or one element
Stream<String> maybeName = Stream.ofNullable(null); // empty stream
```

---

# 9. Intermediate operations

Intermediate operations return another Stream and are lazy.

| Operation | Purpose | Example |
|---|---|---|
| `filter(Predicate)` | Keep matching elements | `.filter(n -> n > 5)` |
| `map(Function)` | Transform one element into one value | `.map(String::length)` |
| `flatMap(Function)` | Transform and flatten nested streams | `.flatMap(List::stream)` |
| `distinct()` | Remove duplicates using equality | `.distinct()` |
| `sorted()` | Natural-order sort | `.sorted()` |
| `sorted(Comparator)` | Custom sort | `.sorted(Comparator.reverseOrder())` |
| `limit(n)` | Keep at most first `n` elements | `.limit(3)` |
| `skip(n)` | Skip first `n` elements | `.skip(2)` |
| `peek(Consumer)` | Observe elements, mainly for debugging | `.peek(System.out::println)` |
| `mapToInt/Long/Double` | Convert to primitive stream | `.mapToInt(Integer::intValue)` |
| `boxed()` | Convert primitive stream to wrapper stream | `IntStream -> Stream<Integer>` |

**Java 9+:** `takeWhile()` and `dropWhile()` were added in Java 9.

```java
List<Integer> nums = Arrays.asList(5, 3, 8, 3, 1, 9, 8);

nums.stream().filter(n -> n > 3).collect(Collectors.toList());
// [5, 8, 9, 8]

nums.stream().map(n -> n * n).collect(Collectors.toList());
// [25, 9, 64, 9, 1, 81, 64]

nums.stream().distinct().collect(Collectors.toList());
// [5, 3, 8, 1, 9]

nums.stream().sorted().collect(Collectors.toList());
// [1, 3, 3, 5, 8, 8, 9]

nums.stream()
        .sorted(Comparator.reverseOrder())
        .collect(Collectors.toList());
// [9, 8, 8, 5, 3, 3, 1]
```

> `peek()` is primarily for debugging. Do not use it for business logic or required side effects; optimizations can elide it.

---

# 10. Terminal operations

Terminal operations trigger the pipeline and consume the stream.

| Operation | Return | Short-circuiting? | Purpose |
|---|---|---|---|
| `forEach()` | `void` | No | Perform an action for each element |
| `forEachOrdered()` | `void` | No | Process in encounter order |
| `collect()` | Result container | No | Mutable reduction into a collection/map |
| `toArray()` | Array | No | Convert to an array |
| `reduce()` | Value or `Optional<T>` | No | Combine elements |
| `count()` | `long` | No | Count elements |
| `min()` / `max()` | `Optional<T>` | No | Find smallest/largest |
| `anyMatch()` | `boolean` | Yes | At least one matches |
| `allMatch()` | `boolean` | Yes | All match |
| `noneMatch()` | `boolean` | Yes | None match |
| `findFirst()` | `Optional<T>` | Yes | First encountered element |
| `findAny()` | `Optional<T>` | Yes | Any element |

```java
List<Integer> nums = Arrays.asList(4, 7, 2, 9);

int sum = nums.stream().reduce(0, Integer::sum);  // 22
Optional<Integer> max = nums.stream().max(Integer::compareTo); // Optional[9]
long count = nums.stream().filter(n -> n > 3).count(); // 3

boolean any = nums.stream().anyMatch(n -> n > 8); // true
boolean all = nums.stream().allMatch(n -> n > 1); // true
boolean none = nums.stream().noneMatch(n -> n < 0); // true

int first = nums.stream().findFirst().orElse(-1); // 4
```

## 10.1 `reduce()` in detail

`reduce()` combines elements into one result. The accumulator should be associative, stateless, and non-interfering, especially when parallel execution is possible.

```java
// 1. Identity + accumulator
int product = Stream.of(1, 2, 3, 4)
        .reduce(1, (a, b) -> a * b); // 24

// 2. No identity: result may be absent
Optional<Integer> total = Stream.of(1, 2, 3)
        .reduce(Integer::sum); // Optional[6]

// 3. Identity + accumulator + combiner
int totalLength = Stream.of("a", "bb", "ccc")
        .reduce(0,
                (total, text) -> total + text.length(),
                Integer::sum); // 6
```

For numeric aggregation, primitive streams or the appropriate collector are often clearer:

```java
int sum = nums.stream().mapToInt(Integer::intValue).sum();
```

---

# 11. `map()` vs `flatMap()`

<table>
<tr><th>`map()`</th><th>`flatMap()`</th></tr>
<tr><td>One input element maps to one output value.</td><td>One input element maps to a stream of values, then nested streams are flattened.</td></tr>
<tr><td>Typical type: `Stream<T> -> Stream<R>`.</td><td>Typical type: `Stream<T> -> Stream<R>` after flattening.</td></tr>
<tr><td>Can preserve nested structure.</td><td>Removes one level of nested stream structure.</td></tr>
</table>

```java
List<List<String>> data = Arrays.asList(
        Arrays.asList("A", "B"),
        Arrays.asList("C", "D")
);

// map keeps the nested list structure
List<List<String>> mapped = data.stream()
        .map(list -> list)
        .collect(Collectors.toList());
// [[A, B], [C, D]]

// flatMap flattens the nested lists
List<String> flattened = data.stream()
        .flatMap(List::stream)
        .collect(Collectors.toList());
// [A, B, C, D]
```

### Flatten sentences into words

```java
List<String> sentences = Arrays.asList("hello world", "java streams");

List<String> words = sentences.stream()
        .flatMap(sentence -> Arrays.stream(sentence.split("\\s+")))
        .collect(Collectors.toList());

// [hello, world, java, streams]
```

### Flatten nested numbers, remove duplicates, and sort

```java
List<List<Integer>> values = Arrays.asList(
        Arrays.asList(12, 5, 6, 8, 9, 10, 14, 6, 7),
        Arrays.asList(2, 3, 5, 7, 8, 9)
);

List<Integer> allNumbers = values.stream()
        .flatMap(List::stream)
        .distinct()
        .sorted()
        .collect(Collectors.toList());

// [2, 3, 5, 6, 7, 8, 9, 10, 12, 14]
```

---

# 12. Primitive streams and conversions

Java provides `IntStream`, `LongStream`, and `DoubleStream` to work with primitives without wrapper-object boxing. They provide numeric operations such as `sum()`, `average()`, and `summaryStatistics()`.

| Conversion | Method |
|---|---|
| `Stream<Integer>` to `IntStream` | `mapToInt(Integer::intValue)` |
| `IntStream` to `Stream<Integer>` | `boxed()` |
| `IntStream` to object stream | `mapToObj(...)` |
| `int[]` to `IntStream` | `Arrays.stream(intArray)` |

```java
int[] values = {1, 2, 3, 4, 5};

// int[] -> List<Integer>
List<Integer> list = Arrays.stream(values)
        .boxed()
        .collect(Collectors.toList());

// List<Integer> -> int[]
int[] backToArray = list.stream()
        .mapToInt(Integer::intValue)
        .toArray();

// Summary statistics
IntSummaryStatistics stats =
        IntStream.of(4, 8, 15, 16, 23, 42).summaryStatistics();

System.out.println(stats.getMin());     // 4
System.out.println(stats.getMax());     // 42
System.out.println(stats.getAverage()); // 18.0
System.out.println(stats.getSum());     // 108
```

### `Arrays.asList()` primitive-array pitfall

```java
int[] values = {1, 2, 3, 4};

List<int[]> wrong = Arrays.asList(values); // One element: the int[] itself

List<Integer> correct = Arrays.stream(values)
        .boxed()
        .collect(Collectors.toList());
```

`Arrays.asList(T... a)` uses reference-type varargs. A primitive `int[]` is one object, not an `Integer[]`.

---

# 13. Collectors

`Collectors` is a utility class containing collector implementations used with `Stream.collect()`.

| Collector | Result | Example |
|---|---|---|
| `toList()` | `List<T>` | `collect(Collectors.toList())` |
| `toSet()` | `Set<T>` | `collect(Collectors.toSet())` |
| `toCollection(factory)` | Chosen collection | `toCollection(ArrayList::new)` |
| `toMap(k, v)` | `Map<K,V>` | Duplicate keys throw without a merge function |
| `joining()` | `String` | `joining(", ")` |
| `counting()` | `Long` | Count elements in a group |
| `summingInt()` | `Integer` | Sum integer values |
| `summingLong()` | `Long` | Sum long values |
| `summingDouble()` | `Double` | Sum double values |
| `averagingInt()` | `Double` | Average integer values |
| `maxBy()` / `minBy()` | `Optional<T>` | Maximum/minimum per group |
| `groupingBy()` | `Map<K, ...>` | Group by a classifier |
| `partitioningBy()` | `Map<Boolean, ...>` | Split into true/false |
| `mapping()` | Downstream result | Transform values inside a group |
| `collectingAndThen()` | Post-processed result | Apply a finishing function |

## 13.1 `Collectors.toList()` vs `Stream.toList()`

<table>
<tr><th>`Collectors.toList()`</th><th>`Stream.toList()`</th><th>`toCollection(ArrayList::new)`</th></tr>
<tr><td>Available since Java 8.</td><td>Available since Java 16.</td><td>Available since Java 8.</td></tr>
<tr><td>Does not guarantee mutability or concrete implementation.</td><td>Returns an unmodifiable list.</td><td>Creates a mutable `ArrayList`.</td></tr>
<tr><td>Do not rely on `add()` working.</td><td>`add()`, `remove()`, `set()` are unsupported.</td><td>Supports adding, removing, and replacing elements.</td></tr>
</table>

```java
List<String> names = Arrays.asList("Java", "Spring", "Kafka");

// Java 16+: unmodifiable
List<String> list1 = names.stream().toList();

// Java 8+: mutability is not guaranteed by the API contract
List<String> list2 = names.stream().collect(Collectors.toList());

// Java 8+: explicitly mutable ArrayList
List<String> mutableList = names.stream()
        .collect(Collectors.toCollection(ArrayList::new));

mutableList.add("Docker");

System.out.println(list1);       // [Java, Spring, Kafka]
System.out.println(list2);       // [Java, Spring, Kafka]
System.out.println(mutableList); // [Java, Spring, Kafka, Docker]
```

> **Interview rule:** If the list must be mutable, explicitly use `Collectors.toCollection(ArrayList::new)` or `new ArrayList<>(...)`. Do not assume `Collectors.toList()` always returns an `ArrayList`.

---

# 14. Grouping, partitioning, and aggregation

Use the following sample model. Records are Java 16+, so use a normal class with getters when compiling the examples on Java 8.

```java
record Employee(int id, String name, String department, int age, int salary) {

    @Override
    public String toString() {
        return name + "(" + department + ", " + salary + ")";
    }
}
```

<details><summary>Department-wise Highest Salary</summary>

<table>
<tr>
<th><code>Map&lt;String, Employee&gt;</code></th>
<th><code>Map&lt;String, Long&gt;</code></th>
<th><code>Map&lt;String, Optional&lt;Employee&gt;&gt;</code></th>
<th><code>Map&lt;String, Integer&gt;</code></th>
</tr>
<tr>
<td>

```java
Map<String, Employee> result =
    employees.stream()
        .collect(Collectors.toMap(
            Employee::department,
            Function.identity(),
            (e1, e2) ->
                e1.salary() >= e2.salary() ? e1 : e2
        ));
```

</td>
<td>

```java
Map<String, Long> result =
    employees.stream()
        .collect(Collectors.toMap(
            Employee::department,
            e -> (long) e.salary(),
            Long::max
        ));
```

</td>
<td>

```java
Map<String, Optional<Employee>> result =
    employees.stream()
        .collect(Collectors.groupingBy(
            Employee::department,
            Collectors.maxBy(
                Comparator.comparingInt(Employee::salary)
            )
        ));
```

</td>
<td>

```java
Map<String, Integer> result =
    employees.stream()
        .collect(Collectors.groupingBy(
            Employee::department,
            Collectors.collectingAndThen(
                Collectors.maxBy(
                    Comparator.comparingInt(Employee::salary)
                ),
                emp -> emp.get().salary()
            )
        ));
```

</td>
</tr>
</table>


</details>

Assume `List<Employee> employees` contains the employee objects.

## 14.1 `groupingBy()`

```java
// Department -> employees
Map<String, List<Employee>> byDepartment = employees.stream()
        .collect(Collectors.groupingBy(Employee::getDepartment));

// Department -> count
Map<String, Long> countByDepartment = employees.stream()
        .collect(Collectors.groupingBy(
                Employee::getDepartment,
                Collectors.counting()));

// Department -> employee names
Map<String, List<String>> namesByDepartment = employees.stream()
        .collect(Collectors.groupingBy(
                Employee::getDepartment,
                Collectors.mapping(
                        Employee::getName,
                        Collectors.toList())));

// Department -> average salary
Map<String, Double> averageSalary = employees.stream()
        .collect(Collectors.groupingBy(
                Employee::getDepartment,
                Collectors.averagingInt(Employee::getSalary)));
```

## 14.2 Three-argument `groupingBy()`

Arguments are: classifier, map factory, downstream collector.

```java
Map<String, Long> sortedDepartmentCounts = employees.stream()
        .collect(Collectors.groupingBy(
                Employee::getDepartment, // classifier/key
                TreeMap::new,             // map implementation / sorted keys
                Collectors.counting()));  // downstream aggregation
```

## 14.3 `partitioningBy()`

`partitioningBy()` divides elements into exactly two logical groups using a predicate.

```java
Map<Boolean, List<Employee>> highLow = employees.stream()
        .collect(Collectors.partitioningBy(e -> e.getSalary() > 90000));

List<Employee> above90000 = highLow.get(true);
List<Employee> atMost90000 = highLow.get(false);
```

<table>
<tr><th>`groupingBy()`</th><th>`partitioningBy()`</th></tr>
<tr><td>Groups by a classifier; can produce many keys.</td><td>Splits by a predicate into `true` and `false` groups.</td></tr>
<tr><td>Typical result: `Map<K, List<T>>`.</td><td>Typical result: `Map<Boolean, List<T>>`.</td></tr>
<tr><td>Example: employees by department.</td><td>Example: employees above/below a salary threshold.</td></tr>
</table>

## 14.4 Multi-level grouping

```java
Map<String, Map<String, List<Employee>>> byDepartmentAndAgeGroup =
        employees.stream().collect(
                Collectors.groupingBy(
                        Employee::getDepartment,
                        Collectors.groupingBy(e ->
                                e.getAge() <= 30 ? "20-30" :
                                e.getAge() <= 40 ? "31-40" : "41+")));
```

---

# 15. `toMap()` and duplicate keys

## 15.1 Two-argument `toMap()`

```java
Map<String, String> namesByDepartment = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment,
                Employee::getName));
```

This throws `IllegalStateException` if multiple employees have the same department key.

## 15.2 Three-argument `toMap()` — merge function

```java
// Keep the first value
Map<String, String> keepFirst = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment,
                Employee::getName,
                (oldValue, newValue) -> oldValue));

// Keep the latest value encountered
Map<String, String> keepLatest = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment,
                Employee::getName,
                (oldValue, newValue) -> newValue));

// Combine values
Map<String, String> combine = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment,
                Employee::getName,
                (a, b) -> a + ", " + b));
```

## 15.3 Four-argument `toMap()`

The fourth argument selects the map implementation.

```java
Map<String, Integer> departmentSalaryTotal = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment, // key
                Employee::getSalary,     // value
                Integer::sum,            // merge duplicate keys
                TreeMap::new));          // map supplier
```

Common suppliers: `HashMap::new`, `LinkedHashMap::new`, `TreeMap::new`.

## 15.4 Frequency count

```java
List<Integer> numbers =
        Arrays.asList(1, 3, 4, 3, 2, 1, 3, 2, 4, 4);

Map<Integer, Long> frequency = numbers.stream()
        .collect(Collectors.groupingBy(
                Function.identity(),
                TreeMap::new,
                Collectors.counting()));

// {1=2, 2=2, 3=3, 4=3}
```

Alternative:

```java
Map<Integer, Long> frequency2 = numbers.stream()
        .collect(Collectors.toMap(
                Function.identity(),
                value -> 1L,
                Long::sum));
```

## 15.5 Null values and `toMap()`

`HashMap` supports null keys and values, but the standard `Collectors.toMap()` collectors reject null values (and do not provide a null-key guarantee). If null values are required, use an explicit map accumulation:

```java
Map<String, String> map = employees.stream().collect(
        HashMap::new,
        (result, employee) -> result.put(employee.getName(), null),
        HashMap::putAll);
```

---

# 16. Sorting and comparators

## 16.1 Natural and reverse order

```java
List<Integer> numbers = Arrays.asList(5, 1, 3, 4, 2);

List<Integer> ascending = numbers.stream()
        .sorted(Comparator.naturalOrder())
        .collect(Collectors.toList());

List<Integer> descending = numbers.stream()
        .sorted(Comparator.reverseOrder())
        .collect(Collectors.toList());
```

Avoid subtraction-based comparators such as `(a, b) -> a - b`; integer overflow can produce incorrect ordering. Prefer `Integer.compare(a, b)` or `Comparator.naturalOrder()`.

## 16.2 Sort objects by multiple fields

```java
List<Employee> sorted = employees.stream()
        .sorted(Comparator.comparing(Employee::getName)
                .thenComparingInt(Employee::getAge))
        .collect(Collectors.toList());
```

For descending salary:

```java
List<Employee> salaryDescending = employees.stream()
        .sorted(Comparator.comparingInt(Employee::getSalary).reversed())
        .collect(Collectors.toList());
```

## 16.3 Sort a map by value and preserve order

```java
Map<Integer, String> map = new HashMap<>();
map.put(10, "y");
map.put(5, "c");
map.put(50, "a");
map.put(4, "s");

Map<Integer, String> sortedByValue = map.entrySet().stream()
        .sorted(Map.Entry.comparingByValue())
        .collect(Collectors.toMap(
                Map.Entry::getKey,
                Map.Entry::getValue,
                (a, b) -> a,
                LinkedHashMap::new));
```

A `HashMap` does not preserve the sorted stream order. Use `LinkedHashMap` to retain encounter order after sorting.

---

# 17. Optional

`Optional<T>` represents a value that may or may not be present. It is commonly returned by Stream terminal operations such as `findFirst()`, `findAny()`, `min()`, `max()`, and one-argument `reduce()`.

```java
Optional<String> first = Stream.of("Java", "Spring")
        .filter(s -> s.startsWith("K"))
        .findFirst();

String value1 = first.orElse("Not found");
String value2 = first.orElseGet(() -> "Default value");

// Throws if empty
// String value3 = first.orElseThrow(() -> new IllegalStateException("Missing"));
```

| Method | Behavior |
|---|---|
| `orElse(value)` | Returns value if present; otherwise fallback is evaluated eagerly |
| `orElseGet(supplier)` | Calls supplier only when empty |
| `orElseThrow(...)` | Throws when empty |
| `ifPresent(consumer)` | Executes action when present |
| `map(function)` | Transforms contained value |
| `filter(predicate)` | Keeps value only if it matches |

Avoid blindly calling `get()` on an Optional that may be empty.

---

# 18. Parallel streams

A parallel stream divides work into tasks, commonly using the common `ForkJoinPool`.

```java
long sum = IntStream.rangeClosed(1, 1_000_000)
        .parallel()
        .asLongStream()
        .sum();
```

### When parallel streams may help

| Better candidates | Poor candidates |
|---|---|
| Large data sets | Small collections |
| CPU-intensive independent work | I/O-bound blocking operations |
| Stateless operations | Shared mutable state |
| Efficiently splittable sources such as arrays and `ArrayList` | Poorly splittable sources or expensive splitting |
| Order not required | Strict encounter-order requirements |

Rules:

- `forEach()` on a parallel stream does not guarantee encounter order.
- Use `forEachOrdered()` when encounter order is required.
- Do not mutate a shared `ArrayList` from parallel `forEach()`.
- Prefer reduction/collection operations over shared mutable state.
- Measure performance; parallel streams are not automatically faster.

A custom `ForkJoinPool` can be used for task isolation when needed, but test the behavior and resource usage carefully.

---

# 19. Stream and collection pitfalls

## 19.1 Common pitfalls

| Pitfall | Correct approach |
|---|---|
| Reusing a consumed Stream | Create a new Stream from the source |
| Duplicate keys in `toMap()` | Supply a merge function |
| Assuming `Collectors.toList()` is mutable | Use `toCollection(ArrayList::new)` when mutability is required |
| Modifying `Stream.toList()` result | It is unmodifiable |
| `Arrays.asList(int[])` | Use `Arrays.stream(array).boxed()` |
| Calling `Optional.get()` blindly | Use `orElse`, `orElseGet`, or `orElseThrow` |
| Modifying the source while streaming | Avoid interference; collect into a new collection |
| Side effects in `map()` / `peek()` | Keep stream lambdas stateless and side-effect free |
| Shared mutable state in parallel stream | Use collectors or concurrency-safe designs |
| Infinite stream without a bound | Use `limit()` or a finite condition |
| Sorting then collecting into `HashMap` | Use `LinkedHashMap` to preserve sorted encounter order |
| Using `Double` for money | Use `BigDecimal` in financial code |
| Filtering after grouping | Filter qualifying records before aggregation |

## 19.2 Mutable objects inside streams

A stream does not automatically mutate its source collection. However, a lambda can mutate an object referenced by that collection.

```java
List<StringBuilder> source = Arrays.asList(
        new StringBuilder("Java"),
        new StringBuilder("Spring"));

List<StringBuilder> result = source.stream()
        .map(sb -> sb.append(" Developer"))
        .collect(Collectors.toList());

// The original StringBuilder objects were mutated.
System.out.println(source);
System.out.println(result);
```

To create independent objects:

```java
List<StringBuilder> copies = source.stream()
        .map(sb -> new StringBuilder(sb).append(" Engineer"))
        .collect(Collectors.toList());
```

`List.of()` makes the list structure unmodifiable; it does not make mutable elements immutable.

---

# 20. Java 8 Date/Time API

The `java.time` API provides immutable, thread-safe date/time types.

| Type | Represents |
|---|---|
| `LocalDate` | Date without time or timezone |
| `LocalTime` | Time without date or timezone |
| `LocalDateTime` | Date and time without timezone |
| `ZonedDateTime` | Date and time with a timezone |
| `OffsetDateTime` | Date and time with a UTC offset |
| `Instant` | Point on the UTC timeline |
| `Duration` | Time-based amount |
| `Period` | Date-based amount |

```java
LocalDate date = LocalDate.now();
LocalTime time = LocalTime.now();
LocalDateTime dateTime = LocalDateTime.now();
ZonedDateTime zoned = ZonedDateTime.now();
Instant instant = Instant.now();

Period period = Period.between(
        LocalDate.of(2020, 1, 1),
        LocalDate.now());

Duration duration = Duration.between(
        LocalTime.of(10, 0),
        LocalTime.of(11, 30));
```

### Measure execution time

```java
Instant start = Instant.now();

// Work to measure

Instant end = Instant.now();
Duration elapsed = Duration.between(start, end);

System.out.println(elapsed.toMillis() + " ms");
```

Prefer `java.time` over legacy `Date`, `Calendar`, and `SimpleDateFormat` for new code. `SimpleDateFormat` is mutable and not thread-safe.

---

# 21. StringJoiner

`StringJoiner` builds a string using a delimiter and optional prefix/suffix.

```java
StringJoiner joiner = new StringJoiner(", ", "[", "]");

joiner.add("Java");
joiner.add("Spring");
joiner.add("Kafka");

System.out.println(joiner); // [Java, Spring, Kafka]
```

Equivalent Stream collector:

```java
String result = Stream.of("Java", "Spring", "Kafka")
        .collect(Collectors.joining(", ", "[", "]"));
```

---

# 22. Other Java 8 topics: Spliterator, Nashorn, Metaspace

## 22.1 Spliterator

`Spliterator` means “splitable iterator.” It supports traversal and partitioning of elements, which can help stream implementations perform parallel processing.

Important methods include:

- `tryAdvance(Consumer)` — process one element if available.
- `forEachRemaining(Consumer)` — process remaining elements.
- `trySplit()` — attempt to split off a portion.
- `estimateSize()` — estimate remaining elements.
- `characteristics()` — report properties such as `ORDERED`, `SIZED`, and `DISTINCT`.

```java
List<String> names = Arrays.asList("Java", "Spring", "Kafka");

Spliterator<String> spliterator = names.spliterator();

spliterator.forEachRemaining(System.out::println);
```

A `Spliterator` supports traversal and splitting; it does not itself execute parallel work.

## 22.2 Nashorn

Nashorn was a JavaScript engine introduced with Java 8 to execute JavaScript from Java. It was deprecated in later releases and removed from the JDK in Java 15. Treat it as a historical Java 8 feature, not a current Java 17/21 built-in.

## 22.3 PermGen vs Metaspace

| PermGen (before Java 8) | Metaspace (Java 8 onward) |
|---|---|
| Class metadata was stored in PermGen. | Class metadata is stored in native memory. |
| Fixed/limited configured capacity. | Can grow based on native-memory availability and configured limits. |
| Part of the JVM heap layout. | Not part of the Java heap. |
| Could cause `OutOfMemoryError: PermGen space`. | Can cause `OutOfMemoryError: Metaspace` if limits/resources are exhausted. |

---

# 23. Practice problems — expandable solutions

> Each problem is expandable. Try solving it before opening the answer. Unless stated otherwise, solutions use Java 8 APIs and `Collectors.toList()`.

<details>
<summary><strong>Problem 1 — Group employees by age range</strong></summary>

**Input requirement:** Group employees into `20-30`, `31-40`, and `41-50` age buckets.

```java
Map<String, List<Employee>> grouped = employees.stream()
        .collect(Collectors.groupingBy(e -> {
            int age = e.getAge();

            if (age >= 20 && age <= 30) return "20-30";
            if (age >= 31 && age <= 40) return "31-40";
            if (age >= 41 && age <= 50) return "41-50";

            return "Other";
        }));
```

**Concepts:** `groupingBy()`, classifier function, custom grouping logic.

</details>

<details>
<summary><strong>Problem 2 — Find the shortest name among male employees</strong></summary>

Assume `Employee` has `getName()` and `getGender()`.

```java
Employee shortestMale = employees.stream()
        .filter(e -> "Male".equalsIgnoreCase(e.getGender()))
        .min(Comparator.comparingInt(e -> e.getName().length()))
        .orElseThrow(() -> new NoSuchElementException("No male employee found"));

System.out.println(shortestMale.getName());
```

If multiple names have the same minimum length, an ordered sequential stream returns the first encountered minimum.

**Concepts:** `filter()`, `min()`, `Comparator.comparingInt()`, `Optional`.

</details>

<details>
<summary><strong>Problem 3 — Find missing numbers in an array</strong></summary>

Example: input contains some numbers from `0` through `8`. Find the missing values.

```java
int[] values = {0, 1, 3, 5, 8};

Set<Integer> existing = Arrays.stream(values)
        .boxed()
        .collect(Collectors.toSet());

List<Integer> missing = IntStream.range(0, 9)
        .filter(n -> !existing.contains(n))
        .boxed()
        .collect(Collectors.toList());

System.out.println(missing); // [2, 4, 6, 7]
```

`IntStream.range(0, 9)` includes 0 and excludes 9.

**Concepts:** `Arrays.stream()`, `boxed()`, `Set`, `IntStream.range()`.

</details>

<details>
<summary><strong>Problem 4 — Find the second-highest distinct word length</strong></summary>

Input: `"Java is a powerful programming language"`

```java
String sentence = "Java is a powerful programming language";

int secondHighest = Arrays.stream(sentence.split("\\s+"))
        .map(String::length)
        .distinct()
        .sorted(Comparator.reverseOrder())
        .skip(1)
        .findFirst()
        .orElseThrow(() ->
                new IllegalArgumentException("Second-highest length not found"));

System.out.println(secondHighest); // 8
```

Lengths: `[4, 2, 1, 7, 11, 8]`  
Sorted distinct descending: `[11, 8, 7, 4, 2, 1]`  
After `skip(1)`: `[8, 7, 4, 2, 1]`.

**Concepts:** `map()`, `distinct()`, reverse sorting, `skip()`, `findFirst()`.

</details>

<details>
<summary><strong>Problem 5 — Find the second-longest distinct word</strong></summary>

```java
String secondLongestWord = Arrays.stream(sentence.split("\\s+"))
        .distinct()
        .sorted(Comparator.comparingInt(String::length).reversed())
        .skip(1)
        .findFirst()
        .orElseThrow(() ->
                new IllegalArgumentException("Second-longest word not found"));

System.out.println(secondLongestWord); // language
```

This asks for the second word after sorting distinct word values by length. It is not identical to finding the second-highest distinct length: ties can produce different answers.

</details>

<details>
<summary><strong>Problem 6 — Find the Nth-highest distinct salary</strong></summary>

```java
int n = 2;

Optional<Integer> nthHighestSalary = employees.stream()
        .map(Employee::getSalary)
        .distinct()
        .sorted(Comparator.reverseOrder())
        .skip(n - 1)
        .findFirst();

System.out.println(nthHighestSalary.orElseThrow(
        () -> new NoSuchElementException("Nth salary not found")));
```

`distinct()` is important when the requirement means the Nth-highest **distinct** salary.

</details>

<details>
<summary><strong>Problem 7 — Find top N distinct salary values</strong></summary>

```java
List<Integer> top5Salaries = employees.stream()
        .map(Employee::getSalary)
        .distinct()
        .sorted(Comparator.reverseOrder())
        .limit(5)
        .collect(Collectors.toList());
```

If the requirement is top N employees including ties, first calculate the top N distinct salary values, then filter all employees whose salaries are in that set. Applying `limit(5)` directly to employees may cut off ties.

</details>

<details>
<summary><strong>Problem 8 — Find the highest-paid employee in each department</strong></summary>

```java
Map<String, Employee> highestPaidByDepartment = employees.stream()
        .collect(Collectors.toMap(
                Employee::getDepartment,
                Function.identity(),
                BinaryOperator.maxBy(
                        Comparator.comparingInt(Employee::getSalary))));
```

Alternative with `groupingBy()`:

```java
Map<String, Employee> highestPaidByDepartment2 = employees.stream()
        .collect(Collectors.groupingBy(
                Employee::getDepartment,
                Collectors.collectingAndThen(
                        Collectors.maxBy(
                                Comparator.comparingInt(Employee::getSalary)),
                        Optional::get)));
```

Use `toMap()` for a direct one-winner-per-key result. Use `groupingBy()` when you need more downstream aggregation options.

</details>

<details>
<summary><strong>Problem 9 — Count duplicate elements and their frequencies</strong></summary>

```java
List<Integer> values = Arrays.asList(10, 40, 10, 30, 30, 20);

Map<Integer, Long> frequency = values.stream()
        .collect(Collectors.groupingBy(
                Function.identity(),
                Collectors.counting()));

System.out.println(frequency); // {20=1, 40=1, 10=2, 30=2}
```

Find only duplicated values:

```java
List<Integer> duplicates = frequency.entrySet().stream()
        .filter(entry -> entry.getValue() > 1)
        .map(Map.Entry::getKey)
        .collect(Collectors.toList());

// [10, 30] (map iteration order is not guaranteed for HashMap)
```

</details>

<details>
<summary><strong>Problem 10 — Find duplicate elements using a Set</strong></summary>

```java
Set<Integer> seen = new HashSet<>();

Set<Integer> duplicates = values.stream()
        .filter(n -> !seen.add(n))
        .collect(Collectors.toSet());
```

`Set.add()` returns `false` when the value is already present. This approach uses mutable state inside the lambda, so avoid it for parallel streams. Prefer a frequency collector when parallel safety and clarity matter.

</details>

<details>
<summary><strong>Problem 11 — Find the first non-repeating character</strong></summary>

```java
String input = "swiss";

Character firstUnique = input.chars()
        .mapToObj(ch -> (char) ch)
        .collect(Collectors.groupingBy(
                Function.identity(),
                LinkedHashMap::new,
                Collectors.counting()))
        .entrySet()
        .stream()
        .filter(entry -> entry.getValue() == 1)
        .map(Map.Entry::getKey)
        .findFirst()
        .orElse(null);

System.out.println(firstUnique); // w
```

`LinkedHashMap` preserves insertion order, allowing the first non-repeating character to be selected.

</details>

<details>
<summary><strong>Problem 12 — Reverse a String using Java 8 streams</strong></summary>

```java
String input = "Hello World";

String reversed = IntStream.range(0, input.length())
        .mapToObj(i -> String.valueOf(input.charAt(input.length() - 1 - i)))
        .collect(Collectors.joining());

System.out.println(reversed); // dlroW olleH
```

Simpler non-Stream alternative:

```java
String reversed2 = new StringBuilder(input).reverse().toString();
```

</details>

<details>
<summary><strong>Problem 13 — Reverse an array</strong></summary>

```java
int[] values = {333, 444, 5551, 4454, 11222};

int[] reversed = IntStream.range(0, values.length)
        .map(i -> values[values.length - 1 - i])
        .toArray();

System.out.println(Arrays.toString(reversed));
// [11222, 4454, 5551, 444, 333]
```

</details>

<details>
<summary><strong>Problem 14 — Find common, left-only, and right-only elements</strong></summary>

```java
Integer[] leftArray = {1, 5, 7, 3, 4, 5, 5};
Integer[] rightArray = {5, 6, 7, 2, 8, 0};

Set<Integer> leftSet = new LinkedHashSet<>(Arrays.asList(leftArray));
Set<Integer> rightSet = new LinkedHashSet<>(Arrays.asList(rightArray));

List<Integer> leftOnly = leftSet.stream()
        .filter(n -> !rightSet.contains(n))
        .collect(Collectors.toList());

List<Integer> rightOnly = rightSet.stream()
        .filter(n -> !leftSet.contains(n))
        .collect(Collectors.toList());

List<Integer> common = leftSet.stream()
        .filter(rightSet::contains)
        .collect(Collectors.toList());

System.out.println("Left only: " + leftOnly);   // [1, 3, 4]
System.out.println("Right only: " + rightOnly); // [6, 2, 8, 0]
System.out.println("Common: " + common);        // [5, 7]
```

Sets remove duplicates. `LinkedHashSet` preserves insertion order.

</details>

<details>
<summary><strong>Problem 15 — Find numbers whose digits are all the same</strong></summary>

```java
int[] input = {32, 323, 333, 444, 5551, 4454, 11222, 1, 121, 11, 12};

int[] output = Arrays.stream(input)
        .filter(number -> {
            String text = Integer.toString(number);
            return text.chars().allMatch(ch -> ch == text.charAt(0));
        })
        .toArray();

System.out.println(Arrays.toString(output)); // [333, 444, 1, 11]
```

</details>

<details>
<summary><strong>Problem 16 — Count occurrences of a substring</strong></summary>

```java
String source = "hello world, hello Yash";
String target = "hello";

int count = source.split(Pattern.quote(target), -1).length - 1;

System.out.println(count); // 2
```

`Pattern.quote()` treats special regex characters literally. The `-1` split limit preserves trailing empty strings.

</details>

<details>
<summary><strong>Problem 17 — Sort a Map by value, descending</strong></summary>

```java
Map<String, Integer> scores = new HashMap<>();
scores.put("A", 50);
scores.put("B", 90);
scores.put("C", 70);

Map<String, Integer> sorted = scores.entrySet().stream()
        .sorted(Map.Entry.comparingByValue(Comparator.reverseOrder()))
        .collect(Collectors.toMap(
                Map.Entry::getKey,
                Map.Entry::getValue,
                (a, b) -> a,
                LinkedHashMap::new));

System.out.println(sorted); // {B=90, C=70, A=50}
```

</details>

<details>
<summary><strong>Problem 18 — Transactions: top 3 customers by successful amount</strong></summary>

**Requirement:** Only `SUCCESS` transactions count. Group by customer, sum amount, sort totals descending, and return the top three customer IDs.

```java
enum TransactionStatus { SUCCESS, FAILED, PENDING }

class Transaction {
    private final String customerId;
    private final BigDecimal amount;
    private final TransactionStatus status;
    private final String paymentMode;

    Transaction(String customerId, BigDecimal amount,
                TransactionStatus status, String paymentMode) {
        this.customerId = customerId;
        this.amount = amount;
        this.status = status;
        this.paymentMode = paymentMode;
    }

    public String getCustomerId() { return customerId; }
    public BigDecimal getAmount() { return amount; }
    public TransactionStatus getStatus() { return status; }
    public String getPaymentMode() { return paymentMode; }
}

List<String> top3Customers = transactions.stream()
        .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
        .collect(Collectors.groupingBy(
                Transaction::getCustomerId,
                Collectors.reducing(
                        BigDecimal.ZERO,
                        Transaction::getAmount,
                        BigDecimal::add)))
        .entrySet()
        .stream()
        .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
        .limit(3)
        .map(Map.Entry::getKey)
        .collect(Collectors.toList());
```

**Important:** Filter `SUCCESS` before grouping. `BigDecimal` is preferred for financial amounts because binary floating-point types such as `double` cannot represent many decimal fractions exactly.

</details>

<details>
<summary><strong>Problem 19 — Transactions: highest successful transaction per payment mode</strong></summary>

```java
Map<String, Transaction> maxByPaymentMode = transactions.stream()
        .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
        .collect(Collectors.toMap(
                Transaction::getPaymentMode,
                Function.identity(),
                BinaryOperator.maxBy(
                        Comparator.comparing(Transaction::getAmount))));
```

The merge function resolves duplicate payment-mode keys by keeping the transaction with the higher amount.

</details>

<details>
<summary><strong>Problem 20 — Transactions: customers with more than five successful transactions</strong></summary>

```java
List<String> customersWithMoreThan5 = transactions.stream()
        .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
        .collect(Collectors.groupingBy(
                Transaction::getCustomerId,
                Collectors.counting()))
        .entrySet()
        .stream()
        .filter(entry -> entry.getValue() > 5)
        .map(Map.Entry::getKey)
        .sorted()
        .collect(Collectors.toList());
```

`counting()` returns `Long`. `> 5` means strictly more than five; exactly five must be excluded.

</details>

<details>
<summary><strong>Problem 21 — Find the latest date/time from ISO-8601 strings</strong></summary>

```java
List<String> timestamps = Arrays.asList(
        "2022-09-05T08:00:00Z",
        "2021-05-10T10:00:00Z",
        "2023-01-15T12:00:00Z");

Instant latest = timestamps.stream()
        .map(Instant::parse)
        .max(Comparator.naturalOrder())
        .orElseThrow(() -> new NoSuchElementException("No timestamps"));

System.out.println(latest);
```

Use `Instant` for UTC timestamps. Do not rely on lexicographical ordering for arbitrary date formats.

</details>

<details>
<summary><strong>Problem 22 — Convert a list of objects into a Map</strong></summary>

```java
Map<Integer, Employee> employeeById = employees.stream()
        .collect(Collectors.toMap(
                Employee::getId,
                Function.identity()));
```

If IDs can repeat, provide a merge function and decide which employee should be retained.

</details>

---

# 24. Interview Q&A — expandable answers

## A. Stream fundamentals

<details>
<summary><strong>Q1. What is a Stream in Java 8? Is it a data structure?</strong></summary>

A Stream is an abstraction for processing a sequence of elements from a source through a pipeline. It does not store data and does not normally modify its source.

</details>

<details>
<summary><strong>Q2. What is the difference between Collection and Stream?</strong></summary>

A Collection stores data and is generally reusable. A Stream processes data, is lazy for intermediate operations, is single-use, and can represent an unbounded sequence.

</details>

<details>
<summary><strong>Q3. What are the main components of a Stream?</strong></summary>

1. A source, such as a collection or array.
2. Zero or more intermediate operations.
3. One terminal operation that triggers execution and produces a result or side effect.

</details>

<details>
<summary><strong>Q4. What are intermediate and terminal operations?</strong></summary>

Intermediate operations such as `filter()`, `map()`, and `sorted()` return another Stream and are lazy. Terminal operations such as `collect()`, `forEach()`, `count()`, and `reduce()` trigger execution.

</details>

<details>
<summary><strong>Q5. What is lazy evaluation in Streams?</strong></summary>

Intermediate operations are not executed when declared. They execute when a terminal operation is invoked. This enables pipeline optimizations and short-circuiting.

</details>

<details>
<summary><strong>Q6. Can a Stream be reused?</strong></summary>

No. A Stream can be consumed only once. Reusing it after a terminal operation normally throws `IllegalStateException`. Create a new Stream from the source.

</details>

<details>
<summary><strong>Q7. What are stateless and stateful intermediate operations?</strong></summary>

Stateless operations such as `filter()` and `map()` process elements independently. Stateful operations such as `sorted()` and `distinct()` may need information about other elements. Stateful operations can be more expensive, particularly in parallel pipelines.

</details>

<details>
<summary><strong>Q8. What is a short-circuiting operation?</strong></summary>

An operation that may stop processing before consuming all elements. Examples include `findFirst()`, `findAny()`, `anyMatch()`, `allMatch()`, `noneMatch()`, and `limit()`.

</details>

## B. Stream operations

<details>
<summary><strong>Q9. What is the difference between map() and flatMap()?</strong></summary>

`map()` transforms each element into one value. `flatMap()` transforms each element into a Stream and flattens the resulting streams into one Stream. Use `flatMap()` for nested collections or splitting sentences into words.

</details>

<details>
<summary><strong>Q10. What is reduce()? Give an example.</strong></summary>

`reduce()` combines elements into one result using an associative accumulator.

```java
int sum = Stream.of(1, 2, 3, 4).reduce(0, Integer::sum); // 10
```

Without an identity value, `reduce()` returns an `Optional<T>` because the stream may be empty.

</details>

<details>
<summary><strong>Q11. What is the difference between map() and mapToInt()?</strong></summary>

`map()` returns an object Stream such as `Stream<Integer>`. `mapToInt()` returns `IntStream`, avoiding wrapper boxing and providing methods such as `sum()`, `average()`, and `summaryStatistics()`.

</details>

<details>
<summary><strong>Q12. What does boxed() do?</strong></summary>

It converts a primitive stream such as `IntStream` into an object stream such as `Stream<Integer>`. This is useful before collecting primitive values into a `List<Integer>`.

</details>

<details>
<summary><strong>Q13. What is the difference between findFirst() and findAny()?</strong></summary>

`findFirst()` returns the first element in encounter order. `findAny()` may return any element and can be useful in parallel streams when order is not important. Both return `Optional<T>`.

</details>

<details>
<summary><strong>Q14. What is the difference between peek() and forEach()?</strong></summary>

`peek()` is an intermediate operation that returns a Stream and is mainly useful for debugging. `forEach()` is terminal, returns `void`, and consumes the Stream.

</details>

<details>
<summary><strong>Q15. What is the difference between forEach() and forEachOrdered()?</strong></summary>

For parallel streams, `forEach()` does not guarantee encounter order. `forEachOrdered()` respects encounter order, potentially reducing parallel performance. In a sequential stream, they normally behave the same.

</details>

<details>
<summary><strong>Q16. Can count() skip map() or peek() execution?</strong></summary>

Yes. If the source size is known and intermediate operations do not change the element count, the implementation may calculate the count without executing those operations. Never use `map()` or `peek()` for required side effects.

</details>

## C. Collectors and grouping

<details>
<summary><strong>Q17. How does groupingBy() work? How is it different from partitioningBy()?</strong></summary>

`groupingBy()` groups elements by a classifier and can produce many keys. `partitioningBy()` splits elements into two groups based on a predicate and returns a `Map<Boolean, ...>`.

</details>

<details>
<summary><strong>Q18. What happens if Collectors.toMap() receives duplicate keys?</strong></summary>

The two-argument `toMap()` throws `IllegalStateException` when keys collide. Provide a merge function, for example:

```java
.collect(Collectors.toMap(
        Employee::getDepartment,
        Employee::getName,
        (oldValue, newValue) -> oldValue));
```

</details>

<details>
<summary><strong>Q19. What is the difference between Collectors.toList() and Stream.toList()?</strong></summary>

`Collectors.toList()` is available since Java 8 and makes no guarantee about the list's mutability or implementation. `Stream.toList()` was introduced in Java 16 and returns an unmodifiable list. For a guaranteed mutable `ArrayList`, use `Collectors.toCollection(ArrayList::new)`.

</details>

<details>
<summary><strong>Q20. How do you count the frequency of elements?</strong></summary>

```java
Map<String, Long> frequency = words.stream()
        .collect(Collectors.groupingBy(
                Function.identity(),
                Collectors.counting()));
```

`Collectors.counting()` returns `Long`.

</details>

<details>
<summary><strong>Q21. How do you find the Nth-highest salary using Streams?</strong></summary>

```java
Optional<Integer> nthHighest = employees.stream()
        .map(Employee::getSalary)
        .distinct()
        .sorted(Comparator.reverseOrder())
        .skip(n - 1)
        .findFirst();
```

Use `distinct()` when the requirement is Nth-highest distinct salary.

</details>

<details>
<summary><strong>Q22. How do you find the highest-paid employee per department?</strong></summary>

Use `toMap()` with a merge function such as `BinaryOperator.maxBy()`, or `groupingBy()` with downstream `maxBy()` and `collectingAndThen()`.

</details>

<details>
<summary><strong>Q23. How do you sort a Map by value using Streams?</strong></summary>

Sort `entrySet().stream()` and collect into `LinkedHashMap` to preserve the sorted encounter order.

```java
Map<K, V> result = map.entrySet().stream()
        .sorted(Map.Entry.comparingByValue())
        .collect(Collectors.toMap(
                Map.Entry::getKey,
                Map.Entry::getValue,
                (a, b) -> a,
                LinkedHashMap::new));
```

</details>

<details>
<summary><strong>Q24. How do you find duplicate elements in a list?</strong></summary>

A `Set.add()` approach can detect repeats, but it uses mutable state in the lambda. A frequency map is usually clearer and safer for parallel processing:

```java
List<Integer> duplicates = numbers.stream()
        .collect(Collectors.groupingBy(
                Function.identity(), Collectors.counting()))
        .entrySet().stream()
        .filter(e -> e.getValue() > 1)
        .map(Map.Entry::getKey)
        .collect(Collectors.toList());
```

</details>

<details>
<summary><strong>Q25. How do you find the first non-repeating character?</strong></summary>

Collect character frequencies into a `LinkedHashMap`, filter entries with count one, and call `findFirst()`. `LinkedHashMap` preserves the original character encounter order.

</details>

## D. Practical and advanced Stream questions

<details>
<summary><strong>Q26. Why filter before groupingBy() in transaction problems?</strong></summary>

Filter first so failed and pending transactions do not enter the aggregation. This avoids incorrect totals/counts and reduces the amount of data being grouped.

</details>

<details>
<summary><strong>Q27. toMap() with BinaryOperator.maxBy() vs groupingBy() with maxBy(): which should you choose?</strong></summary>

`toMap()` with `BinaryOperator.maxBy()` directly produces `Map<K,T>` and is concise when selecting one winner per key. `groupingBy()` with downstream collectors is more composable when additional aggregation is needed.

</details>

<details>
<summary><strong>Q28. Why does entry.getValue() > 5 work when counting() returns Long?</strong></summary>

`Collectors.counting()` returns a `Long`. Java automatically unboxes it to `long` for the numeric comparison. Use `> 5` for strictly more than five and `>= 5` for at least five.

</details>

<details>
<summary><strong>Q29. Why should Double not be used for financial amounts?</strong></summary>

`double` is binary floating point and cannot represent many decimal fractions exactly. Use `BigDecimal` for financial calculations and define the required scale and rounding policy.

</details>

<details>
<summary><strong>Q30. What is a parallel Stream? When should you avoid it?</strong></summary>

A parallel Stream splits work across threads, usually using the common ForkJoinPool. Avoid it for small collections, blocking I/O, shared mutable state, strict ordering requirements, or tasks that cannot be split efficiently.

</details>

<details>
<summary><strong>Q31. How do you control the thread count of a parallel Stream?</strong></summary>

The common pool parallelism can be configured globally before the pool is initialized. For task-specific isolation, submit the parallel work through a dedicated `ForkJoinPool`. Consider the impact on the whole application before changing global settings.

</details>

<details>
<summary><strong>Q32. What requirements should Stream lambdas satisfy?</strong></summary>

They should be non-interfering (not modify the source) and stateless (not depend on mutable state). Reduction functions should be associative so results remain correct when execution is partitioned or parallelized.

</details>

<details>
<summary><strong>Q33. What is Optional and how does it relate to Streams?</strong></summary>

`Optional<T>` represents a possibly absent value. Stream operations such as `findFirst()`, `findAny()`, `min()`, `max()`, and one-argument `reduce()` return Optional. Use `orElse()`, `orElseGet()`, `orElseThrow()`, `ifPresent()`, and `map()` rather than blindly calling `get()`.

</details>

<details>
<summary><strong>Q34. What is the difference between Arrays.asList(int[]) and Arrays.asList(Integer...)?</strong></summary>

`int[]` is one object, so `Arrays.asList(intArray)` produces a list containing that one array. Use `Arrays.stream(intArray).boxed()` to obtain a `Stream<Integer>` and then collect it.

</details>

<details>
<summary><strong>Q35. Can we modify the source collection during Stream processing?</strong></summary>

Do not structurally modify the source while it is being traversed. This violates the non-interference requirement and may cause `ConcurrentModificationException` or unpredictable behavior. Collect into a separate result collection.

</details>

<details>
<summary><strong>Q36. How do you handle checked exceptions inside lambdas?</strong></summary>

Standard functional interfaces such as `Function` do not declare checked exceptions. Handle the exception inside the lambda, wrap it in an unchecked exception, or use a custom functional interface designed for checked exceptions.

</details>

<details>
<summary><strong>Q37. Why can the Stream API be slower than a for-loop?</strong></summary>

Stream creation, lambda invocation, boxing, and pipeline overhead can be more expensive for tiny collections or tight loops. Streams improve readability and composability; primitive streams can reduce boxing overhead. Benchmark performance-critical code.

</details>

<details>
<summary><strong>Q38. What are the null-handling differences between HashMap, ConcurrentHashMap, and Hashtable?</strong></summary>

`HashMap` allows one null key and multiple null values. `ConcurrentHashMap` and `Hashtable` reject null keys and values. `ConcurrentHashMap` is designed for concurrent access; `Hashtable` is a legacy synchronized collection.

</details>

<details>
<summary><strong>Q39. Which Stream API methods were added after Java 8?</strong></summary>

Examples:

- Java 9: `takeWhile()`, `dropWhile()`, three-argument `Stream.iterate()`, `ofNullable()`.
- Java 16: `Stream.toList()` and `mapMulti()`.

Always check the target JDK before using these methods.

</details>

<details>
<summary><strong>Q40. How do you join strings with a delimiter?</strong></summary>

```java
String result = Stream.of("java", "stream", "api")
        .collect(Collectors.joining(" | "));

// java | stream | api
```

</details>

<details>
<summary><strong>Q41. How do you get distinct objects by a property such as name?</strong></summary>

```java
List<Employee> uniqueByName = new ArrayList<>(
        employees.stream()
                .collect(Collectors.toMap(
                        Employee::getName,
                        Function.identity(),
                        (first, second) -> first,
                        LinkedHashMap::new))
                .values());
```

This retains the first employee for each name and preserves first-seen key order. Use a unique identifier if names can collide but must not be merged.

</details>

<details>
<summary><strong>Q42. What is a Java record, and why is it used in Stream examples?</strong></summary>

A record is a compact data-carrier class introduced in Java 16. The compiler generates the canonical constructor, accessors, `equals()`, `hashCode()`, and `toString()`. In Java 8 examples, use a regular class with getters instead.

</details>

---

# 25. Adjacent Java interview topic: volatile and atomicity

> This is a concurrency topic, not a Stream API feature. It is included because it is another interview example discussed alongside the Stream questions.

## 25.1 `volatile` guarantees visibility, not atomicity

```java
public class VolatileDemo {

    private static volatile int count = 0;

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(VolatileDemo::increment);
        Thread t2 = new Thread(VolatileDemo::increment);

        t1.start();
        t2.start();

        t1.join();
        t2.join();

        System.out.println("Final Count: " + count);
    }

    private static void increment() {
        for (int i = 0; i < 100_000; i++) {
            count++;
        }
    }
}
```

Expected logical total: `200000`. Actual result may be lower because `count++` is not atomic.

`count++` is a compound read-modify-write operation:

1. Read `count`.
2. Add one.
3. Write the new value.

Two threads can read the same old value and overwrite each other's update. This is a race condition (lost update).

## 25.2 Use AtomicInteger

```java
import java.util.concurrent.atomic.AtomicInteger;

public class AtomicIntegerDemo {

    private static final AtomicInteger count = new AtomicInteger(0);

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(AtomicIntegerDemo::increment);
        Thread t2 = new Thread(AtomicIntegerDemo::increment);

        t1.start();
        t2.start();

        t1.join();
        t2.join();

        System.out.println("Final Count: " + count.get()); // 200000
    }

    private static void increment() {
        for (int i = 0; i < 100_000; i++) {
            count.incrementAndGet();
        }
    }
}
```

`incrementAndGet()` performs an atomic increment. Atomic classes commonly use compare-and-set (CAS) mechanisms.

## 25.3 `volatile` vs `AtomicInteger` vs `synchronized`

<table>
<tr><th>`volatile`</th><th>`AtomicInteger`</th><th>`synchronized`</th></tr>
<tr><td>Visibility and ordering guarantees.</td><td>Atomic operations plus visibility.</td><td>Mutual exclusion and visibility.</td></tr>
<tr><td>Does not make `count++` atomic.</td><td>`incrementAndGet()` is atomic.</td><td>Compound operation is protected when performed under the same lock.</td></tr>
<tr><td>No mutual exclusion.</td><td>Lock-free atomic update mechanisms for supported operations.</td><td>Uses monitor locking.</td></tr>
</table>

**Interview summary:**

- `volatile` → visibility and ordering, not compound-operation atomicity.
- `AtomicInteger` → atomic counter updates.
- `synchronized` → mutual exclusion and visibility for a critical section.

---

# 26. Quick revision checklist

- [ ] Explain functional interface and SAM.
- [ ] Explain `Predicate`, `Function`, `Consumer`, `Supplier`, `BiFunction`, `UnaryOperator`, and `BinaryOperator`.
- [ ] Write lambda expressions and method references.
- [ ] Explain default/static interface methods and conflict resolution.
- [ ] Explain Stream source, intermediate operations, terminal operation.
- [ ] Explain lazy evaluation and the `count()` optimization trap.
- [ ] Explain single-use streams and short-circuiting.
- [ ] Create streams from collections, arrays, values, ranges, and generators.
- [ ] Compare `map()` and `flatMap()`.
- [ ] Convert between primitive arrays, primitive streams, and wrapper lists.
- [ ] Use `reduce()`, `min()`, `max()`, and match/find operations.
- [ ] Use `groupingBy()`, `partitioningBy()`, `mapping()`, and `counting()`.
- [ ] Handle duplicate keys with `toMap()` merge functions.
- [ ] Explain `Stream.toList()` vs `Collectors.toList()` vs `toCollection(ArrayList::new)`.
- [ ] Sort objects and maps with `Comparator` and preserve order with `LinkedHashMap`.
- [ ] Explain Optional and safe fallback methods.
- [ ] Explain parallel stream limitations.
- [ ] Solve employee, array, string, frequency, and transaction problems.
- [ ] Explain `volatile` visibility vs atomicity.

---

## Version compatibility quick reference

| API / feature | Java version |
|---|---:|
| Lambda expressions, functional interfaces, method references | Java 8 |
| Stream API, `Optional`, `java.time`, `StringJoiner` | Java 8 |
| `takeWhile()`, `dropWhile()`, three-argument `iterate()`, `ofNullable()` | Java 9 |
| `Collectors.toUnmodifiableList()` and related collectors | Java 10 |
| `Stream.toList()` | Java 16 |
| Records | Java 16 |
| `mapMulti()` | Java 16 |

> **Final interview tip:** Clarify the exact requirement before coding: “second-highest distinct value” is different from “second element after sorting”; “top N employees” is different from “top N distinct salary values”; and “more than five” is different from “at least five.”
