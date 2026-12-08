# Java Streams

> **One-line definition:** A **Stream** is a sequence of elements from a source (collection, array, generator) that supports **declarative, pipelined** operations (`filter`, `map`, `reduce`...) without modifying the source.

---

## 1. What is a Stream?

A Stream (`java.util.stream.Stream<T>`, since **Java 8**) lets you process data **declaratively**: you say *what* you want, not *how* to loop.

**Key characteristics**

| Property | Meaning |
|---|---|
| **Not a data structure** | It does not store elements; it carries them from a source through a pipeline |
| **Does not modify the source** | Operations produce a new result; the original list/array is unchanged |
| **Lazy** | Intermediate operations do nothing until a terminal operation runs |
| **Single use** | A stream can be consumed only once (reuse throws `IllegalStateException`) |
| **Possibly infinite** | `Stream.iterate()` / `Stream.generate()` can be unbounded (use `limit`) |
| **Easily parallel** | `.parallel()` splits the work across threads |

**Collection vs Stream**

| | Collection | Stream |
|---|---|---|
| Purpose | Stores data | Computes/processes data |
| Evaluation | Eager | Lazy |
| Reusable | Yes | No (one traversal) |
| Iteration | External (`for` loop) | Internal (library iterates) |
| Size | Finite | Can be infinite |

**Basic example**

```java
List<String> names = List.of("Ann", "Bob", "Cy", "Dee");

List<String> longNames = names.stream()          // source
    .filter(n -> n.length() > 2)                 // intermediate
    .map(String::toUpperCase)                    // intermediate
    .collect(Collectors.toList());               // terminal
// -> ["ANN", "BOB", "DEE"]
```

---

## 2. Stream Pipeline & Lazy Evaluation

Every stream pipeline has **three parts**:

```
 SOURCE  ->  INTERMEDIATE OPS (0..n)  ->  TERMINAL OP (exactly 1)
 list        filter, map, sorted...       collect, forEach, count...
```

| Part | Returns | Runs when? |
|---|---|---|
| Source | `Stream<T>` | - |
| Intermediate | another `Stream` | **Lazily**, only when a terminal op is invoked |
| Terminal | a result / `void` | Triggers the whole pipeline |

### Lazy evaluation proof

```java
Stream<String> s = Stream.of("a", "b", "c")
    .peek(x -> System.out.println("peek: " + x)); // nothing printed yet!

System.out.println("before terminal");
s.count();   // NOW the pipeline runs (note: on Java 9+ count() may skip peek for sized sources)
```

### Elements flow one-by-one (vertical processing)

```java
Stream.of("one", "two", "three")
    .filter(s -> { System.out.println("filter: " + s); return s.length() > 3; })
    .map(s -> { System.out.println("map: " + s); return s.toUpperCase(); })
    .forEach(s -> System.out.println("forEach: " + s));
// filter: one
// filter: two
// filter: three
// map: three
// forEach: THREE
```

Each element travels through the **entire pipeline** before the next element starts (not stage by stage).

### Short-circuiting

Operations like `limit`, `findFirst`, `anyMatch` can stop early, even on infinite streams.

### Reuse error

```java
Stream<Integer> st = Stream.of(1, 2, 3);
st.forEach(System.out::println);
st.forEach(System.out::println); // IllegalStateException: stream has already been operated upon or closed
```

---

## 3. Creating Streams

```java
// From a Collection
List<Integer> list = List.of(1, 2, 3);
Stream<Integer> s1 = list.stream();

// From an Array
String[] arr = {"a", "b", "c"};
Stream<String> s2 = Arrays.stream(arr);

// From values
Stream<String> s3 = Stream.of("x", "y", "z");

// Primitive range
IntStream s4 = IntStream.range(0, 5);        // 0,1,2,3,4
IntStream s5 = IntStream.rangeClosed(1, 5);  // 1,2,3,4,5

// Infinite streams (ALWAYS limit)
Stream<Integer> s6 = Stream.iterate(0, n -> n + 2).limit(5);       // 0,2,4,6,8
Stream<Double>  s7 = Stream.generate(Math::random).limit(3);

// Java 9+ iterate with predicate
Stream<Integer> s8 = Stream.iterate(1, n -> n <= 100, n -> n * 2); // 1,2,4,...,64

// From a String's chars
IntStream s9 = "hello".chars();

// From a Map (via entrySet / values / keySet)
Map<String, Integer> m = Map.of("a", 1, "b", 2);
Stream<Map.Entry<String, Integer>> s10 = m.entrySet().stream();

// Empty stream
Stream<String> s11 = Stream.empty();
```

---

## 4. Intermediate Operations

They return a new `Stream` and are **lazy**. They are either **stateless** (`filter`, `map`) or **stateful** (`sorted`, `distinct`; these need to see more elements).

| Operation | Purpose | Example |
|---|---|---|
| `filter(Predicate)` | Keep elements matching condition | `.filter(n -> n > 5)` |
| `map(Function)` | Transform each element 1:1 | `.map(String::length)` |
| `flatMap(Function)` | Transform each element to a stream and flatten | `.flatMap(List::stream)` |
| `distinct()` | Remove duplicates (uses `equals`/`hashCode`) | `.distinct()` |
| `sorted()` / `sorted(Comparator)` | Sort | `.sorted(Comparator.reverseOrder())` |
| `limit(n)` | First n elements | `.limit(3)` |
| `skip(n)` | Discard first n elements | `.skip(2)` |
| `peek(Consumer)` | Look at elements (debugging) | `.peek(System.out::println)` |
| `mapToInt/Long/Double` | Convert to primitive stream | `.mapToInt(Integer::intValue)` |
| `boxed()` | Primitive stream to object stream | `IntStream -> Stream<Integer>` |
| `takeWhile(Predicate)` (Java 9) | Take while condition is true, then stop | `.takeWhile(n -> n < 5)` |
| `dropWhile(Predicate)` (Java 9) | Drop while condition is true, then take rest | `.dropWhile(n -> n < 5)` |

```java
List<Integer> nums = List.of(5, 3, 8, 3, 1, 9, 8);

nums.stream().filter(n -> n > 3).toList();                    // [5, 8, 9, 8]
nums.stream().map(n -> n * n).toList();                       // [25, 9, 64, 9, 1, 81, 64]
nums.stream().distinct().toList();                            // [5, 3, 8, 1, 9]
nums.stream().sorted().toList();                              // [1, 3, 3, 5, 8, 8, 9]
nums.stream().sorted(Comparator.reverseOrder()).toList();     // [9, 8, 8, 5, 3, 3, 1]
nums.stream().skip(2).limit(3).toList();                      // [8, 3, 1]

List.of(1, 2, 3, 10, 4).stream().takeWhile(n -> n < 5).toList(); // [1, 2, 3]
List.of(1, 2, 3, 10, 4).stream().dropWhile(n -> n < 5).toList(); // [10, 4]
```

> **Tip:** `peek()` is meant for debugging. Don't use it for business logic, since it may be skipped by optimizations.

---

## 5. Terminal Operations

They **trigger** the pipeline and **close** the stream.

| Operation | Returns | Short-circuit? | Notes |
|---|---|---|---|
| `forEach(Consumer)` | `void` | No | Order not guaranteed in parallel (use `forEachOrdered`) |
| `collect(Collector)` | Result container | No | Most flexible |
| `toList()` (Java 16+) | Unmodifiable `List` | No | Java 8: `collect(Collectors.toList())` |
| `toArray()` | `Object[]` / typed array | No | `toArray(String[]::new)` |
| `reduce(...)` | `T` / `Optional<T>` | No | Combine all elements into one |
| `count()` | `long` | No | |
| `min(Comparator)` / `max(Comparator)` | `Optional<T>` | No | |
| `anyMatch` / `allMatch` / `noneMatch` | `boolean` | **Yes** | |
| `findFirst()` / `findAny()` | `Optional<T>` | **Yes** | `findAny` is faster in parallel |

