# Apache Kafka, Step by Step

<div class="basics">

- **Kafka** is a system that stores a stream of events and lets many programs read them.
- Events go into **topics**. A topic is split into **partitions**.
- Each message has an **offset**, which is its position number in a partition.
- **Producers** write events. **Consumers** read events.
- Consumers work together in a **consumer group**. Each partition is read by one consumer in the group.
- Kafka **keeps messages after they are read**, so you can read them again.
- Order is kept **only inside one partition**.
- Kafka makes **copies** (replicas) of data on other servers for safety.
- Delivery is usually **at-least-once**, so your code must handle duplicates.
- Kafka 4.x uses **KRaft**. It does not need ZooKeeper.

</div>

## Step 1: What is Kafka, and why use it?

<details>
<summary>What is Kafka?</summary>

Apache Kafka is an open-source, distributed event-streaming platform. Programs send events to Kafka. Kafka stores them safely for a set time. Other programs read them whenever they are ready, at their own speed.

**Remember it in 3 words: Write, Keep, Read.**

- **Write:** many programs (producers) add events to Kafka.
- **Keep:** Kafka stores the events for a set time (7 days by default), so nothing is erased just because it was read.
- **Read:** many programs (consumers) read the same events, each at its own pace. They can also read old events again.

**Remember the parts in one sentence:**

> Producers put events in **topics**, topics are split into **partitions**, every event gets an **offset**, and consumers read them in **groups**.

| Word | Easy meaning |
|---|---|
| Event | One thing that happened, such as "order created" |
| Producer | The program that sends events |
| Topic | A named stream, like a TV channel |
| Partition | One ordered lane inside the topic |
| Offset | The position number of an event in its lane |
| Consumer group | Readers that share the work of a topic |
| Broker | A Kafka server that stores the data |

**Easy pictures to explain it:**

- **A shared notebook:** writers add lines at the end. Readers keep a bookmark (the offset) and read at their own speed. Nobody erases a line because it was read.
- **A YouTube channel:** the creator uploads once (producer). Videos stay available (retention). Many people watch at different times (consumers). You can rewatch an old video (replay).
- **A post office with copies:** the sender drops one letter, and every department gets its own copy to read when it is free.

**A simple example: an online order.**

<table><tbody>

<tr><td>

When a customer places an order, the Order service sends one event, `OrderCreated`. Payment, inventory, email, and analytics each read it on their own. The Order service does not need to know how many services are listening. If the email service is slow, it catches up later, as long as the event is still within the retention time.

</td><td>

```mermaid
flowchart LR
    O["Order service"] -->|"OrderCreated"| K[("Kafka topic: orders")]
    K --> P["Payment"]
    K --> I["Inventory"]
    K --> E["Email"]
    K --> A["Analytics"]
```

</td></tbody></table>

**What teams use Kafka for:**

- Real-time data pipelines.
- Event-driven services (services that react to events).
- Activity feeds, such as page views and clicks.
- Telemetry and monitoring data.
- Joining different systems together.
- Payment and fraud signals, e-commerce orders, logistics updates, and platform monitoring.

**Why it can handle a lot of data:**

Kafka splits each topic into partitions and spreads them across brokers (servers). Many consumers can then read different partitions at the same time. It also keeps copies (replicas) of each partition on other brokers, so a broker failure does not stop the system.

Important: this is not automatic. Real capacity depends on message size, how well keys spread the load, replication, disk and network, and how fast your consumers are. Partitioning and replication give you scale and safety only when the cluster is sized and set up for your workload.

**When Kafka is a good fit, and when it is not:**

| Use Kafka when | Do not use Kafka when |
|---|---|
| Events must be saved and replayable | You only have a few messages a day |
| Many systems need the same event | You need a simple task queue with priorities or delays |
| Traffic is high | The caller needs an answer right now (request and reply) |
| Services should work independently | You need long-term storage or searching (Kafka is not a database or a backup) |

Kafka is not needed just because a system has microservices. It helps when events must be durable and replayable.

**How to explain it to different people:**

*To an interviewer (30 seconds):*

> "Kafka is a distributed event-streaming platform. Producers write events to topics. Topics are split into partitions, which are ordered logs spread across brokers and copied for safety. Consumers read in groups, and each group tracks its own offsets. Kafka keeps events for a set time, so many systems can read the same data at their own pace and replay it. I use it when events must be durable, shared, and replayable."

*To an interviewer (add this if they ask for more):*

> "Order is guaranteed inside one partition, so I use a key like `orderId` to keep related events together. Default delivery is at-least-once, so I make consumers idempotent. For safety I use replication factor 3, `acks=all`, and `min.insync.replicas=2`. I watch consumer lag as the main health signal."

*To a teammate:*

> "Instead of the Order service calling payment, inventory, and email one by one, it sends one event to Kafka. Each service reads it when it is ready. If one is down, it catches up later. We can also add a new service without changing the Order service."

*To a non-technical person:*

> "It is like a shared notebook for our systems. One system writes what happened. Other systems read it when they are ready. The notes stay for a while, so a system that was busy can catch up, and nothing is lost."

**Quick recap:**

1. Kafka = **Write, Keep, Read**.
2. Topic = the stream. Partition = an ordered lane. Offset = the position number.
3. Consumer groups share the work. Different groups each get every event.
4. Order is kept only inside one partition. A key keeps related events together.
5. Scale and safety come from partitions and replicas, but only with the right setup.

</details>

<details>
<summary>Why do we need Kafka? (A simple example)</summary>

Imagine an online shop. When a customer places an order, many things must happen:

- Take the payment.
- Reserve the stock.
- Send an email.
- Update the dashboard.
- Start shipping.

Without Kafka, the Order service must call every one of these services directly. If one of them is slow or down, the order slows down or fails. Adding a new service means changing the Order service.

With Kafka, the Order service sends one event, `OrderCreated`. Every other service reads that event on its own. The Order service does not know or care how many readers there are.

</details>

<details>
<summary>What are the main strengths of Kafka?</summary>

| Strength | What it means |
|---|---|
| Distributed | Work and data are spread over many servers |
| Durable | Data is stored on disk and copied to other servers |
| Replayable | You can read old events again while they are kept |
| Scalable | You can add servers and partitions to handle more load |
| Fault tolerant | If one server fails, a copy takes over |
| Pull-based | Consumers ask for data when they are ready |
| Ordered per partition | Events inside a partition stay in order |

</details>


<details>
<summary>When should you use Kafka, and when should you avoid it?</summary>

Kafka is a good fit when events need to be stored, shared across multiple systems, or replayed. However, it adds operational complexity, so it is not required for every application.

| Use Kafka when | Avoid Kafka when |
|---|---|
| Events must be stored and replayed. | You have only a few messages per day. |
| Multiple systems need to consume the same events. | You need a simple task queue with priorities or delayed jobs. |
| Your application handles high message volumes. | The caller needs an immediate response (request-response). |
| Services should communicate asynchronously and independently. | You need long-term data storage or advanced searching (Kafka is not a database or backup solution). |

**Example:**
- **Good fit:** An e-commerce application publishes an OrderPlaced event, which is consumed independently by payment, inventory, notification, and shipping services.
- **Not a good fit:** A small application processes a few background email tasks per day. A simple task queue is sufficient.

**Key takeaway:** Do not introduce Kafka just because your application uses microservices. Use it when you need durable event streaming, asynchronous communication, multiple consumers, or event replay.

</details>

## Step 2: Message queue vs event streaming

<details>
<summary>What is a message queue?</summary>

A message queue passes a task from a sender to a worker. Usually one worker gets each message. After the worker confirms it, the queue deletes the message.

*Example:* A photo is uploaded. One worker makes the thumbnail.

```mermaid
flowchart LR
    P["Task producer"] --> Q["Work queue"]
    Q --> W1["Worker 1"]
    Q --> W2["Worker 2"]
    Q --> W3["Worker 3"]
```

RabbitMQ and Amazon SQS work like this.

</details>

<details>
<summary>What is event streaming?</summary>

Event streaming keeps events in an ordered log for a set time. Many programs can read the same events, each at its own pace. A program can also go back and read old events again.

```mermaid
flowchart LR
    P["Order service"] --> T["orders topic"]
    T --> G1["Payment group"]
    T --> G2["Inventory group"]
    T --> G3["Analytics group"]
    T --> G4["Notification group"]
```

</details>

<details>
<summary>What is the difference between the two?</summary>

| Question | Message queue | Kafka (event stream) |
|---|---|---|
| After a message is read | Usually deleted | Kept until retention ends |
| Who gets a message | Usually one worker | Every consumer group |
| Can I read old messages again? | Normally no | Yes, while they are kept |
| How are messages delivered | Often pushed to the consumer | Consumer pulls when ready |

</details>

<details>
<summary>Can Kafka work as both a queue and publish-subscribe?</summary>

Yes, by using consumer groups.

- **Like a queue:** several consumers share one group. Each message goes to one of them.
- **Like publish-subscribe:** give each application its own group. Each group gets every message.

Newer Kafka releases also add **share groups**, which are closer to a classic queue. Check the Kafka documentation for their status in your version.

</details>

## Step 3: Meet the building blocks

<details>
<summary>What are the main Kafka terms?</summary>

| Term | Simple meaning |
|---|---|
| Event, record, message | One piece of data sent to Kafka |
| Producer | A program that writes events |
| Consumer | A program that reads events |
| Broker | A Kafka server that stores data |
| Cluster | A group of brokers working together |
| Topic | A named stream of events, like `orders` |
| Partition | One ordered log inside a topic |
| Offset | The position of a message in a partition |
| Consumer group | Consumers that share the work of a topic |
| Leader replica | The copy that handles reads and writes |
| Follower replica | A copy that follows the leader |
| ISR | The copies that are fully caught up |
| Retention | How long Kafka keeps data |
| Rebalance | Handing out partitions to consumers again |
| Controller | The part of the cluster that manages metadata |
| KRaft | Kafka's own system for managing metadata |

</details>

<details>
<summary>What is inside a Kafka record?</summary>

- **Key:** optional. It decides the partition and keeps related events together.
- **Value:** the data itself, such as JSON.
- **Timestamp:** when the event happened or was stored.
- **Headers:** optional extra labels, such as a trace ID.
- **Offset:** a position number that Kafka adds.

Example value:

```json
{
  "eventId": "evt-10001",
  "eventType": "OrderCreated",
  "orderId": "ORD-9001",
  "customerId": "CUST-42",
  "amount": 2499.00,
  "currency": "INR",
  "occurredAt": "2026-12-01T09:30:00Z"
}
```

Give every event a unique `eventId` so duplicates can be found. Use a key like `orderId` when events of one order must stay in order.

</details>

## Step 4: How Kafka is built

<details open>
<summary>What does a Kafka cluster look like?</summary>

Each broker leads some partitions and keeps copies of others. This picture is simplified.

![Kafka cluster architecture](/svg/kafka-cluster-architecture.svg)

</details>

<details>
<summary>What happens to one record, from start to finish?</summary>

1. The producer asks the cluster which broker leads the right partition.
2. The producer turns the key and value into bytes.
3. The partitioner picks a partition.
4. The producer groups records into a batch and sends it to the leader.
5. The leader adds the batch to its log.
6. Followers copy the log from the leader.
7. The leader replies to the producer, based on the `acks` setting.
8. Consumers fetch records from their partitions.
9. Consumers process the records and save their offsets.

</details>

<details>
<summary>What do brokers and controllers do?</summary>

- **Broker:** answers client requests and stores partitions.
- **Controller:** manages the cluster's metadata, such as who leads each partition.
- **KRaft quorum:** a small group of controllers that agree on metadata using the Raft method.

Kafka 4.x uses KRaft. ZooKeeper is not needed.

</details>

## Step 5: Topics and partitions

<details open>
<summary>What is a topic?</summary>

A topic is a name for a stream of events, such as `orders`, `payments`, or `user-activity`. Producers write to a topic. Consumers read from a topic.

</details>

<details>
<summary>What is a partition?</summary>

A topic is split into partitions. Each partition is an ordered log. New messages are added only at the end. Old messages are never changed.

```mermaid
flowchart LR
    subgraph Topic["Topic: orders"]
      subgraph P0["Partition 0"]
        A0["offset 0: ORD-1"] --> A1["offset 1: ORD-4"] --> A2["offset 2: ORD-7"]
      end
      subgraph P1["Partition 1"]
        B0["offset 0: ORD-2"] --> B1["offset 1: ORD-5"]
      end
      subgraph P2["Partition 2"]
        C0["offset 0: ORD-3"] --> C1["offset 1: ORD-6"]
      end
    end
```

Offsets are only unique inside one partition. Offset 12 in partition 0 and offset 12 in partition 1 are different messages.

</details>

<details>
<summary>Why do partitions matter?</summary>

- They spread data over many brokers.
- They let many consumers read at the same time.
- They give Kafka more throughput than one log could.
- They are the unit for ordering and for copying data.

The cost: more partitions mean more files, more metadata, longer recovery, and slower rebalances. Do not add partitions without a reason.

</details>

## Step 6: Keys, ordering, and offsets

<details>
<summary>How does Kafka choose a partition?</summary>

- **With a key:** Kafka uses a hash of the key to determine the partition. Messages with the same key are generally sent to the same partition, as long as the partition count and partitioning strategy remain unchanged. This preserves ordering for that key.
- **Without a key:** Kafka distributes messages across partitions using a sticky partitioning strategy (in batches), improving batching efficiency and throughput.
- **Manual partitioning:** You can explicitly specify a partition when producing a message.
- **Custom partitioner:** You can implement a custom partitioning strategy to control how messages are distributed across partitions.

![](/svg/kafka_partition_selection_codetrove.svg)

</details>

<details>
<summary>What order does Kafka guarantee?</summary>

Kafka keeps order **inside one partition**. It does not keep one order across all partitions of a topic.

If every event for `ORD-9001` uses the key `ORD-9001`, they all go to one partition and stay in order.

Do not put everything in one partition just to get global order. That removes parallelism and limits speed. Use a key that matches what must stay in order.

</details>

<details>
<summary>How do I choose a good key?</summary>

A good key is:

- **Stable:** it does not change during the life of the item.
- **Well spread:** many different values, so traffic is balanced.
- **Matches the business need:** whatever must stay in order.

| Events | Possible key |
|---|---|
| Order steps | `orderId` |
| Bank account changes | `accountId` |
| User activity | `userId` |
| Stock changes | `productId` |

One very busy key can overload one partition. Adding more partitions does not fix that.

</details>

<details>
<summary>What are offset, position, commit, and lag?</summary>

- **Offset:** a message's position number in a partition.
- **Position:** the offset a consumer will read next.
- **Committed offset:** the saved bookmark for a consumer group.
- **Log end offset (LEO):** the next offset to be written on a replica.
- **High watermark:** the point up to which data is safely copied. Normal consumers read only up to here.
- **Lag:** how far the group is behind the end of the partition.

A committed offset is only a bookmark. It does not prove that a database update or email was finished.

</details>

## Step 7: Producers

<details>
<summary>What does a producer do?</summary>

A producer sends records to a topic. It also converts data to bytes, picks the partition, groups records into batches, compresses them, retries on errors, and handles replies from the broker.

</details>

<details>
<summary>What does the acks setting mean?</summary>

| `acks` | What it means | Trade-off |
|---|---|---|
| `0` | Do not wait for a reply | Fastest, but messages can be lost silently |
| `1` | Wait for the leader only | Data can be lost if the leader fails before copying |
| `all` | Wait for the in-sync copies | Safest, a little slower |

For important data, a good starting point is `acks=all`, idempotence on, replication factor 3, and `min.insync.replicas=2`. Check that this fits your own needs.

</details>

<details>
<summary>What is an idempotent producer?</summary>

It stops retries from saving the same message twice in Kafka. The producer has an ID and numbers each batch, so the broker can ignore a repeated batch. It also keeps order during retries.

It does **not** make a database update or payment happen only once. You still need safe consumers.

</details>

<details>
<summary>How do batching and compression help?</summary>

- **Batching:** the producer collects many records for one partition and sends them together. This means fewer requests and more speed.
- **`linger.ms`:** how long the producer waits to fill a batch. A longer wait gives bigger batches but more delay.
- **Compression:** makes batches smaller. Options are `gzip`, `snappy`, `lz4`, and `zstd`. It saves network and disk but uses some CPU.

Test with your own traffic. Do not copy numbers from someone else's benchmark.

</details>

<details>
<summary>Which producer settings matter most?</summary>

| Setting | What it does |
|---|---|
| `bootstrap.servers` | First broker addresses used to find the cluster |
| `key.serializer`, `value.serializer` | Turn key and value into bytes |
| `acks` | How many copies must confirm a write |
| `enable.idempotence` | Prevents duplicate writes on retry |
| `delivery.timeout.ms` | Total time allowed for a send, including retries |
| `batch.size` | Target batch size per partition |
| `linger.ms` | Wait time to fill a batch |
| `compression.type` | Compression method |
| `max.in.flight.requests.per.connection` | Requests sent without waiting for a reply |
| `buffer.memory` | Memory for records that are not sent yet |
| `transactional.id` | Turns on transactions |