```java
List<Integer> nums = List.of(4, 7, 2, 9);

int sum = nums.stream().reduce(0, Integer::sum);                       // 22
Optional<Integer> max = nums.stream().max(Integer::compare);           // Optional[9]
long count = nums.stream().filter(n -> n > 3).count();                 // 3
boolean any = nums.stream().anyMatch(n -> n > 8);                      // true
boolean all = nums.stream().allMatch(n -> n > 1);                      // true
boolean none = nums.stream().noneMatch(n -> n < 0);                    // true
int first = nums.stream().findFirst().orElse(-1);                      // 4
```

### `reduce()` in detail

```java
// 1) identity + accumulator -> returns T
int product = Stream.of(1, 2, 3, 4).reduce(1, (a, b) -> a * b);   // 24

// 2) accumulator only -> returns Optional<T> (stream may be empty)
Optional<Integer> total = Stream.of(1, 2, 3).reduce(Integer::sum); // Optional[6]

// 3) identity + accumulator + combiner (for parallel / type change)
int totalLen = Stream.of("a", "bb", "ccc")
    .reduce(0, (acc, s) -> acc + s.length(), Integer::sum);        // 6
```

---

## 6. map() vs flatMap()

| | `map()` | `flatMap()` |
|---|---|---|
| Mapping | **One-to-One** | **One-to-Many + Flatten** |
| Signature | `Stream<T> -> Stream<R>` | `Stream<List<T>> -> Stream<T>` |
| Function returns | A value | A **Stream** |
| Output size | Same as input | Can differ |

```java
List<List<String>> data = List.of(
    List.of("A", "B"),
    List.of("C", "D")
);

// map() keeps nesting: Stream<List<String>>
List<List<String>> mapped = data.stream()
    .map(list -> list)
    .toList();
// [[A, B], [C, D]]   (size 2)

// flatMap() flattens: Stream<String>
List<String> flatMapped = data.stream()
    .flatMap(List::stream)      // arrays -> Arrays::stream, values -> Stream::of
    .toList();
// [A, B, C, D]       (size 4)
```

### Example: words from sentences

```java
List<String> sentences = List.of("hello world", "java streams");

List<String> words = sentences.stream()
    .flatMap(s -> Arrays.stream(s.split(" ")))
    .toList();
// [hello, world, java, streams]
```

### Example: all / even / odd from `List<List<Integer>>`

```java
List<List<Integer>> oddEvenCollection = Arrays.asList(
    Arrays.asList(12, 5, 6, 8, 9, 10, 14, 6, 7),
    Arrays.asList(2, 3, 5, 7, 8, 9)
);
List<Integer> allNumbers = oddEvenCollection.stream()
    .flatMap(List::stream)
    .distinct()
    .sorted()
    .collect(Collectors.toList());   // [2, 3, 5, 6, 7, 8, 9, 10, 12, 14]

List<Integer> even = allNumbers.stream().filter(n -> n % 2 == 0).toList(); // [2, 6, 8, 10, 12, 14]
List<Integer> odd  = allNumbers.stream().filter(n -> n % 2 != 0).toList(); // [3, 5, 7, 9]
```

### Example: iterate `Map<String, List<String>>` values

```java
Map<String, List<String>> map = new HashMap<>();
map.put("key1", Arrays.asList("a", "b", "c"));
map.put("key2", Arrays.asList("d", "e", "f", "g"));

List<String> flattened = map.values().stream()
    .flatMap(List::stream)
    .collect(Collectors.toList());

map.values().stream()
    .flatMap(List::stream)
    .forEach(e -> System.out.println("List Value: " + e));
```

### Example: `map` for object-to-field

```java
record Student(String name, int marks) {}

List<Student> students = List.of(
    new Student("A", 34), new Student("AB", 35),
    new Student("C", 33), new Student("Z", 74));

List<String> names = students.stream()
    .filter(s -> s.marks() < 35)
    .map(Student::name)              // Student -> String
    .collect(Collectors.toList());   // [A, C]
```

---

## 7. Primitive Streams & Conversions

Java has `IntStream`, `LongStream`, `DoubleStream` to avoid boxing overhead and to get extra methods (`sum()`, `average()`, `range()`, `summaryStatistics()`).

| From | To | Method |
|---|---|---|
| `Stream<Integer>` | `IntStream` | `mapToInt(Integer::intValue)` |
| `IntStream` | `Stream<Integer>` | `boxed()` |
| `IntStream` | `Stream<R>` | `mapToObj(...)` |
| `int[]` | `IntStream` | `Arrays.stream(arr)` |

### `int[]` to `List<Integer>`

```java
int[] pre = {1, 2, 3, 4, 5};

List<Integer> list = Arrays.stream(pre)  // Source: IntStream
    .boxed()                             // int -> Integer (Stream<Integer>)
    .toList();                           // Terminal (Java 8: collect(Collectors.toList()))
```

### `List<Integer>` to `int[]`

```java
int[] backToArray = list.stream()        // Stream<Integer>
    .mapToInt(Integer::intValue)         // unbox -> IntStream
    .toArray();                          // allocate int[]
```

### `Arrays.asList` pitfall with primitive arrays

```java
int[] intArr = {1, 2, 3, 4};

List<int[]>   wrong1 = Arrays.asList(intArr);                  // List of ONE int[] -> [[I@7852e922]
List<Integer> right  = Arrays.asList(1, 2, 3, 4);              // [1, 2, 3, 4]
List<String>  wrong2 = Arrays.asList(intArr.toString());       // [[I@7852e922]

// Correct way for int[]:
List<Integer> ok = Arrays.stream(intArr).boxed().collect(Collectors.toList());
```

> `Arrays.asList(T... a)` needs an **object** array. A primitive `int[]` is treated as a single object, so you get `List<int[]>`.

### Summary statistics

```java
IntSummaryStatistics stats = IntStream.of(4, 8, 15, 16, 23, 42).summaryStatistics();
System.out.println(stats.getMin() + " " + stats.getMax() + " " + stats.getAverage() + " " + stats.getSum());
// 4 42 18.0 108
```

### Collections basics (related)

```java
ArrayList<Integer> al = new ArrayList<>(); // Generics: type argument
al.add(10);
al.add(30);
al.add(1, 20);        // add(index, element) -> [10, 20, 30]
```

---

## 8. Collectors

`Collectors` is a utility class that provides ready-made reducers for `collect()`.

| Collector | Result | Example |
|---|---|---|
| `toList()` | `List<T>` | `collect(Collectors.toList())` |
| `toSet()` | `Set<T>` | `collect(Collectors.toSet())` |
| `toMap(k, v)` | `Map<K,V>` | Throws on duplicate keys! |
| `joining(sep)` | `String` | `Collectors.joining(", ")` |
| `counting()` | `Long` | Used with `groupingBy` |
| `summingInt/summingDouble` | number | `summingDouble(Transaction::amount)` |
| `averagingInt` | `Double` | `averagingInt(Employee::salary)` |
| `maxBy(cmp)` / `minBy(cmp)` | `Optional<T>` | Best element per group |
| `groupingBy(f)` | `Map<K, List<T>>` | Group like SQL `GROUP BY` |
| `partitioningBy(pred)` | `Map<Boolean, List<T>>` | Splits into true/false |
| `mapping(f, downstream)` | - | Transform inside a group |
| `collectingAndThen(c, f)` | - | Post-process the result |