</details>

## Step 8: Consumers and consumer groups

<details>
<summary>What is a consumer group?</summary>

Consumers with the same `group.id` form a group and share the work of a topic.

- Each partition goes to **one** consumer in the group at a time.
- One consumer can read several partitions.
- If there are more consumers than partitions, the extra consumers do nothing.
- Different groups read the same data on their own.
- Each group has its own saved offsets.

```mermaid
flowchart TB
    subgraph Topic["Topic with 4 partitions"]
      P0["Partition 0"]
      P1["Partition 1"]
      P2["Partition 2"]
      P3["Partition 3"]
    end
    subgraph Group["Consumer group"]
      C1["Consumer A"]
      C2["Consumer B"]
    end
    P0 --> C1
    P1 --> C1
    P2 --> C2
    P3 --> C2
```

With 4 partitions and 2 consumers, each gets 2 partitions. With 5 consumers, one has nothing to do.

</details>

<details>
<summary>Why can several services read the same topic independently?</summary>

Each consumer group keeps its **own offsets**. The `fulfillment` group and the `analytics` group both read every order, and neither slows the other down.

</details>

<details>
<summary>Should I commit offsets automatically or manually?</summary>

- **Automatic commit:** easy, but the offset can be saved before your work is done. If the app then crashes, messages can be skipped.
- **Manual commit:** save the offset only after the work succeeds. If the app crashes before saving, the message comes again, so your code must handle repeats.

With parallel processing, never commit an offset past an earlier message that is not finished.

</details>

<details>
<summary>What is a rebalance?</summary>

A rebalance gives partitions to consumers again. It happens when:

- a consumer joins or leaves,
- a consumer crashes or stops sending heartbeats,
- a consumer does not call `poll()` in time,
- the topic subscription or partition count changes.

During a rebalance, reading can pause for a moment. Nothing is lost, because the new owner starts from the last committed offset.

</details>

<details>
<summary>What is the difference between eager and cooperative rebalancing?</summary>

- **Eager:** every consumer gives up all its partitions, then new ones are handed out. The whole group pauses.
- **Cooperative:** consumers keep the partitions that do not need to move. Only the moved ones pause.

Two more helpers: **static membership** (`group.instance.id`) avoids a rebalance when a consumer restarts quickly, and the newer **consumer protocol** (`group.protocol=consumer`) moves assignment work to the broker.

</details>

<details>
<summary>How are partitions shared inside a group?</summary>

The assignment strategy decides this.

- **RangeAssignor:** gives each consumer a block of partitions per topic.
- **RoundRobinAssignor:** hands out partitions one by one.
- **StickyAssignor:** balanced, and keeps old assignments when possible.
- **CooperativeStickyAssignor:** sticky, with cooperative rebalancing.

The default list is `RangeAssignor`, then `CooperativeStickyAssignor`.

</details>

<details>
<summary>What are heartbeats, session timeout, and poll interval?</summary>

- A consumer sends **heartbeats** to the broker to say it is alive.
- If no heartbeat arrives within `session.timeout.ms`, the consumer is removed.
- If `poll()` is not called within `max.poll.interval.ms`, the consumer is also removed, because it looks stuck.

Keep the work done per poll short, or lower `max.poll.records`.

</details>

<details>
<summary>What does auto.offset.reset do?</summary>

It decides where a group starts when it has no saved offset, or the saved offset no longer exists.

- `earliest`: start from the oldest kept message.
- `latest`: start from the end (the default).
- `none`: throw an error.
- `by_duration:<time>`: start from a time in the past, for example `by_duration:PT5S`.

It does not change a valid saved offset. Note: if you add partitions while using `latest`, a consumer can miss records written to the new partition before it notices it. The Kafka docs suggest `by_duration` to avoid this gap.

</details>

<details>
<summary>Which consumer settings matter most?</summary>

These defaults come from the Kafka 4.4 consumer configuration page. Check your version.

| Setting | Default | What it does |
|---|---|---|
| `group.id` | none | Names the consumer group |
| `auto.offset.reset` | `latest` | Where to start without a saved offset |
| `enable.auto.commit` | `true` | Saves offsets in the background |
| `auto.commit.interval.ms` | 5000 | How often auto commit runs |
| `max.poll.records` | 500 | Most records returned by one `poll()` |
| `max.poll.interval.ms` | 300000 | Longest time between `poll()` calls |
| `session.timeout.ms` | 45000 | Time without heartbeats before removal |
| `heartbeat.interval.ms` | 3000 | How often heartbeats are sent |
| `fetch.min.bytes` | 1 | Least data the broker returns per fetch |
| `fetch.max.wait.ms` | 500 | Longest the broker waits for that data |
| `fetch.max.bytes` | 52428800 | Most data per fetch request |
| `max.partition.fetch.bytes` | 1048576 | Most data per partition per fetch |
| `isolation.level` | `read_uncommitted` | Use `read_committed` to hide aborted records |
| `group.instance.id` | none | Makes the consumer a static member |
| `group.protocol` | `classic` | `classic` or the newer `consumer` protocol |
| `security.protocol` | `PLAINTEXT` | `SSL`, `SASL_SSL`, or `SASL_PLAINTEXT` |

</details>

<details>
<summary>What is consumer lag, and how do I check it?</summary>

Lag is the gap between the newest message in a partition and the group's saved offset. A growing lag means consumers are falling behind. It is the main health signal for Kafka.

```bash
bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --describe --group order-fulfillment
```

</details>

## Step 9: Copies of data (replication)

<details>
<summary>What are leader and follower replicas?</summary>

Kafka keeps copies of every partition on different brokers.

- One copy is the **leader**. Producers write to it, and consumers normally read from it.
- The other copies are **followers**. They copy the leader's data.
- If the leader fails, a follower takes over.
- **Replication factor** is the total number of copies, including the leader. Factor 3 means 1 leader and 2 followers.

```mermaid
flowchart TB
    P["Producer"] --> L["Broker 1: leader"]
    L --> F1["Broker 2: follower"]
    L --> F2["Broker 3: follower"]
    C["Consumer"] --> L
```

Replication helps availability. It is not a backup.

</details>

<details>
<summary>What is ISR?</summary>

ISR means **in-sync replicas**: the copies of a partition that are fully caught up with the leader. The leader is always part of the ISR.

With `acks=all`, the leader waits until **every copy currently in the ISR** has the record. The setting `min.insync.replicas` is the **smallest ISR size** that Kafka accepts for a write. If the ISR is smaller than that, the write is rejected.

**Step 1: the setup.**

Topic `orders`, partition 0, replication factor 3, with `min.insync.replicas=2` and `acks=all`:

| Broker | Role | In ISR? |
|---|---|---|
| Broker 1 | Leader | Yes |
| Broker 2 | Follower | Yes |
| Broker 3 | Follower | Yes |

**Step 2: what happens in each situation.**

| Situation | ISR size | Write with `acks=all` | Why |
|---|---:|---|---|
| All 3 brokers healthy | 3 | Succeeds | All 3 copies confirm the write |
| Broker 3 is down or too slow | 2 | Succeeds | ISR size 2 meets the minimum of 2 |
| Brokers 2 and 3 are both down | 1 | **Rejected** | ISR size 1 is below the minimum of 2 |
| Broker 3 catches up again | 2, then 3 | Succeeds | It rejoins the ISR |

When a write is rejected, the producer gets a `NotEnoughReplicasException`. Reads of existing data still work. Only writes are refused. This protects your data (a write is never saved on just one copy), but it costs some availability.

```mermaid
flowchart TB
    P["Producer (acks=all)"] --> L["Broker 1: leader (ISR)"]
    L -->|"copies the record"| F1["Broker 2: follower (ISR)"]
    L -.->|"fell behind, removed from ISR"| F2["Broker 3: follower (out of ISR)"]
    L -->|"ISR size 2 is at least min.insync.replicas=2, so ack"| P
```

**Step 3: how a copy leaves and rejoins the ISR.**

- A follower is removed from the ISR if it does not catch up with the leader within `replica.lag.time.max.ms` (30 seconds by default).
- It rejoins the ISR automatically after it has caught up again.
- If the leader fails, a new leader is chosen from the ISR. This is why no acknowledged data is lost, as long as the copies were in the ISR.

**Step 4: see the ISR of a topic.**

```bash
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --describe --topic orders
```

Example output (shortened):

```text
Topic: orders  Partition: 0  Leader: 1  Replicas: 1,2,3  Isr: 1,2,3
Topic: orders  Partition: 1  Leader: 2  Replicas: 2,3,1  Isr: 2,1
Topic: orders  Partition: 2  Leader: 3  Replicas: 3,1,2  Isr: 3,1,2
```

Partition 1 has only 2 copies in `Isr`, so that broker is behind or down. Writes still work because 2 meets the minimum.

To list partitions that have fewer in-sync copies than expected:

```bash
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --describe --under-replicated-partitions
```

**Step 5: configuration examples.**

Create a topic with the safe setup:

```bash
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic orders --partitions 3 --replication-factor 3 \
  --config min.insync.replicas=2
```

Change it on an existing topic:

```bash
bin/kafka-configs.sh --bootstrap-server localhost:9092 \
  --alter --entity-type topics --entity-name orders \
  --add-config min.insync.replicas=2
```

Broker defaults in `server.properties` (used for topics that do not set their own value):

```properties
default.replication.factor=3
min.insync.replicas=2
replica.lag.time.max.ms=30000
unclean.leader.election.enable=false
```

Producer settings (the default `min.insync.replicas` is 1, so set it on the topic or broker as above):

```properties
acks=all
enable.idempotence=true
delivery.timeout.ms=120000
```

Spring Boot `application.yml`:

```yaml
spring:
  kafka:
    producer:
      acks: all
      properties:
        enable.idempotence: true
        delivery.timeout.ms: 120000
```

**Step 6: handle a rejected write in Java.**

```java
producer.send(record, (metadata, ex) -> {
    if (ex instanceof NotEnoughReplicasException
            || ex instanceof NotEnoughReplicasAfterAppendException) {
        // ISR is smaller than min.insync.replicas.
        // Alert, and retry later or keep the event in an outbox. Do not drop it.
    } else if (ex != null) {
        // other send failure: log and handle
    }
});
```

Good to know:

- `acks=all` on its own is not enough. With `min.insync.replicas=1`, the ISR can shrink to just the leader, and a write is then saved on one copy only.
- The rule of thumb is `min.insync.replicas` = replication factor minus 1, for example 3 and 2.
- Do not set `min.insync.replicas` equal to the replication factor. One broker down would then block all writes.
- Replication helps availability. It is not a backup.
- `unclean.leader.election.enable=true` lets an out-of-sync copy become leader. That can bring the partition back sooner, but acknowledged data can be lost.

</details>

<details>
<summary>What is a good safe setup for important data?</summary>

Broker or topic:

```properties
default.replication.factor=3
min.insync.replicas=2
```

Producer:

```properties
acks=all
enable.idempotence=true
```

This lowers the risk of data loss a lot. It does not make loss impossible. Think about failures that hit many servers at once, disk problems, and human mistakes.

</details>

<details>
<summary>What is unclean leader election?</summary>

It lets a copy that is **not** in the ISR become leader when no in-sync copy is available. The partition comes back sooner, but records can be lost. It is off by default. Turn it on only when availability matters more than data safety, such as for non-critical analytics.

</details>

<details>
<summary>Can Kafka guarantee that no record is ever lost?</summary>

Not in every case. Good settings reduce the risk a lot, but loss can still come from several failures at once, wrong settings, or operator mistakes. Safety depends on the whole path: producer, brokers, consumer, and the final database.

</details>

## Step 10: Delivery guarantees and transactions

<details>
<summary>What are at-most-once, at-least-once, and exactly-once?</summary>

| Type | What happens | Risk |
|---|---|---|
| At-most-once | A message is processed 0 or 1 time | A crash can skip a message |
| At-least-once | A message is processed 1 or more times | A crash can cause a duplicate |
| Exactly-once | The result is saved once, inside a supported boundary | Needs careful design |

- **At-most-once:** save the offset first, then work.
- **At-least-once:** work first, then save the offset. This is the usual choice.

For at-least-once, make your work safe to repeat. Use unique event IDs, database constraints, or an `UPSERT`.

</details>

<details>
<summary>How can duplicates happen even when offsets are committed?</summary>

1. The consumer saves data to the database.
2. The app crashes before saving the Kafka offset.
3. After restart, Kafka sends the message again.
4. The data is saved twice.

The reverse is also a risk. If you save the offset first and crash before saving the data, the work is lost.

**Fix:** use idempotency keys, unique constraints, or an inbox/outbox pattern.

</details>

<details>
<summary>What are Kafka transactions?</summary>

A transaction lets a producer write to several partitions and commit the consumer offsets in one step. Either everything becomes visible, or nothing does.

- Producer setting: `transactional.id`.
- Consumer setting: `isolation.level=read_committed`, so aborted records are hidden.
- Steps: begin, send records, send offsets to the transaction, commit or abort.

Transactions work **inside Kafka**. They do not make an email, an HTTP call, or a database write happen exactly once. For those, use idempotency or the outbox pattern.

</details>

<details>
<summary>What is zombie fencing?</summary>

A "zombie" is an old producer instance that timed out but is still running. When a new instance starts with the same `transactional.id`, Kafka raises a number called the producer epoch. Writes from the old instance are then rejected, so it cannot commit old data.

</details>

## `Step 11: How long Kafka keeps data`

<details>
<summary>What is retention?</summary>

Kafka does not delete a message just because it was read. Retention decides when old data is removed.

```properties
retention.ms=604800000
retention.bytes=-1
cleanup.policy=delete
```

`604800000` ms is 7 days, which is the usual default. `retention.bytes=-1` means no size limit.

Retention helps with replay and recovery, but it is not a backup.

</details>

<details>
<summary>What is log compaction?</summary>

Compaction keeps at least the **latest value for each key**. It suits "current state" topics, such as user profiles.

**Step 1: the key decides the partition.**

Kafka hashes the key and picks the partition: `partition = hash(key) % number of partitions`. The same key always goes to the same partition, so all of its records sit together.

Example with 3 partitions (the hash numbers are made up to keep the example simple):

| Key | hash(key) | hash % 3 | Partition |
|---|---:|---:|---|
| user-1 | 7 | 1 | p1 |
| user-2 | 9 | 0 | p0 |
| user-3 | 11 | 2 | p2 |
| user-4 | 13 | 1 | p1 |

`user-1` and `user-4` land in the same partition (p1). That is fine. One partition can hold many keys.

**Step 2: partition p1 of topic `user-profiles`, before compaction.**

| Partition | Offset | Key | Value | Compaction result |
|---|---:|---|---|---|
| p1 | 0 | user-1 | email=a@example.com | Removed (newer value at offset 2) |
| p1 | 1 | user-4 | email=d@example.com | Removed (newer value at offset 3) |
| p1 | 2 | user-1 | email=new@example.com | Kept (latest for user-1) |
| p1 | 3 | user-4 | email=d-new@example.com | Kept (latest for user-4) |

**Step 3: partition p1 after compaction.**

| Partition | Offset | Key | Value |
|---|---:|---|---|
| p1 | 2 | user-1 | email=new@example.com |
| p1 | 3 | user-4 | email=d-new@example.com |

Offsets are **not renumbered**. The kept records keep offsets 2 and 3, and offsets 0 and 1 are simply gone.

```mermaid
flowchart LR
    subgraph Before["p1 before compaction"]
      B0["0: user-1 = a"] --> B1["1: user-4 = d"] --> B2["2: user-1 = new"] --> B3["3: user-4 = d-new"]
    end
    subgraph After["p1 after compaction"]
      A2["2: user-1 = new"] --> A3["3: user-4 = d-new"]
    end
    Before -->|"cleaner keeps the latest value per key"| After
```

Good to know:

- Compaction runs in the background. Old values can stay for a while before they are removed.
- The newest segment of the log is not compacted yet.
- A record with a key and a **null value** is a tombstone. It tells Kafka to delete that key.
- **Compaction works inside one partition, which is why the key must always go to the same partition.**

```properties
cleanup.policy=compact
```

</details>

<details>
<summary>What is a tombstone?</summary>

A tombstone is a record with a key and a **null value**. It means "this key is deleted". After compaction runs, the older records for that key are removed. The tombstone itself is kept for `delete.retention.ms` (24 hours by default) and then removed too.

**Step 1: the topic before the delete.**

Topic `user-profiles`, partition p1 (the same key always goes to the same partition):

| Partition | Offset | Key | Value |
|---|---:|---|---|
| p1 | 0 | user-1 | email=a@example.com |
| p1 | 1 | user-4 | email=d@example.com |
| p1 | 2 | user-1 | email=new@example.com |