```java
record Employee(int id, String name, String department, Integer salary) {}

List<Employee> employees = List.of(
    new Employee(1, "Steve",  "Management",  150000),
    new Employee(2, "John",   "Engineering", 120000),
    new Employee(3, "David",  "Engineering", 120000),
    new Employee(4, "Sarah",  "Engineering",  95000),
    new Employee(5, "Peter",  "Sales",        70000),
    new Employee(6, "Emma",   "Sales",        85000),
    new Employee(7, "Olivia", "HR",           60000)
);
```

### groupingBy

```java
// Department -> employees
Map<String, List<Employee>> byDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::department));

// Department -> count
Map<String, Long> countByDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::department, Collectors.counting()));

// Department -> names only
Map<String, List<String>> namesByDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::department,
             Collectors.mapping(Employee::name, Collectors.toList())));

// Department -> average salary
Map<String, Double> avgSalary = employees.stream()
    .collect(Collectors.groupingBy(Employee::department,
             Collectors.averagingInt(Employee::salary)));
```

### groupingBy: 3 arguments (classifier, map factory, downstream)

```java
Map<String, Long> sortedCount = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::department,   // 1) classifier (the key)
        TreeMap::new,           // 2) map factory (controls Map type / ordering)
        Collectors.counting())); // 3) downstream collector (what to do per group)
```

### partitioningBy

```java
Map<Boolean, List<Employee>> highLow = employees.stream()
    .collect(Collectors.partitioningBy(e -> e.salary() > 90000));
// {false=[Peter, Emma, Olivia], true=[Steve, John, David, Sarah]}
```

### toMap and duplicate keys

```java
// Throws IllegalStateException: Duplicate key if two elements share a key
Map<String, String> bad = employees.stream()
    .collect(Collectors.toMap(Employee::department, Employee::name)); // duplicate "Engineering"!

// Merge function resolves duplicates; the 4th arg picks the Map type
Map<String, Integer> deptTotal = employees.stream()
    .collect(Collectors.toMap(
        Employee::department,
        Employee::salary,
        Integer::sum,           // merge function
        LinkedHashMap::new));   // map supplier (preserves order)
```

### Max per group: two ways (very common interview question)

Goal: **highest-paid employee in each department** as `Map<String, Employee>`.

```java
// Way 1: toMap + BinaryOperator.maxBy  (merge function picks the larger on a key clash)
Map<String, Employee> topByDept = employees.stream()
    .collect(Collectors.toMap(
        Employee::department,                                              // key
        Function.identity(),                                               // value = the employee
        BinaryOperator.maxBy(Comparator.comparingInt(Employee::salary)))); // clash -> keep higher salary

// Way 2: groupingBy + maxBy + unwrap the Optional
Map<String, Employee> topByDept2 = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::department,
        Collectors.collectingAndThen(
            Collectors.maxBy(Comparator.comparingInt(Employee::salary)), // Optional<Employee>
            Optional::get)));                                            // safe: a group is never empty
```

| | `toMap` + `BinaryOperator.maxBy` | `groupingBy` + `maxBy` |
|---|---|---|
| Result value type | `Employee` directly | `Optional<Employee>` (unwrap with `collectingAndThen`) |
| Reads like | "merge duplicates" | "group, then reduce each group" |
| Best when | one value per key, simple pick | you need other downstream collectors (count, sum, mapping) |

> `Optional.get()` is safe inside `collectingAndThen` because `groupingBy` never creates an empty group.

### joining

```java
String csv = Stream.of("a", "b", "c").collect(Collectors.joining(", ", "[", "]")); // [a, b, c]
```

### Frequency count (very common!)

```java
List<Integer> nums = Arrays.asList(1,3,4,6,7,2,3,4,5,1,3,2,7,8,3,9,0,1,1,4);

Map<Integer, Long> freq = nums.stream()
    .collect(Collectors.groupingBy(Function.identity(), TreeMap::new, Collectors.counting()));
// {0=1, 1=4, 2=2, 3=4, 4=3, 5=1, 6=1, 7=2, 8=1, 9=1}

// Alternative using toMap:
Map<Integer, Long> freq2 = nums.stream()
    .collect(Collectors.toMap(Function.identity(), v -> 1L, Long::sum, TreeMap::new));
```

---

## 9. Sorting a Map

```java
// Direct sort by key
SortedMap<String, Object> sorted = new TreeMap<>();
```

```java
Map<Integer, String> map = new HashMap<>();
map.put(10, "y"); map.put(5, "c"); map.put(50, "a");
map.put(4, "s");  map.put(7, "z"); map.put(1, "y");
```

**Sort a list of entries**

```java
List<Map.Entry<Integer, String>> list = new LinkedList<>(map.entrySet());
list.sort(Map.Entry.comparingByValue());   // by value
list.sort(Map.Entry.comparingByKey());     // by key
```

**Sort and collect back into a Map (use `LinkedHashMap` to keep order)**

```java
Map<Integer, String> result = map.entrySet().stream()
    .sorted(Map.Entry.comparingByValue(Comparator.reverseOrder())) // or comparingByKey()
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        Map.Entry::getValue,
        (oldV, newV) -> oldV,        // merge function (needed to pass the 4th arg)
        LinkedHashMap::new));        // preserves sorted order
```

> A plain `HashMap` does **not** keep sorted order. Always collect into `LinkedHashMap` (or use `TreeMap` for key-sort).

**Type witness gotcha:** chaining `.reversed()` after `comparingByValue()` loses type inference, so write the generics explicitly:

```java
.sorted(Map.Entry.<String, Double>comparingByValue().reversed())
// or avoid it entirely:
.sorted(Map.Entry.comparingByValue(Comparator.reverseOrder()))
```

---

## 10. Parallel Streams

`parallel()` splits the source and processes parts on multiple threads from the **common ForkJoinPool**.

```java
List<Integer> big = IntStream.rangeClosed(1, 1_000_000).boxed().toList();
long sum = big.parallelStream().mapToLong(Integer::longValue).sum();
```

**When to use**

| Good | Bad |
|---|---|
| Large data, CPU-heavy, independent tasks | Small data (thread overhead > gain) |
| Stateless, non-interfering operations | Shared mutable state, ordered output, I/O-bound work |
| Splittable sources (`ArrayList`, arrays, `range`) | Poorly splittable sources (`LinkedList`, `Stream.iterate`) |

### Control common pool size (global, affects ALL parallel streams)

```java
System.setProperty("java.util.concurrent.ForkJoinPool.common.parallelism", "2");
```

```java
public class Main {
    public static void main(String[] args) {
        System.setProperty("java.util.concurrent.ForkJoinPool.common.parallelism", "2");

        java.util.Set<String> threadNames = java.util.stream.Stream.iterate(0, n -> n + 1)
            .parallel()
            .limit(1000)
            .map(i -> Thread.currentThread().getName())
            .collect(java.util.stream.Collectors.toSet());

        System.out.println("threadNames:" + threadNames);
        // [ForkJoinPool.commonPool-worker-1, ForkJoinPool.commonPool-worker-2, main]
    }
}
```

> Set the property **before** the common pool is first used. Very large limits (e.g., 1 billion) can cause `OutOfMemoryError`.

### Custom thread pool for one specific task

```java
import java.util.Set;
import java.util.concurrent.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        ForkJoinPool pool = null;
        try {
            pool = new ForkJoinPool(8);
            Set<String> names = CompletableFuture.supplyAsync(() ->
                Stream.iterate(0, n -> n + 1)
                    .parallel()
                    .limit(100)
                    .map(i -> Thread.currentThread().getName())
                    .collect(Collectors.toSet()),
                pool                      // dedicated pool as executor
            ).join();                     // wait for result
            System.out.println("threadNamesPoolSized:" + names);
        } finally {
            if (pool != null) pool.shutdown();
        }
    }
}
```

### Parallel rules of thumb

* Use `forEachOrdered` if order matters.
* Never mutate shared collections (e.g., `ArrayList.add`) inside a parallel stream. Use `collect`.
* Always measure; parallel is **not** automatically faster.

---

## 11. Map Null-Handling Comparison

```java
HashMap<Integer, String> map = new HashMap<>();   // 1 null key, many null values OK
map.put(null, null);
map.put(10, null);
map.put(10, "hai");
map.putIfAbsent(10, "modi");     // 10 already has a value -> unchanged ("hai")

ConcurrentHashMap<Integer, String> cmap = new ConcurrentHashMap<>();
// cmap.put(10, null);           // NullPointerException

Hashtable<Integer, String> ht = new Hashtable<>();
// ht.put(null, null);           // NullPointerException
// ht.put(10, null);             // NullPointerException
```

| Map | Null key | Null value | Thread-safe |
|---|---|---|---|
| `HashMap` | 1 allowed | Allowed | No |
| `LinkedHashMap` | 1 allowed | Allowed | No |
| `TreeMap` | No (with natural order) | Allowed | No |
| `ConcurrentHashMap` | No | No | Yes |
| `Hashtable` | No | No | Yes (synchronized) |

> `putIfAbsent` treats an existing key with a `null` value as absent, so it will overwrite it.

---

## 12. Common Pitfalls

| Pitfall | Fix |
|---|---|
| Reusing a stream | Create a new stream each time |
| `Collectors.toMap` duplicate key | Provide a merge function |
| `toList()` result modified later | `Stream.toList()` is **unmodifiable**; use `Collectors.toList()` / `new ArrayList<>(...)` |
| `Arrays.asList(int[])` | Use `Arrays.stream(arr).boxed().toList()` |
| `Optional.get()` on empty | Use `orElse`, `orElseGet`, `orElseThrow` |
| Modifying source while streaming | `ConcurrentModificationException`; collect into a new list |
| Side-effects in lambdas | Keep lambdas pure and stateless |
| Parallel + shared state | Use `collect` / thread-safe collectors |
| Infinite stream without `limit` | Always add `limit`/`takeWhile` |
| Checked exceptions in lambdas | Wrap in a helper or try/catch inside the lambda |
| `HashMap` after sorted stream | Collect into `LinkedHashMap` |
| `comparingByValue().reversed()` won't compile | Add type witness or use `comparingByValue(Comparator.reverseOrder())` |
| Using `Double` for money | Use `BigDecimal` in real systems (double has rounding errors) |
| Filtering **after** grouping by mistake | Filter (e.g., `SUCCESS` only) **before** `groupingBy` |

---

## 13. Practice Problems

### 13.1 Employee: Nth highest, Top-N, Group by, Max per department

Sample data (John and David share a salary on purpose, to test `distinct`):

```java
import java.util.*;
import java.util.function.BinaryOperator;
import java.util.function.Function;
import java.util.stream.Collectors;

public class StreamDemo {

    // A record is a short way to write an immutable data class.
    // Auto-generated: constructor, accessors (id(), name()...), toString, equals, hashCode.
    record Employee(int id, String name, String department, Integer salary) {}

    public static void main(String[] args) {

        List<Employee> employees = List.of(
            new Employee(1, "Steve",  "Management",  150000),
            new Employee(2, "John",   "Engineering", 120000),
            new Employee(3, "David",  "Engineering", 120000),
            new Employee(4, "Sarah",  "Engineering",  95000),
            new Employee(5, "Peter",  "Sales",        70000),
            new Employee(6, "Emma",   "Sales",        85000),
            new Employee(7, "Olivia", "HR",           60000)
        );

        // 1. Second highest salary
        Optional<Integer> secondHighest = employees.stream()
            .map(Employee::salary)                 // keep only the salary values
            .distinct()                            // remove duplicate salaries
            .sorted(Comparator.reverseOrder())     // highest first
            .skip(1)                               // skip the highest
            .findFirst();                          // next one = second highest
        System.out.println("Second highest salary: " + secondHighest.orElse(null)); // 120000

        // 2. Top 5 salary values (numbers only)
        List<Integer> top5 = employees.stream()
            .map(Employee::salary)
            .distinct()
            .sorted(Comparator.reverseOrder())
            .limit(5)                              // keep only the first 5
            .toList();                             // Java 16+
        System.out.println("Top 5 salaries: " + top5); // [150000, 120000, 95000, 85000, 70000]

        // 3. Top 5 salaries, returning employees as Map<Name, Employee>

        // Stage 1: collect the 5 highest distinct salary values into a Set
        Set<Integer> top5Salaries = employees.stream()
            .map(Employee::salary)
            .distinct()
            .sorted(Comparator.reverseOrder())
            .limit(5)
            .collect(Collectors.toSet());

        // Stage 2: keep every employee whose salary is in that Set
        Map<String, Employee> top5Employees = employees.stream()
            .filter(e -> top5Salaries.contains(e.salary()))            // drops Olivia (60000)
            .sorted(Comparator.comparing(Employee::salary).reversed()) // highest salary first

            // Option A: toMap, simplest when you need one value per key
            // .collect(Collectors.toMap(
            //         Employee::name,            // key
            //         Function.identity(),       // value = the employee itself
            //         (a, b) -> a,               // if the same name repeats, keep the first
            //         LinkedHashMap::new));      // keep the sorted order

            // Option B: groupingBy + first of each group
            // .collect(Collectors.groupingBy(
            //         Employee::name,
            //         LinkedHashMap::new,
            //         Collectors.collectingAndThen(
            //                 Collectors.toList(),
            //                 list -> list.get(0))));

            // Option C (active): groupingBy + highest-paid of each group
            .collect(Collectors.groupingBy(
                    Employee::name,                  // 1) bucket by name
                    LinkedHashMap::new,              // 2) keep the sorted order
                    Collectors.collectingAndThen(    // 3) reduce each bucket to one employee
                            Collectors.maxBy(Comparator.comparing(Employee::salary)), // best in bucket (Optional)
                            Optional::get)));        // unwrap the Optional
        System.out.println("Top 5 salary employees: " + top5Employees);

        // 4. Group employees by department
        Map<String, List<Employee>> byDepartment = employees.stream()
            .collect(Collectors.groupingBy(Employee::department));
        byDepartment.forEach((dept, list) -> System.out.println("  " + dept + " -> " + list));

        // 5. Department-wise top salaried employee: Map<String, Employee>
        Map<String, Employee> topByDept = employees.stream()
            .collect(Collectors.toMap(
                Employee::department,
                Function.identity(),
                BinaryOperator.maxBy(Comparator.comparingInt(Employee::salary))));
        topByDept.forEach((dept, emp) -> System.out.println(dept + " -> " + emp));

        // 5b. Same result using groupingBy + maxBy
        Map<String, Employee> topByDept2 = employees.stream()
            .collect(Collectors.groupingBy(
                Employee::department,
                Collectors.collectingAndThen(
                    Collectors.maxBy(Comparator.comparingInt(Employee::salary)),
                    Optional::get)));
        topByDept2.forEach((dept, emp) -> System.out.println(dept + " -> " + emp));
    }
}
```

**Ideas to remember**

* **Nth highest distinct:** `distinct -> sorted desc -> skip(n-1) -> findFirst`
* **Top-N employees (ties included):** first find the top-N *salary values* into a `Set`, then `filter` employees by that set. (Using `limit` on employees directly would cut ties arbitrarily.)
* **Max per group:** `toMap` + `BinaryOperator.maxBy`, or `groupingBy` + `maxBy` + `collectingAndThen(..., Optional::get)`.
* **Key choice matters:** a `Map<Name, Employee>` loses data if names repeat; key by `id` when names can collide, or merge/max as above.

### 13.2 Count occurrences of a substring