**Step 2: the producer sends a tombstone for `user-1`.**

It uses the same key and a null value. The tombstone is added at the end like any other record:

| Partition | Offset | Key | Value |
|---|---:|---|---|
| p1 | 0 | user-1 | email=a@example.com |
| p1 | 1 | user-4 | email=d@example.com |
| p1 | 2 | user-1 | email=new@example.com |
| p1 | 3 | user-1 | **null** (tombstone) |

**Step 3: compaction runs.**

Compaction removes the older `user-1` values. The tombstone stays, so a consumer that reads the log from the start can still learn that `user-1` was deleted:

| Partition | Offset | Key | Value | Result |
|---|---:|---|---|---|
| p1 | 0 | user-1 | email=a@example.com | Removed |
| p1 | 1 | user-4 | email=d@example.com | Kept (latest for user-4) |
| p1 | 2 | user-1 | email=new@example.com | Removed |
| p1 | 3 | user-1 | null (tombstone) | Kept for now |

**Step 4: `delete.retention.ms` passes and compaction runs again.**

The tombstone is removed too, and `user-1` disappears from the topic:

| Partition | Offset | Key | Value |
|---|---:|---|---|
| p1 | 1 | user-4 | email=d@example.com |

Offsets are **not renumbered**. Offset 1 stays offset 1.

```mermaid
flowchart LR
    S1["Step 1<br/>0: user-1 = a<br/>1: user-4 = d<br/>2: user-1 = new"] -->|"send tombstone"| S2["Step 2<br/>0: user-1 = a<br/>1: user-4 = d<br/>2: user-1 = new<br/>3: user-1 = null"]
    S2 -->|"compaction runs"| S3["Step 3<br/>1: user-4 = d<br/>3: user-1 = null"]
    S3 -->|"delete.retention.ms passes, compaction runs again"| S4["Step 4<br/>1: user-4 = d"]
```

How to send a tombstone in Java:

```java
// same key as before, null value
producer.send(new ProducerRecord<String, String>("user-profiles", "user-1", null));
```

With Spring Kafka:

```java
kafkaTemplate.send("user-profiles", "user-1", null);
```

Good to know:

- The topic must use `cleanup.policy=compact` (or `compact,delete`) for the cleanup to happen.
- Use the **same key**, so the tombstone lands in the same partition as the records it deletes.
- Consumers must handle `null` values. Without a check, `record.value()` can cause a `NullPointerException`.
- A consumer that is offline longer than `delete.retention.ms` can miss the tombstone and never learn about the delete.
- Compaction runs in the background, so old records can stay for a while.

```properties
cleanup.policy=compact
delete.retention.ms=86400000
```

</details>

<details>
<summary>What is the difference between delete and compact?</summary>

| Delete | Compact |
|---|---|
| Removes old data by age or size | Removes older values of the same key |
| Good for event history in a time window | Good for latest-state topics |
| Does not keep the last value of each key | Keeps the last value of each key |

You can use both with `cleanup.policy=compact,delete`.

</details>

## Step 12: Kafka tools and ecosystem

<details>
<summary>What are the Kafka APIs?</summary>

1. **Producer API:** send records to topics.
2. **Consumer API:** read records from topics.
3. **Streams API:** read topics, change or combine the data, and write new topics.
4. **Connect API:** move data between Kafka and other systems.
5. **Admin API:** create and manage topics, groups, and settings.

</details>

<details>
<summary>What is Kafka Connect?</summary>

Kafka Connect moves data in and out of Kafka using ready-made connectors.

- **Source connector:** brings data into Kafka, such as from a database.
- **Sink connector:** sends data out of Kafka, such as to object storage or a database.

Connect handles parallel work and offsets for you.

</details>

<details>
<summary>What is Kafka Streams?</summary>

A Java library for processing streams: filter, map, group, join, count, and write new topics. It runs inside your own application. **ksqlDB** is a similar tool that uses SQL on a separate server.

</details>

<details>
<summary>What is a schema registry?</summary>

A schema registry stores and versions the schema (shape) of your events, such as Avro, Protobuf, or JSON Schema. It checks that new versions stay compatible. Producers send a schema ID instead of the full schema, and consumers look it up. It is usually part of the wider Kafka ecosystem, not the broker itself.

**Safe schema changes:** add optional fields with defaults. Do not change the meaning or type of an old field. Decide whether you need backward, forward, or full compatibility.

</details>

<details>
<summary>What is Change Data Capture (CDC)?</summary>

CDC reads changes from a database (insert, update, delete) and sends them to Kafka as events. A tool such as Debezium does this using Kafka Connect. Other systems, such as search indexes and data warehouses, then stay up to date.

</details>

<details>
<summary>What is MirrorMaker 2?</summary>

It copies data from one Kafka cluster to another. It is used for copies across regions, migrations, and disaster recovery. It is built on Kafka Connect and also copies topic settings and consumer group offsets.

</details>

## Step 13: Set up Kafka on your computer

<details>
<summary>Is ZooKeeper required?</summary>

No. Older Kafka used ZooKeeper to manage metadata. Modern Kafka uses **KRaft**, where Kafka's own controllers do this job. Kafka 4.x runs only on KRaft.

| Old (ZooKeeper) | Now (KRaft) |
|---|---|
| A separate ZooKeeper cluster | No ZooKeeper |
| ZooKeeper stores metadata | Kafka controllers store metadata |
| `--zookeeper` commands | `--bootstrap-server` commands |

Old tutorials that use `--zookeeper` or `zookeeper-server-start.sh` are out of date. Follow the quickstart for your exact Kafka version.

</details>

<details>
<summary>How do I start a local broker?</summary>

In outline (check the quickstart, because the `format` flags change between versions):

```bash
KAFKA_CLUSTER_ID="$(bin/kafka-storage.sh random-uuid)"
bin/kafka-storage.sh format --standalone -t $KAFKA_CLUSTER_ID -c config/server.properties
bin/kafka-server-start.sh config/server.properties
```

Kafka needs a supported Java version.

</details>

<details>
<summary>How do I create a topic and send my first messages?</summary>

```bash
# 1. Create a topic
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic orders --partitions 3 --replication-factor 1

# 2. Look at it
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --describe --topic orders

# 3. Send keyed messages (type key:value and press Enter)
bin/kafka-console-producer.sh --bootstrap-server localhost:9092 \
  --topic orders --property parse.key=true --property key.separator=:

# 4. Read them from the start
bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 \
  --topic orders --from-beginning --property print.key=true
```

Try typing:

```text
ORD-1:{"eventType":"OrderCreated","orderId":"ORD-1"}
ORD-2:{"eventType":"OrderCreated","orderId":"ORD-2"}
```

Replication factor 1 is only for local practice. It gives no safety copies.

</details>

<details>
<summary>How do I change a topic's settings or partitions?</summary>

```bash
# Keep data for 3 days
bin/kafka-configs.sh --bootstrap-server localhost:9092 \
  --alter --entity-type topics --entity-name orders \
  --add-config retention.ms=259200000

# Show the settings
bin/kafka-configs.sh --bootstrap-server localhost:9092 \
  --describe --entity-type topics --entity-name orders

# Increase partitions to 6
bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --alter --topic orders --partitions 6
```

You can add partitions but never remove them. Adding partitions changes where a key goes, so ordering for a key can be affected. Plan the count carefully.

</details>

## Step 14: Write Kafka code in Java

<details>
<summary>Which dependency do I need?</summary>

```xml
<dependency>
    <groupId>org.apache.kafka</groupId>
    <artifactId>kafka-clients</artifactId>
    <version>${kafka.version}</version>
</dependency>
```

Use a client version that matches your cluster. Do not copy an old version from a tutorial.

</details>

<details>
<summary>How do I write a Java producer?</summary>

```java
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.serialization.StringSerializer;
import java.util.Properties;

public class OrderProducer {
    public static void main(String[] args) {
        Properties props = new Properties();
        props.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092");
        props.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
        props.put(ProducerConfig.ACKS_CONFIG, "all");
        props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, "true");
        props.put(ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG, "120000");
        props.put(ProducerConfig.LINGER_MS_CONFIG, "10");
        props.put(ProducerConfig.COMPRESSION_TYPE_CONFIG, "lz4");

        try (KafkaProducer<String, String> producer = new KafkaProducer<>(props)) {
            // orderId is the key, so one order's events stay in one partition
            ProducerRecord<String, String> record = new ProducerRecord<>(
                "orders", "ORD-9001", "{\"eventType\":\"OrderCreated\",\"orderId\":\"ORD-9001\"}");

            producer.send(record, (metadata, ex) -> {
                if (ex != null) {
                    ex.printStackTrace();   // log, alert, or retry
                } else {
                    System.out.printf("topic=%s partition=%d offset=%d%n",
                        metadata.topic(), metadata.partition(), metadata.offset());
                }
            });
            producer.flush();
        }
    }
}
```