**Formulas**

* `(source.split(Pattern.quote(sub), -1).length - 1)`
* `(str.length() - str.replaceAll(Pattern.quote(sub), "").length()) / sub.length()`

Use `Pattern.quote(subStr)` so special characters (like `+`) are treated literally.

```java
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String source = "hello world, hello Yash";
        System.out.println(countOccurrences(source, "hello")); // 2
        System.out.println(countOccurrences(source, "Yash"));  // 1
        System.out.println(countOccurrences(source, "l"));     // 5

        System.out.println(source.split(Pattern.quote("hello"), -1).length - 1); // 2
    }

    public static int countOccurrences(String str, String subStr) {
        int replaced = str.replaceAll(Pattern.quote(subStr), "").length();
        return (str.length() - replaced) / subStr.length();
    }
}
```

> `-1` in `split(regex, -1)` keeps trailing empty strings; without it, a match at the end of the string is missed.

### 13.3 Reverse a String (Java 8 streams)

```java
String str = "Hello World";
int len = str.length();

// Approach 1: IntStream index mapping
String reversed = IntStream.range(0, len)
    .mapToObj(i -> String.valueOf(str.charAt(len - 1 - i)))
    .collect(Collectors.joining());
System.out.println(reversed); // dlroW olleH

// Approach 2: StringBuilder (simplest, not a stream)
String reversed2 = new StringBuilder(str).reverse().toString();

// Approach 3: collectingAndThen + Collections.reverse
String reversed3 = str.chars()
    .mapToObj(c -> (char) c)
    .collect(Collectors.collectingAndThen(Collectors.toList(), l -> {
        Collections.reverse(l);
        return l.stream().map(String::valueOf).collect(Collectors.joining());
    }));
```

### 13.4 Reverse an array

```java
int[] arr = {333, 444, 5551, 4454, 11222};

Integer[] reversed = IntStream.range(0, arr.length)
    .mapToObj(i -> arr[arr.length - 1 - i])
    .toArray(Integer[]::new);

System.out.println(Arrays.toString(reversed)); // [11222, 4454, 5551, 444, 333]
```

### 13.5 Common, Left-only, Right-only elements of two arrays

Input `{1, 5, 7, 3, 4, 5, 5}` and `{5, 6, 7, 2, 8, 0}` gives: **Left:[1, 3, 4], Right:[6, 2, 8, 0], Common:[5, 7]**

```java
Integer[] arr1 = {1, 5, 7, 3, 4, 5, 5};
int[] arr2 = {5, 6, 7, 2, 8, 0};

List<Integer> list1 = Arrays.asList(arr1);
List<Integer> list2 = Arrays.stream(arr2).boxed().collect(Collectors.toList());

List<Integer> left   = list1.stream().filter(i -> !list2.contains(i)).collect(Collectors.toList());
List<Integer> right  = list2.stream().filter(i -> !list1.contains(i)).collect(Collectors.toList());
List<Integer> common = list1.stream().filter(list2::contains).distinct().collect(Collectors.toList());
```

**Faster version** (`contains` on a `List` is O(n); use a `Set`):

```java
Set<Integer> s1 = new HashSet<>(list1), s2 = new HashSet<>(list2);
List<Integer> left2   = s1.stream().filter(i -> !s2.contains(i)).toList();
List<Integer> common2 = s1.stream().filter(s2::contains).toList();
```

### 13.6 Numbers whose digits are all the same

Input `[32, 323, 333, 444, 5551, 4454, 11222, 1, 121, 11, 12]` gives **[333, 444, 1, 11]**

```java
public static void main(String[] args) {
    int[] input = {32, 323, 333, 444, 5551, 4454, 11222, 1, 121, 11, 12};

    int[] output = Arrays.stream(input)
        .filter(Main::hasSameDigits)
        .toArray();

    System.out.println(Arrays.toString(output)); // [333, 444, 1, 11]
}

public static boolean hasSameDigits(int n) {
    String s = Integer.toString(n);
    return s.chars().allMatch(c -> c == s.charAt(0));
}
```

**Explanation**

* `Arrays.stream()` converts the array to an `IntStream`.
* `filter()` keeps only numbers for which `hasSameDigits` is true.
* `allMatch` checks every character equals the first (short-circuits on first mismatch).
* `toArray()` collects back to `int[]`.

> The loop-based version that pre-allocates `new int[arr.length]` leaves trailing `0`s in the output. The stream version avoids this.

### 13.7 Most recent sale date / product (Dates API)

```java
import java.text.*;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

public class DatesTest {
    static String pattern = "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'";

    public static void main(String[] args) {
        List<Product> products = Arrays.asList(
            getProduct(1, 100, "Product 1", "2019-07-25T18:00:00.000Z", "2019-01-01T00:00:00.000Z"),
            getProduct(2, 200, "Product 2", "2021-05-10T10:00:00.000Z", "2022-03-15T00:00:00.000Z"),
            getProduct(3, 150, "Product 3", "2022-09-05T08:00:00.000Z", "2021-11-30T00:00:00.000Z"),
            getProduct(4, 300, "Product 4", "2022-09-05T07:00:00.000Z", "2022-03-16T00:00:00.000Z"));

        // price > 100 -> Map<name, Product>
        Map<String, Product> map = products.stream()
            .filter(p -> p.price > 100)
            .collect(Collectors.toMap(Product::getName, Function.identity()));

        // Most recent sale date (ISO strings compare correctly in natural order)
        String latestSale = products.stream()
            .map(Product::getSaleDate)
            .max(Comparator.naturalOrder()).orElse(null);

        // Most recent manufactured date
        Date latestMfg = products.stream()
            .map(Product::getManufacturedDate)
            .max(Comparator.naturalOrder()).orElse(null);

        // The product with the most recent sale
        Product latestProduct = products.stream()
            .max(Comparator.comparing(p -> parseDate(p.getSaleDate())))
            .orElse(null);
    }

    static Date parseDate(String s) {
        try { return new SimpleDateFormat(pattern).parse(s); }
        catch (ParseException e) { throw new RuntimeException(e); }
    }
}
```

> **Modern tip:** Prefer `java.time` (`Instant.parse(...)`, `LocalDate`, `OffsetDateTime`) over `Date`/`SimpleDateFormat`. They are immutable and thread-safe (`SimpleDateFormat` is not).

```java
Instant latest = products.stream()
    .map(p -> Instant.parse(p.getSaleDate()))
    .max(Comparator.naturalOrder()).orElseThrow();
```

### 13.8 Interview Question: Transactions (Streams + Collections hands-on)

**Problem statement**

```java
class Transaction {
    private Long transactionId;
    private String customerId;
    private Double amount;
    private TransactionStatus status;
    private String paymentMode;
}
enum TransactionStatus { SUCCESS, FAILED, PENDING }
```

Input: `List<Transaction> transactions;`

Using Java Streams, write code to:

1. Find the **top 3 customers** by the total amount of their **successful** transactions. *(Output: `List<String>`)*
2. **Group** successful transactions by payment mode and find the **highest-value** transaction for each mode. *(Output: `Map<String, Transaction>`)*
3. Find all customers with **more than 5** successful transactions. *(Output: `List<String>`)*

**Solution + tests (runnable)**

```java
import java.util.*;
import java.util.function.BinaryOperator;
import java.util.function.Function;
import java.util.stream.Collectors;

public class StreamsQ3Test {

    // ---------------- Model (record = short immutable class) ----------------
    enum TransactionStatus { SUCCESS, FAILED, PENDING }

    record Transaction(Long transactionId, String customerId, Double amount,
                       TransactionStatus status, String paymentMode) {}

    // ---------------- Solution 1: top 3 customers by total successful amount ----------------
    static List<String> top3Customers(List<Transaction> transactions) {
        return transactions.stream()
            .filter(t -> t.status() == TransactionStatus.SUCCESS)   // only successful ones
            .collect(Collectors.groupingBy(                          // customerId -> total amount
                Transaction::customerId,
                Collectors.summingDouble(Transaction::amount)))
            .entrySet().stream()
            .sorted(Map.Entry.<String, Double>comparingByValue().reversed()) // biggest total first
            .limit(3)                                                // keep top 3
            .map(Map.Entry::getKey)                                  // we only need the customerId
            .collect(Collectors.toList());
    }

    // ---------------- Solution 2: highest-value successful transaction per payment mode ----------------
    static Map<String, Transaction> maxByPaymentMode(List<Transaction> transactions) {
        return transactions.stream()
            .filter(t -> t.status() == TransactionStatus.SUCCESS)
            .collect(Collectors.toMap(
                Transaction::paymentMode,                            // key = payment mode
                Function.identity(),                                 // value = the transaction itself
                BinaryOperator.maxBy(                                // same mode twice? keep the larger amount
                    Comparator.comparingDouble(Transaction::amount))));
    }

    // ---------------- Solution 3: customers with more than 5 successful transactions ----------------
    static List<String> customersWithMoreThan5(List<Transaction> transactions) {
        return transactions.stream()
            .filter(t -> t.status() == TransactionStatus.SUCCESS)
            .collect(Collectors.groupingBy(Transaction::customerId, Collectors.counting()))
            .entrySet().stream()
            .filter(e -> e.getValue() > 5)                           // strictly more than 5
            .map(Map.Entry::getKey)
            .sorted()                                                // sorted only to make the output stable
            .collect(Collectors.toList());
    }

    // ---------------- Test data ----------------
    private static long seq;

    private static Transaction tx(String customer, double amount, TransactionStatus status, String mode) {
        return new Transaction(seq++, customer, amount, status, mode);
    }

    /*
     * Successful totals and counts:
     *   C1: 6 successes, total 8200  (+ a FAILED 9000 that must be ignored)
     *   C2: 3 successes, total 12000 (+ a PENDING 8000 that must be ignored)
     *   C3: 7 successes, total 2800  (all WALLET)
     *   C4: 2 successes, total 7000  (+ 3 FAILED that must be ignored)
     *   C5: 5 successes, total 500   (boundary: exactly 5 is NOT "more than 5")
     */
    static List<Transaction> sampleData() {
        seq = 1;
        List<Transaction> list = new ArrayList<>();
        TransactionStatus S = TransactionStatus.SUCCESS;
        TransactionStatus F = TransactionStatus.FAILED;
        TransactionStatus P = TransactionStatus.PENDING;

        // C1
        list.add(tx("C1", 1000, S, "UPI"));
        list.add(tx("C1", 2000, S, "CARD"));
        list.add(tx("C1", 1500, S, "UPI"));
        list.add(tx("C1",  500, S, "WALLET"));
        list.add(tx("C1", 2500, S, "CARD"));
        list.add(tx("C1",  700, S, "UPI"));
        list.add(tx("C1", 9000, F, "CARD"));     // ignored

        // C2
        list.add(tx("C2", 5000, S, "CARD"));
        list.add(tx("C2", 3000, S, "UPI"));
        list.add(tx("C2", 4000, S, "WALLET"));
        list.add(tx("C2", 8000, P, "UPI"));      // ignored

        // C3: seven small wallet payments
        for (int i = 1; i <= 7; i++) list.add(tx("C3", i * 100, S, "WALLET"));

        // C4
        list.add(tx("C4", 6000, S, "UPI"));
        list.add(tx("C4", 1000, S, "CARD"));
        list.add(tx("C4", 3000, F, "WALLET"));   // ignored
        list.add(tx("C4", 3000, F, "CARD"));     // ignored
        list.add(tx("C4", 3000, F, "UPI"));      // ignored

        // C5: exactly 5 successes
        for (int i = 0; i < 5; i++) list.add(tx("C5", 100, S, "UPI"));
        list.add(tx("C5", 5000, F, "CARD"));     // ignored

        return list;
    }

    // ---------------- Test helper ----------------
    static void check(String name, Object actual, Object expected) {
        String result = Objects.equals(actual, expected) ? "PASS" : "FAIL";
        System.out.printf("%-48s %s%n", name, result);
        if (result.equals("FAIL")) {
            System.out.println("    expected: " + expected);
            System.out.println("    actual  : " + actual);
        }
    }

    private static String describe(Transaction t) {
        return t.customerId() + ":" + t.amount();
    }

    // ---------------- Test methods ----------------
    public static void main(String[] args) {
        List<Transaction> data = sampleData();

        // ---- Q3.1 top 3 customers ----
        check("1. Top 3 by successful total",
              top3Customers(data), List.of("C2", "C1", "C4"));
        // C1 would be first (17200) if FAILED were wrongly included, so this also proves the filter.
        check("1. Empty list -> empty",
              top3Customers(List.of()), List.of());
        check("1. Only failed -> empty",
              top3Customers(List.of(tx("X", 100, TransactionStatus.FAILED, "UPI"))), List.of());

        // ---- Q3.2 max per payment mode ----
        Map<String, Transaction> max = maxByPaymentMode(data);
        check("2. Modes found",
              new TreeSet<>(max.keySet()), new TreeSet<>(List.of("CARD", "UPI", "WALLET")));
        check("2. CARD max (FAILED 9000 ignored)",
              describe(max.get("CARD")), "C2:5000.0");
        check("2. UPI max (PENDING 8000 ignored)",
              describe(max.get("UPI")), "C4:6000.0");
        check("2. WALLET max",
              describe(max.get("WALLET")), "C2:4000.0");
        check("2. Only failed -> empty map",
              maxByPaymentMode(List.of(tx("X", 100, TransactionStatus.FAILED, "UPI"))), Map.of());

        // ---- Q3.3 customers with more than 5 successes ----
        check("3. More than 5 successes",
              customersWithMoreThan5(data), List.of("C1", "C3"));
        check("3. C5 (exactly 5) excluded",
              customersWithMoreThan5(data).contains("C5"), false);
        check("3. Empty list -> empty",
              customersWithMoreThan5(List.of()), List.of());
    }
}
```

**Step-by-step thinking (how to explain it in an interview)**

| Q | Plan | Key operations |
|---|---|---|
| 1 | Filter successes, **sum per customer**, sort totals desc, take 3 | `filter` -> `groupingBy(summingDouble)` -> `entrySet().stream()` -> `sorted` -> `limit(3)` -> `map(getKey)` |
| 2 | Filter successes, **one winner per payment mode** | `filter` -> `toMap(mode, identity, BinaryOperator.maxBy(...))` |
| 3 | Filter successes, **count per customer**, keep count > 5 | `filter` -> `groupingBy(counting)` -> `filter(value > 5)` -> `map(getKey)` |

**Edge cases the tests cover (mention these to impress)**

* `FAILED` and `PENDING` transactions must be excluded in **all three** answers (filter first).
* **Boundary:** a customer with exactly 5 successes is **not** "more than 5".
* **Empty input** returns an empty list/map (no exceptions).
* **Ties / order:** `sorted()` in Q3 only makes output stable; `HashMap` order is otherwise unspecified.
* In real money code use `BigDecimal` (`Collectors.reducing(BigDecimal.ZERO, ..., BigDecimal::add)`) instead of `Double`.

---

## 14. Interview Questions & Answers

### Basics

<details><summary><b>Q1. What is a Stream in Java 8? Is it a data structure?</b></summary>

No. A Stream is an abstraction for processing a **sequence of elements** from a source (collection, array, I/O, generator) through a pipeline of operations. It doesn't store data and doesn't modify its source.
</details>