`send()` is asynchronous. Always check the callback, or a failed send goes unnoticed. Do not call `.get()` on every send in a busy app. It makes sending slow.

</details>

<details>
<summary>How do I write a Java consumer?</summary>

```java
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.serialization.StringDeserializer;
import java.time.Duration;
import java.util.List;
import java.util.Properties;

public class OrderConsumer {
    public static void main(String[] args) {
        Properties props = new Properties();
        props.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092");
        props.put(ConsumerConfig.GROUP_ID_CONFIG, "order-fulfillment");
        props.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class.getName());
        props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class.getName());
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        props.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");
        props.put(ConsumerConfig.MAX_POLL_RECORDS_CONFIG, "200");

        try (KafkaConsumer<String, String> consumer = new KafkaConsumer<>(props)) {
            consumer.subscribe(List.of("orders"));
            while (true) {
                ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));
                for (ConsumerRecord<String, String> r : records) {
                    System.out.printf("key=%s value=%s partition=%d offset=%d%n",
                        r.key(), r.value(), r.partition(), r.offset());
                    // do work that is safe to repeat
                }
                if (!records.isEmpty()) {
                    consumer.commitSync();   // save the bookmark after the work is done
                }
            }
        }
    }
}
```

If the app crashes after the work but before `commitSync()`, Kafka sends the records again. That is why the work must be safe to repeat.

</details>

<details>
<summary>How do I create a topic from Java?</summary>

```java
import org.apache.kafka.clients.admin.*;
import java.util.*;

Properties props = new Properties();
props.put(AdminClientConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092");

try (Admin admin = Admin.create(props)) {
    NewTopic orders = new NewTopic("orders", 3, (short) 1)   // use 3 replicas in production
        .configs(Map.of("retention.ms", "604800000"));
    admin.createTopics(List.of(orders)).all().get();
}
```

</details>

<details>
<summary>How do I read old messages again (replay)?</summary>

Move the group's offset back, then restart the consumers. Replay only works while the messages are still kept, and your processing must be safe to repeat.

```bash
# Check first (the group must be stopped)
bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group analytics --topic orders \
  --reset-offsets --to-earliest --dry-run

# Then apply
bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group analytics --topic orders \
  --reset-offsets --to-earliest --execute
```

In code, you can use `consumer.seekToBeginning(...)` or `consumer.seek(partition, offset)`.

</details>

<details>
<summary>How do I write a Kafka-to-Kafka exactly-once loop?</summary>

```java
producerProps.put(ProducerConfig.TRANSACTIONAL_ID_CONFIG, "order-processor-1");
consumerProps.put(ConsumerConfig.ISOLATION_LEVEL_CONFIG, "read_committed");
consumerProps.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");

producer.initTransactions();
consumer.subscribe(List.of("orders"));

while (true) {
    ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));
    if (records.isEmpty()) continue;

    producer.beginTransaction();
    try {
        Map<TopicPartition, OffsetAndMetadata> offsets = new HashMap<>();
        for (ConsumerRecord<String, String> r : records) {
            producer.send(new ProducerRecord<>("order-results", r.key(), transform(r.value())));
            offsets.put(new TopicPartition(r.topic(), r.partition()),
                        new OffsetAndMetadata(r.offset() + 1));   // next offset to read
        }
        producer.sendOffsetsToTransaction(offsets, consumer.groupMetadata());
        producer.commitTransaction();              // output and offsets saved together
    } catch (ProducerFencedException e) {
        producer.close();                          // a newer instance took over
        throw e;
    } catch (Exception e) {
        producer.abortTransaction();               // nothing becomes visible
    }
}
```

This covers Kafka to Kafka only. A database or email call inside the loop still needs its own protection against repeats.

</details>

## Step 15: Use Kafka with Spring Boot

<details>
<summary>How do I set up Spring Boot?</summary>

Add the dependency and let Spring Boot choose a compatible version:

```xml
<dependency>
    <groupId>org.springframework.kafka</groupId>
    <artifactId>spring-kafka</artifactId>
</dependency>
```

`application.yml`:

```yaml
spring:
  kafka:
    bootstrap-servers: localhost:9092

    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
      acks: all
      properties:
        enable.idempotence: true
        delivery.timeout.ms: 120000
        compression.type: lz4

    consumer:
      group-id: order-fulfillment
      auto-offset-reset: earliest
      enable-auto-commit: false
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        spring.json.trusted.packages: "com.example.events"

    listener:
      ack-mode: record
      concurrency: 3     # up to 3 consumer threads, never more than the partition count
```

Producer and consumer must agree on the event type. In production, always list trusted packages. Never accept any Java class.

</details>

<details>
<summary>How do I create the topic and the event class?</summary>

```java
@Configuration
public class KafkaTopicConfig {
    @Bean
    public NewTopic ordersTopic() {
        return TopicBuilder.name("orders").partitions(3).replicas(1).build();
    }
}
```

```java
package com.example.events;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderCreatedEvent(
        String eventId,
        String orderId,
        String customerId,
        BigDecimal amount,
        Instant occurredAt
) {}
```

</details>

<details>
<summary>How do I send events with KafkaTemplate?</summary>

```java
@Service
public class OrderEventPublisher {
    private final KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate;

    public OrderEventPublisher(KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publish(OrderCreatedEvent event) {
        kafkaTemplate.send("orders", event.orderId(), event)   // orderId is the key
            .whenComplete((result, error) -> {
                if (error != null) {
                    // log, count, and alert. Do not ignore it.
                    return;
                }
                var m = result.getRecordMetadata();
                System.out.printf("Sent to %s-%d offset %d%n", m.topic(), m.partition(), m.offset());
            });
    }
}
```

Always watch the result. For critical events, think about using an outbox (Step 17).

</details>

<details>
<summary>How do I read events with @KafkaListener?</summary>

```java
@Component
public class OrderEventListener {

    @KafkaListener(topics = "orders", groupId = "order-fulfillment")
    public void onOrderCreated(OrderCreatedEvent event) {
        // 1. Check the event is valid.
        // 2. Do work that is safe to repeat.
        // 3. Throw an exception if it should be retried.
        System.out.println("Received order: " + event.orderId());
    }
}
```

Using Kafka does not make a listener exactly-once. Add error handling, retries, a dead-letter topic, monitoring, and safe-to-repeat work.

</details>

<details>
<summary>How do I add retries and a dead-letter topic?</summary>

```java
@Configuration
public class KafkaErrorConfig {
    @Bean
    public DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
        // retry 3 times, 1 second apart, then publish the record to <topic>.DLT
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template);
        return new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 3));
    }
}
```

```mermaid
flowchart TD
    T["orders topic"] --> L["Listener"]
    L -->|"success"| OK["Offset saved"]
    L -->|"temporary failure"| R["Retry with backoff"]
    R -->|"success"| OK
    R -->|"retries used up"| D["orders.DLT"]
    D --> I["Inspect, fix, replay"]
```

Spring Boot applies this handler to its listeners. Exact APIs depend on the Spring Kafka version.

</details>

## Step 16: Configuration cheat sheet

<details>
<summary>Which broker and topic settings matter most?</summary>

| Setting | Typical default | What it does |
|---|---|---|
| `num.partitions` | 1 | Partitions for auto-created topics |
| `default.replication.factor` | 1 | Copies for auto-created topics. Use 3 in production |
| `min.insync.replicas` | 1 | Copies needed for a write with `acks=all`. Use 2 with factor 3 |
| `retention.ms` / `log.retention.hours` | 7 days | How long data is kept |
| `retention.bytes` | -1 | Size limit per partition |
| `cleanup.policy` | `delete` | `delete`, `compact`, or both |
| `segment.bytes` | 1 GiB | Size of one log file segment |
| `message.max.bytes` / `max.message.bytes` | about 1 MB | Largest record batch allowed |
| `unclean.leader.election.enable` | `false` | Lets an out-of-sync copy lead. Can lose data |
| `auto.create.topics.enable` | `true` | Turn off in production so typos do not create topics |
| `delete.retention.ms` | 24 hours | How long tombstones are kept |