<details><summary><b>Q2. Difference between Collection and Stream?</b></summary>

A Collection **stores** data and is eagerly evaluated and reusable. A Stream **computes** on data, is lazily evaluated, can be consumed only once, and can be infinite.
</details>

<details><summary><b>Q3. What are intermediate and terminal operations?</b></summary>

**Intermediate** (`filter`, `map`, `sorted`...) return a Stream and are lazy. **Terminal** (`collect`, `forEach`, `count`, `reduce`...) produce a result or side effect and trigger execution. A pipeline needs exactly one terminal op.
</details>

<details><summary><b>Q4. What is lazy evaluation in streams?</b></summary>

Intermediate operations are not executed when declared; they run only when a terminal operation is called. This allows optimizations like short-circuiting and operation fusion (processing elements one at a time through the whole pipeline).
</details>

<details><summary><b>Q5. Can a stream be reused?</b></summary>

No. After a terminal operation the stream is closed; reuse throws `IllegalStateException: stream has already been operated upon or closed`. Create a new stream from the source (or use a `Supplier<Stream<T>>`).
</details>

<details><summary><b>Q6. What are stateless vs stateful intermediate operations?</b></summary>

Stateless ops (`filter`, `map`, `flatMap`, `peek`) process each element independently. Stateful ops (`sorted`, `distinct`, `limit`, `skip`) need knowledge of other elements, which can hurt parallel performance.
</details>

<details><summary><b>Q7. What is a short-circuiting operation?</b></summary>

An operation that may stop processing before consuming all elements: `limit`, `findFirst`, `findAny`, `anyMatch`, `allMatch`, `noneMatch`, `takeWhile`. They make infinite streams usable.
</details>

### map / flatMap / reduce

<details><summary><b>Q8. map() vs flatMap()?</b></summary>

`map` is one-to-one (`Stream<T> -> Stream<R>`). `flatMap` is one-to-many and flattens the resulting streams into one (`Stream<List<T>> -> Stream<T>`). Use `flatMap` for nested collections, splitting sentences to words, or `Optional` chaining.
</details>

<details><summary><b>Q9. What is reduce()? Give an example.</b></summary>

It combines all elements into a single result using an associative accumulator.
`Stream.of(1,2,3,4).reduce(0, Integer::sum) // 10`. Without identity it returns `Optional<T>`.
</details>

<details><summary><b>Q10. Difference between map() and mapToInt()?</b></summary>

`map` returns `Stream<R>` (objects, boxing involved). `mapToInt` returns `IntStream` (primitives), which avoids boxing and offers `sum()`, `average()`, `max()`, `summaryStatistics()`.
</details>

<details><summary><b>Q11. What does boxed() do?</b></summary>

Converts a primitive stream (`IntStream`) into an object stream (`Stream<Integer>`) by autoboxing. It is needed before `collect(Collectors.toList())` or `toList()` on primitives.
</details>

<details><summary><b>Q12. Difference between findFirst() and findAny()?</b></summary>

`findFirst` always returns the first element in encounter order. `findAny` may return any element; it is faster in parallel streams where order doesn't matter. In sequential streams they usually return the same element.
</details>

<details><summary><b>Q13. Difference between peek() and forEach()?</b></summary>

`peek` is **intermediate** (returns a stream, mainly for debugging). `forEach` is **terminal** (returns void, ends the pipeline).
</details>

<details><summary><b>Q14. forEach vs forEachOrdered?</b></summary>

In a parallel stream `forEach` gives no ordering guarantee; `forEachOrdered` respects encounter order (at some performance cost). In sequential streams they behave the same.
</details>

### Collectors

<details><summary><b>Q15. How does groupingBy() work? How is it different from partitioningBy()?</b></summary>

`groupingBy(f)` groups by any classifier into `Map<K, List<T>>` (any number of keys). `partitioningBy(predicate)` splits into exactly two groups: `Map<Boolean, List<T>>` (keys `true` and `false` are always present).
</details>

<details><summary><b>Q16. What happens if Collectors.toMap() has duplicate keys?</b></summary>

It throws `IllegalStateException: Duplicate key`. Provide a merge function: `toMap(k, v, (a, b) -> a)`. For a specific Map type, add a 4th argument: `LinkedHashMap::new`.
</details>

<details><summary><b>Q17. Collectors.toList() vs Stream.toList()?</b></summary>

`Collectors.toList()` returns a mutable list (the exact type, typically `ArrayList`, is not guaranteed by the spec). `Stream.toList()` (Java 16+) returns an **unmodifiable** list (`UnsupportedOperationException` on add/remove). Both allow `null` elements.
</details>

<details><summary><b>Q18. How do you count the frequency of elements?</b></summary>

```java
Map<String, Long> freq = list.stream()
    .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
```
</details>

<details><summary><b>Q19. How do you find the Nth highest salary using streams?</b></summary>

```java
emps.stream().map(Employee::salary).distinct()
    .sorted(Comparator.reverseOrder())
    .skip(n - 1).findFirst();
```
`distinct()` is essential; without it, two people with the top salary would make the "second highest" equal the highest.
</details>

<details><summary><b>Q20. How to find the highest-paid employee per department?</b></summary>

```java
// Option 1: toMap + merge function (value is the Employee directly)
Map<String, Employee> top = emps.stream().collect(Collectors.toMap(
    Employee::department, Function.identity(),
    BinaryOperator.maxBy(Comparator.comparingInt(Employee::salary))));

// Option 2: groupingBy + maxBy (value is Optional, so unwrap it)
Map<String, Employee> top2 = emps.stream().collect(Collectors.groupingBy(
    Employee::department,
    Collectors.collectingAndThen(
        Collectors.maxBy(Comparator.comparingInt(Employee::salary)), Optional::get)));
```
</details>

<details><summary><b>Q21. How do you sort a Map by value using streams?</b></summary>

```java
map.entrySet().stream()
   .sorted(Map.Entry.comparingByValue())
   .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue,
            (a, b) -> a, LinkedHashMap::new));
```
Use `LinkedHashMap` so the order is preserved.
</details>

<details><summary><b>Q22. How to find duplicate elements in a list?</b></summary>

```java
Set<Integer> seen = new HashSet<>();
Set<Integer> dups = list.stream().filter(n -> !seen.add(n)).collect(Collectors.toSet());

// Or using frequency map (stateless, safer for parallel):
list.stream().collect(Collectors.groupingBy(n -> n, Collectors.counting()))
    .entrySet().stream().filter(e -> e.getValue() > 1).map(Map.Entry::getKey).toList();
```
The `seen` set version has a side effect in a lambda, so avoid it with parallel streams.
</details>

<details><summary><b>Q23. How to find the first non-repeating character in a string?</b></summary>

```java
Character c = str.chars().mapToObj(ch -> (char) ch)
    .collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new, Collectors.counting()))
    .entrySet().stream()
    .filter(e -> e.getValue() == 1)
    .map(Map.Entry::getKey)
    .findFirst().orElse(null);
```
`LinkedHashMap` retains insertion order, so the first match is the first non-repeating char.
</details>

<details><summary><b>Q24. (Transactions) How do you find the top 3 customers by total successful amount?</b></summary>

Filter `SUCCESS` first, then `groupingBy(customerId, summingDouble(amount))`, stream the entries, sort by value descending, `limit(3)`, and `map(Map.Entry::getKey)`.
```java
.sorted(Map.Entry.<String, Double>comparingByValue().reversed())
```
The explicit type witness is needed because `.reversed()` breaks inference. See section 13.8 for the full code.
</details>

<details><summary><b>Q25. (Transactions) Why filter before groupingBy, not after?</b></summary>

Filtering first means failed/pending records never reach the grouping, so they can't inflate totals or counts. It is also more efficient (less data to group). Filtering after grouping would require re-grouping or would give wrong aggregates.
</details>

<details><summary><b>Q26. (Transactions) toMap with BinaryOperator.maxBy vs groupingBy with maxBy: which to choose?</b></summary>

`toMap(..., BinaryOperator.maxBy(cmp))` gives the element directly (`Map<K, T>`) and is the shortest. `groupingBy(..., maxBy(cmp))` returns `Map<K, Optional<T>>` unless you add `collectingAndThen(..., Optional::get)`, but it composes with other downstream collectors (counting, summing, mapping). Prefer `toMap` for a plain "best per key", `groupingBy` when you also need other aggregations.
</details>

<details><summary><b>Q27. (Transactions) Why does `e.getValue() > 5` work on a `Long` from counting()?</b></summary>

`Collectors.counting()` returns `Long`; Java auto-unboxes it to `long` for the numeric comparison. Use `> 5` for "more than 5" and `>= 5` for "at least 5" (the boundary case is a typical interview trap).
</details>

<details><summary><b>Q28. Why shouldn't you use Double for money in such problems?</b></summary>

`double` is binary floating point and cannot represent many decimal values exactly (`0.1 + 0.2 != 0.3`). In real financial code use `BigDecimal` and sum with `reduce(BigDecimal.ZERO, BigDecimal::add)`. `Double` is fine for interview exercises when stated.
</details>

### Parallel & advanced

<details><summary><b>Q29. What is a parallel stream? When should you avoid it?</b></summary>

`parallelStream()` / `.parallel()` splits work across threads in the common `ForkJoinPool`. Avoid it for small data sets, I/O-bound tasks, ordered/stateful operations, shared mutable state, and poorly splittable sources like `LinkedList`/`Stream.iterate`.
</details>

<details><summary><b>Q30. How do you control the thread count of a parallel stream?</b></summary>

Globally: `-Djava.util.concurrent.ForkJoinPool.common.parallelism=N` (or `System.setProperty` before the pool is first used). For a specific task: submit the stream to a **custom `ForkJoinPool`** (via `pool.submit(...)` or `CompletableFuture.supplyAsync(..., pool)`).
</details>

<details><summary><b>Q31. What are the requirements for lambdas in stream operations?</b></summary>

They must be **non-interfering** (don't modify the source), **stateless** (result shouldn't depend on mutable state), and for `reduce` the accumulator must be **associative**. Otherwise parallel results are unpredictable.
</details>

<details><summary><b>Q32. What is Optional and how does it relate to streams?</b></summary>

`Optional<T>` is a container that may or may not hold a value. Terminal ops like `findFirst`, `max`, `min`, and one-arg `reduce` return it. Use `orElse`, `orElseGet`, `orElseThrow`, `ifPresent`, `map` instead of calling `get()` blindly.
</details>

<details><summary><b>Q33. Difference between Arrays.asList(int[]) and Arrays.asList(Integer...)?</b></summary>

With `int[]` you get a `List<int[]>` with one element, because primitives can't be generic type arguments. Use `Arrays.stream(arr).boxed().toList()` or an `Integer[]`.
</details>

<details><summary><b>Q34. Can we modify the source collection during stream processing?</b></summary>

No. It is a **non-interference** violation and typically throws `ConcurrentModificationException`. Collect results into a new collection instead.
</details>

<details><summary><b>Q35. How do you handle checked exceptions inside lambdas?</b></summary>

Standard functional interfaces don't declare checked exceptions. Either wrap in try/catch inside the lambda, rethrow as `RuntimeException`, or create a small helper (`ThrowingFunction`) that wraps and rethrows.
</details>

<details><summary><b>Q36. Why is the Stream API sometimes slower than a for-loop?</b></summary>

Stream setup, lambda dispatch, and boxing add overhead. For tiny collections or hot tight loops a plain loop can be faster. Streams are chosen for readability and easy parallelism; primitive streams reduce the boxing cost.
</details>

<details><summary><b>Q37. HashMap vs ConcurrentHashMap vs Hashtable (null handling)?</b></summary>

`HashMap` allows one `null` key and many `null` values. `ConcurrentHashMap` and `Hashtable` throw `NullPointerException` for null keys or values. `ConcurrentHashMap` offers fine-grained concurrency; `Hashtable` is legacy and fully synchronized.
</details>

<details><summary><b>Q38. What new Stream methods were added after Java 8?</b></summary>

* Java 9: `takeWhile`, `dropWhile`, `Stream.iterate(seed, hasNext, next)`, `ofNullable`
* Java 10: `Collectors.toUnmodifiableList/Set/Map`
* Java 16: `Stream.toList()`, `mapMulti`
</details>

<details><summary><b>Q39. Write a program to join strings with a delimiter.</b></summary>

```java
String result = Stream.of("java", "stream", "api").collect(Collectors.joining(" | "));
// java | stream | api
```
</details>

<details><summary><b>Q40. How to get distinct elements by a property (e.g., distinct by name)?</b></summary>

```java
List<Employee> uniqueByName = emps.stream()
    .collect(Collectors.toMap(Employee::name, e -> e, (a, b) -> a, LinkedHashMap::new))
    .values().stream().toList();
```
</details>

<details><summary><b>Q41. What is a record and why is it used in these examples?</b></summary>

A `record` (Java 16+) is a compact, immutable data class. The compiler generates the constructor, accessors (`name()` instead of `getName()`), `equals`, `hashCode`, and `toString`. It removes boilerplate (or Lombok `@Data`) in stream demos.
</details>

---

## 15. Cheat Sheet

| Need | Code |
|---|---|
| Filter | `.filter(x -> cond)` |
| Transform | `.map(x -> y)` |
| Flatten | `.flatMap(List::stream)` |
| Unique | `.distinct()` |
| Sort asc / desc | `.sorted()` / `.sorted(Comparator.reverseOrder())` |
| First N / skip N | `.limit(n)` / `.skip(n)` |
| Nth highest distinct | `.distinct().sorted(reverseOrder()).skip(n-1).findFirst()` |
| Sum | `.mapToInt(x -> x).sum()` or `.reduce(0, Integer::sum)` |
| Max / Min | `.max(Comparator.naturalOrder())` |
| Count | `.count()` |
| To List / Set | `.toList()` / `.collect(Collectors.toSet())` |
| To Map | `.collect(Collectors.toMap(k, v, merge, LinkedHashMap::new))` |
| Group / count | `groupingBy(f, counting())` |
| Group / sum | `groupingBy(f, summingDouble(g))` |
| Max per group | `toMap(f, identity(), BinaryOperator.maxBy(cmp))` |
| Split in 2 | `partitioningBy(pred)` |
| Join text | `.collect(Collectors.joining(", "))` |
| Top N by map value | `entrySet().stream().sorted(comparingByValue(reverseOrder())).limit(n)` |
| `int[]` to `List<Integer>` | `Arrays.stream(a).boxed().toList()` |
| `List<Integer>` to `int[]` | `list.stream().mapToInt(Integer::intValue).toArray()` |
| Any / All / None | `anyMatch` / `allMatch` / `noneMatch` |
| Parallel | `.parallel()` / `.parallelStream()` |

### Remember

1. **Source -> Intermediate (lazy) -> Terminal (triggers).**
2. A stream is **single-use** and **never modifies** its source.
3. `map` = 1:1, `flatMap` = 1:N + flatten.
4. Use **primitive streams** to avoid boxing.
5. **Filter first**, then group/aggregate.
6. `toMap` needs a **merge function** when keys can repeat; use **`LinkedHashMap`** to keep order.
7. `groupingBy` + `maxBy` returns `Optional`; unwrap with `collectingAndThen(..., Optional::get)`.
8. **Parallel is not always faster**: measure first.