Check the topic and broker configuration pages for your version. If you need bigger messages, check every limit: producer, broker, topic, and consumer fetch size.

</details>

<details>
<summary>What is the maximum message size?</summary>

About 1 MB by default. You can raise it, but it is better to keep messages small. For large files, store the file in object storage such as S3 and send only its location through Kafka.

</details>

## Step 17: Build reliable applications

<details>
<summary>How do I stop duplicate processing in a consumer (idempotent consumer)?</summary>

Save the ID of each processed event. Skip an event if you have seen it. Do the business change and the ID save in the **same database transaction**.

```java
@Transactional
public void handle(OrderCreatedEvent event) {
    if (processedEvents.existsById(event.eventId())) {
        return;                                       // already done, skip it
    }
    inventoryService.reserve(event);                  // business change
    processedEvents.save(new ProcessedEvent(event.eventId()));
}
```

A unique constraint on `eventId` protects you even if two instances run at the same time. An `UPSERT` on a business key works the same way.

</details>

<details>
<summary>How do I save to a database and publish to Kafka safely (outbox pattern)?</summary>

Doing both separately can go wrong. If the database saves but Kafka fails, the change has no event. If Kafka succeeds but the database fails, there is an event for a change that never happened.

The **outbox pattern** fixes this. Write the business change and an outbox row in **one database transaction**. A separate publisher (or a CDC tool) then sends the outbox rows to Kafka.

```mermaid
sequenceDiagram
  participant App as Order service
  participant DB as Database
  participant Relay as Outbox publisher or CDC
  participant K as Kafka
  App->>DB: one transaction: save order and outbox row
  Relay->>DB: read new outbox rows
  Relay->>K: publish OrderCreated
  K-->>Relay: acknowledged
  Relay->>DB: mark row as sent
```

The publisher can send a row more than once, so consumers must still be safe to repeat.

</details>

<details>
<summary>How do I handle failures, retries, and bad messages?</summary>

| Problem | What to do |
|---|---|
| Database is down for a short time | Retry a few times with a growing wait |
| A dependency is rate-limiting you | Retry after a delay |
| The event has an invalid shape | Send to the dead-letter topic and alert |
| A business rule rejects the event | Record the rejection. Do not retry forever |
| A "poison" message keeps failing | Move it to the dead-letter topic, fix, and replay on purpose |

Do not retry again and again with no limit. It can block a partition and make an outage worse. A separate retry topic keeps delayed retries away from the main flow, but it adds complexity and can change ordering. Add a little random delay (jitter) to retries so many clients do not retry at the same moment.

</details>

## Step 18: Make Kafka fast

<details>
<summary>Why is Kafka fast?</summary>

- **Sequential writes:** adding to the end of a log avoids slow disk seeks.
- **OS page cache:** recent data is often served from memory.
- **Zero-copy:** data goes from the cache to the network without extra copying.
- **Batching and compression:** many records travel in one request.
- **Partitions:** work is spread over brokers and consumers.

</details>

<details>
<summary>How do I tune producers?</summary>

- Raise `batch.size` and `linger.ms` for more throughput. Lower them for less delay.
- Use compression after testing the CPU and network trade-off.
- Send asynchronously and check the results.
- Pick a key that spreads load evenly.
- Keep records small. Store big files elsewhere.

</details>

<details>
<summary>How do I tune consumers?</summary>

- Make sure processing can keep up with the incoming rate.
- Tune `max.poll.records` and `fetch.min.bytes` for the right batch size.
- Call `poll()` often enough to stay inside `max.poll.interval.ms`.
- Add consumers only if there are free partitions and the database or API can take the load.
- Write to the database in batches when it is safe.
- Watch lag **per partition**, not just the group average.

</details>

<details>
<summary>How many partitions should I create?</summary>

Start with this estimate:

`partitions = target throughput / throughput one consumer can handle`

Then add some room for growth (often 2 to 3 times). Check it against consumer speed, broker CPU, disk and network, copy traffic, and rebalance time. Adding partitions later changes where keys go. Test with real traffic.

</details>

<details>
<summary>What is a hot partition, and how do I fix it?</summary>

A hot partition gets much more traffic than the others, usually because a few keys are very busy. More consumers will not help, because one consumer owns one partition.

Fixes:

- Pick a better key, or a combined key (for example ad ID plus region).
- Add a random "salt" to a busy key, if consumers can combine results later.
- Use no key when order does not matter.
- Add partitions with a plan, or move the busy workload to its own topic.
- Slow down the producer when lag is high (back pressure).

</details>

<details>
<summary>What are BufferExhaustedException and OutOfMemoryError?</summary>

- **BufferExhaustedException (producer):** the send buffer (`buffer.memory`) is full because records are produced faster than they are sent. Slow the producer, enlarge the buffer, or fix a slow broker.
- **OutOfMemoryError (consumer):** often caused by very large messages or large fetch settings. Lower `max.poll.records`, `fetch.max.bytes`, and `max.partition.fetch.bytes`, and keep messages small.

</details>

## Step 19: Keep Kafka safe and healthy

<details>
<summary>How do I secure a Kafka cluster?</summary>

1. **Encryption (TLS):** protects data on the network.
2. **Authentication:** SASL (SCRAM, OAUTHBEARER, Kerberos) or TLS certificates prove who a client is.
3. **Authorization (ACLs):** decide who can read, write, or manage topics and groups.
4. **Network rules:** expose only the listeners you need.
5. **Secrets:** keep passwords and keys out of source control, and rotate them.
6. **Audit:** watch failed logins and denied requests.

Use a separate identity for each application. Never expose an unauthenticated plaintext listener to an untrusted network.

</details>

<details>
<summary>What should I monitor?</summary>

| Signal | What it tells you |
|---|---|
| Consumer lag | Consumers are falling behind |
| Records in and out per second | Traffic level |
| Request latency | Broker and client response time |
| Under-replicated partitions | Copies are not caught up |
| Under-min-ISR partitions | Writes may be refused |
| Offline partitions | No usable leader |
| ISR shrink and expand rate | Unstable replication |
| Disk usage and latency | Storage pressure |
| Network throughput | Network limits |
| JVM heap and GC pauses | Java memory pressure |
| Rebalance rate and time | Unstable consumer groups |
| Failed produce and fetch requests | Client or broker errors |
| Dead-letter topic volume | Messages failing to process |

</details>

<details>
<summary>How do I fix growing consumer lag?</summary>

1. Find the topics, partitions, and consumers that are affected, and when it began.
2. Compare the incoming rate with the processing rate.
3. Look for a hot partition, slow database or API calls, repeated retries, frequent rebalances, and CPU or GC pressure.
4. Add consumers only if free partitions exist and the downstream system can cope.
5. Use limited retries and a dead-letter topic so a retry storm does not start.
6. Find the real cause (new deployment, schema change, traffic spike, bad message). Alert on both lag and processing rate.

</details>

<details>
<summary>What do I check for other common problems?</summary>

**Under-replicated partitions**
- Check broker health, disk, network, and replication metrics.
- Do not lower durability settings as a quick fix.

**Producer timeouts**
- Check broker availability, leaders, network, and DNS.
- Check the ISR and `min.insync.replicas`.
- Review request and delivery timeouts.

**Frequent rebalances**
- Check for crashes, deployments, and long processing between polls.
- Review heartbeat and session settings, and consider static membership.

</details>

<details>
<summary>How do I add a broker, restart safely, and balance load?</summary>

- **Add a broker:** give it a unique ID and start it. It does not get existing partitions on its own. Use `kafka-reassign-partitions.sh` to move some partitions to it. The new broker first follows, copies the data, joins the ISR, and then an older copy is removed.
- **Rolling restart:** restart one broker at a time. Wait until it is back in the ISR for all its partitions before moving to the next. A controlled shutdown first moves leaders away, so each partition is unavailable only for a moment.
- **Leader skew:** one broker leads too many partitions. Run preferred leader election, or turn on `auto.leader.rebalance.enable`.
- **Broker skew:** one broker holds more partitions than average. Move partitions with the reassignment tool.

</details>

<details>
<summary>What are quotas, rack awareness, and geo-replication?</summary>

- **Quotas:** limit how much data or request time a client may use, so one application cannot take all broker resources.
- **Rack awareness:** label brokers with `broker.rack` so copies are spread across racks or zones. Clients can set `client.rack` to read from a nearby copy.
- **Geo-replication:** copy data between clusters in different regions using MirrorMaker 2.

</details>

## Step 20: Compare tools, use cases, and design

<details>
<summary>Kafka vs RabbitMQ</summary>

| Basis | Kafka | RabbitMQ |
|---|---|---|
| Main idea | Distributed event log | Message broker with exchanges and queues |
| Delivery | Consumers pull batches | Broker pushes messages (with a prefetch limit) |
| After reading | Kept until retention ends | Removed after acknowledgement |
| Replay | Yes, by moving the offset | Not the normal model |
| Fan-out | Separate consumer groups | Exchanges and several queues |
| Ordering | Per partition | Per queue (a single consumer sees queue order) |
| Priorities | Not supported | Supported |
| Best for | Event pipelines, analytics, replay | Task queues, flexible routing, request and reply |

</details>

<details>
<summary>Kafka vs JMS, Redis, and Flume</summary>

| Tool | Main difference from Kafka |
|---|---|
| **JMS** | A Java API standard, not one product. Often push-based, and messages are removed after acknowledgement. Kafka keeps messages and handles larger volumes. |
| **Redis (pub/sub or Streams)** | Memory-based and simpler. Plain pub/sub keeps nothing. Kafka stores data on disk with copies and long retention. |
| **Flume** | Built to move log data into Hadoop with a push model. Kafka is a general, scalable streaming platform. |

</details>

<details>
<summary>Where is Kafka used in the real world?</summary>

1. **Messaging:** decouple services and buffer work.
2. **Website activity tracking:** page views, searches, and clicks.
3. **Metrics and monitoring:** collect numbers from many apps.
4. **Log aggregation:** gather logs in one place.
5. **Stream processing:** change, join, and count events as they arrive.
6. **Event sourcing:** keep a history of every change.
7. **Change Data Capture:** share database changes with other systems.
8. **Data integration:** connect databases, data lakes, warehouses, and search.
9. **Fraud detection:** combine payment, account, and device events fast.
10. **IoT:** take in large amounts of sensor data.

</details>

<details>
<summary>Design example: an event-driven order system</summary>

**Goal:** accept orders without calling every service directly, let services work on their own, and avoid duplicate effects.

```mermaid
flowchart LR
    O["Order service"] -->|"OrderCreated"| K[("Kafka")]
    K --> P["Payment"]
    K --> I["Inventory"]
    K --> N["Notification"]
    K --> A["Analytics"]
    P -->|"PaymentAuthorized"| K
    I -->|"StockReserved"| K
    K --> S["Shipping"]
```

| Topic | Key | Example event |
|---|---|---|
| `orders` | `orderId` | `OrderCreated` |
| `payments` | `orderId` | `PaymentAuthorized`, `PaymentFailed` |
| `inventory` | `orderId` or `sku` | `StockReserved`, `StockRejected` |
| `notifications` | `customerId` | `OrderConfirmationRequested` |

If stock changes must stay in order per product across many orders, use `sku` as the key for the inventory topic.

**Flow:**

1. The Order API saves the order and an outbox row in one database transaction.
2. The outbox publisher sends `OrderCreated` to Kafka.
3. The Payment group handles it and sends the payment result.
4. The Inventory group reserves stock and sends the result.
5. Order logic updates the order from those results.
6. The Notification group tells the customer.
7. The Analytics group builds reports from the same stream.

**Key decisions:**

- Stable event IDs and versioned schemas.
- `orderId` as the key for order steps.
- Replication factor, `acks`, and `min.insync.replicas` that match how important the data is.
- Consumers that are safe to repeat.
- Clear retry and dead-letter rules.
- Alerts on lag and failed events.
- Retention long enough for replay and legal needs.
- Do not count on Kafka alone to make emails or payments happen once.

</details>

<details>
<summary>Kafka or a synchronous REST call?</summary>

Choose Kafka when the sender should not wait, several services need the same event, work should be buffered, or you want replay. Choose REST when the caller needs an answer right now, such as checking a payment. Do not add Kafka just to hide a slow service.

If you switch a call to asynchronous, the caller gets "accepted" instead of the final result. You then need event contracts, correlation and idempotency IDs, a way to show status, retries, a dead-letter topic, monitoring, and clear expectations of eventual consistency.

</details>

## Step 21: Practice with interview questions

<details>
<summary>1. A consumer updates the database but crashes before committing its offset. What happens?</summary>

The record is delivered again. Make the database change safe to repeat, for example with a unique event ID and a "processed events" table saved in the same database transaction.

</details>

<details>
<summary>2. Producer throughput is low. What do you check?</summary>

Batch size, `linger.ms`, compression, key and partition spread, producer CPU, broker latency, network, and the `acks` setting.

</details>

<details>
<summary>3. Consumer lag keeps growing. What do you check?</summary>

Processing time, slow downstream calls, consumer errors, a hot partition, the number of partitions and consumers, how often rebalances happen, and the poll and fetch settings.

</details>

<details>
<summary>4. One partition gets most of the traffic. Why?</summary>

A busy key or a poorly spread key sends too much traffic to one partition. Review the key choice and traffic spread.

</details>

<details>
<summary>5. I added a broker but it holds no data. Why?</summary>

Kafka does not move existing partitions to a new broker on its own. Use partition reassignment to spread replicas and leaders.

</details>

<details>
<summary>6. Can I add partitions later? Can I remove them?</summary>

You can add them, but keys may then map to different partitions, so ordering for a key can be affected. You cannot reduce the partition count with the normal alter command.

</details>

<details>
<summary>7. How do I avoid losing an event when I write to a database and to Kafka?</summary>

Use the transactional outbox pattern, or a suitable CDC tool. Do not make two separate writes.

</details>

<details>
<summary>8. Does replication factor 3 mean two brokers can fail with no impact?</summary>

Not by itself. It depends on the ISR, the `acks` setting, `min.insync.replicas`, replica placement, and the exact failure. With `acks=all` and `min.insync.replicas=2`, writes are refused when fewer than two in-sync copies remain.

</details>

<details>
<summary>9. Does Kafka guarantee global order across partitions?</summary>

No. Use one partition if you truly need a strict topic-wide order, and accept the speed limit. Otherwise use a business key and accept per-key order.

</details>

<details>
<summary>10. How do I handle a poison message?</summary>

Retry a limited number of times, move the message to a dead-letter topic with the error details, alert, fix the cause, and replay on purpose.

</details>

<details>
<summary>11. How do I scale consumers?</summary>

Make sure the topic has enough partitions, add consumers to the group up to the partition count, and check that the database or API can handle the extra load.

</details>

<details>
<summary>12. When would you not use Kafka?</summary>

For simple low-volume task queues, complex per-message routing or priorities, request and reply calls, or when running Kafka costs more effort than it is worth.

</details>

<details>
<summary>Quick revision checklist</summary>

- A topic is split into partitions. A partition is an ordered log.
- Offsets are only unique inside one partition.
- Keys choose the partition and keep related events in order.
- Consumer groups share partitions. Separate groups read independently.
- Reading does not delete a message. Retention and compaction control cleanup.
- Replication factor counts the leader plus the followers.
- ISR is the set of copies that are caught up. `acks=all` works with `min.insync.replicas`.
- At-least-once means duplicates are possible, so make consumers idempotent.
- Kafka transactions cover Kafka records and offsets, not outside systems.
- KRaft is the current design. ZooKeeper guides are old.
- Watch lag, ISR health, offline partitions, latency, disk, network, and rebalances.
- New brokers do not take old partitions on their own.
- Plan retries, dead-letter topics, schema changes, security, and retention before going live.
- **Interview tip:** mention partitions for scale, keys for ordering, consumer groups for parallelism, and lag for health.

</details>

|  |  |
| :--: | :--: |
| ![](/gif/codetrove_kafka_use_cases.gif) | ![](/svg/kafka_use_cases_codetrove.svg) |

## Official references

- [Kafka use cases](https://kafka.apache.org/44/getting-started/uses/)
- [Consumer and share consumer configs](https://kafka.apache.org/44/configuration/consumer-configs/)
- [Kafka design](https://kafka.apache.org/44/design/design/)
- [KRaft vs ZooKeeper](https://kafka.apache.org/44/getting-started/zk2kraft/)
- [Quickstart](https://kafka.apache.org/44/getting-started/quickstart/)
- [Producer configs](https://kafka.apache.org/44/configuration/producer-configs/)
- [Topic configs](https://kafka.apache.org/44/configuration/topic-configs/)
- [Security overview](https://kafka.apache.org/44/security/security-overview/)
- [Kafka Connect](https://kafka.apache.org/44/kafka-connect/)
- [Kafka Streams](https://kafka.apache.org/44/streams/)

> Code and settings are examples. Check defaults and APIs against the exact Kafka and Spring Kafka versions you use.