import {p,code,table,diagram,qa,refs,warn,section} from './lesson-helpers.mjs';

function lesson(lessons,slug){
  const found=lessons.find(l=>l.slug===slug);
  if(!found) throw Error('Reference expansion: missing lesson '+slug);
  return found;
}
function appendUnique(target,newSections){
  const ids=new Set(target.sections.map(s=>s.id));
  for(const s of newSections){
    if(ids.has(s.id)) throw Error('Reference expansion: duplicate section '+target.slug+'#'+s.id);
    target.sections.push(s); ids.add(s.id);
  }
}

/*
 * Original Architect Academy teaching expansion informed by the topic coverage in
 * karanpratapsingh/system-design. It intentionally does not reproduce that text.
 * Each section is framed around architecture decisions, failure boundaries and
 * evidence expected from a senior/architect-level design.
 */
export function expandFromSystemDesignReference(lessons){
  const networking=lesson(lessons,'networking');
  appendUnique(networking,[
    section('edge-proxies-cdn','Reverse proxies, gateways and CDNs are different control points',
      p('A client-facing request often crosses several intermediaries before application code. Treat each hop as an explicit control point rather than calling all of them “the load balancer.” A CDN is primarily an edge cache and delivery network; a reverse proxy fronts origins and can terminate TLS or route requests; an API gateway adds API-oriented policy such as authentication, quotas and transformation; a load balancer distributes eligible traffic among targets. Products can combine these roles, but the architecture responsibilities remain distinct.')+
      table(['Control point','Use it when','Architect must decide'],[
        ['CDN / edge cache','Static or cacheable content should be served near users','Cache key, TTL, invalidation, private-data rules, origin shielding'],
        ['Reverse proxy','Origins need a controlled public front door','TLS termination, routing, headers, request limits, trusted proxy chain'],
        ['API gateway','APIs need centralized consumer policy','Authentication boundary, quotas, version routing, transformation and failure behavior'],
        ['Load balancer','Several healthy targets can serve the same traffic','L4/L7 choice, health semantics, affinity, draining and zone/region behavior']
      ])+
      p('Do not add layers merely because a reference architecture contains them. Every intermediary adds configuration, observability and failure modes. For example, a retrying gateway in front of a retrying service can multiply attempts; a CDN with the wrong cache key can cross tenant or authorization boundaries; sticky sessions can hide state that should have been externalized.')+
      qa([['Advanced','When is a CDN unsafe for an API response?','When cacheability, identity or invalidation cannot be expressed safely. Authorization-sensitive data needs an explicit cache key and policy; otherwise bypass edge caching rather than risk serving one caller’s representation to another.'],['Intermediate','Why distinguish gateway from load balancer if one managed product can do both?','Because the decisions are different. Consumer policy, authentication and quotas have different ownership and failure semantics from target selection and health. Keeping the responsibilities explicit prevents accidental coupling.']])+
      refs([['https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching','MDN HTTP caching','cache freshness, validation and shared-cache behavior.'],['https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html','AWS Application Load Balancer','L7 routing, targets and health behavior.'],['https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html','Amazon API Gateway','API front-door capabilities and controls.']])
    ),
    section('realtime-transports','Choose polling, SSE or WebSocket from the interaction contract',
      p('Real-time is not a protocol requirement; it is a latency and interaction requirement. Start with who initiates updates, whether communication is one-way or bidirectional, how frequently state changes, what reconnect means and whether every intermediate update must be delivered. Then choose the simplest transport that satisfies those semantics.')+
      table(['Technique','Good fit','Important cost / boundary'],[
        ['Periodic polling','Infrequent updates; simple infrastructure','Repeated empty requests and freshness bounded by poll interval'],
        ['Long polling','Server events are occasional but lower latency is useful','Connection churn, timeout/reconnect behavior and per-request overhead'],
        ['Server-Sent Events','Server-to-browser event stream; client commands remain ordinary HTTP','Unidirectional stream, reconnect/event identity and proxy buffering'],
        ['WebSocket','Frequent bidirectional interaction such as chat/presence/live control','Long-lived connection capacity, heartbeat, routing, reconnect and application-level delivery semantics']
      ])+
      p('A persistent connection does not make delivery durable. If a WebSocket server dies after accepting a command, business recovery still depends on durable state and identity. Likewise, reconnecting a live-feed client needs a defined catch-up contract: latest snapshot, events after a cursor, or “best effort from now.” State that contract before discussing socket servers.')+
      diagram(['Interaction requirement','Transport choice','Connection lifecycle','Durable business state','Reconnect / catch-up'], 'Transport handles movement of bytes; business correctness remains an application protocol.')+
      qa([['Intermediate','Why not use WebSockets for every live screen?','They introduce long-lived connection state, heartbeats, reconnect and routing concerns. If updates are one-way and modest, SSE or even bounded polling can be simpler and easier to operate.'],['Advanced','What must be designed beyond the WebSocket handshake?','Authentication lifetime, connection ownership, backpressure, message identity/order, reconnect, catch-up, deployment draining and what happens when business processing succeeds but the socket response is lost.']])+
      refs([['https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API','MDN WebSocket API','bidirectional browser connections.'],['https://html.spec.whatwg.org/multipage/server-sent-events.html','WHATWG Server-Sent Events','EventSource stream and reconnect model.']])
    )
  ]);

  const databases=lesson(lessons,'databases');
  appendUnique(databases,[
    section('storage-selection-matrix','Select storage from access paths, invariants and lifecycle',
      p('“SQL versus NoSQL” is too coarse for architecture. Write the dominant operations first: key lookup, range scan, relational join, conditional update, full-text search, graph traversal, time-window aggregation, blob retrieval or geo-nearby query. Then state the invariant and transaction boundary those operations must preserve. A datastore is a fit when its native access and correctness model make the important paths simple and observable—not because its category is fashionable.')+
      table(['Need','Likely starting model','Question that can disqualify it'],[
        ['Relational invariants + flexible queries','Relational database','Can the write set and contention fit the transaction/scale model?'],
        ['Known key access at very high scale','Key-value / wide-column','Will key distribution create hot partitions or awkward secondary access?'],
        ['Aggregate-shaped records','Document database','Do cross-document invariants or joins dominate the real workload?'],
        ['Text relevance / faceting','Search index as a projection','Where is authority, and how is stale/replayed indexing reconciled?'],
        ['Large immutable bytes','Object storage','Where do metadata, authorization and lifecycle state live?'],
        ['Relationships/traversals dominate','Graph model','Are traversal patterns stable enough to justify specialized operational complexity?']
      ])+
      p('Polyglot persistence is useful only with clear authority. For example, PostgreSQL can own orders, an outbox can feed OpenSearch, and S3 can own export bytes. The search index and object store are then derived/supporting stores, not competing authorities for payment or inventory state. Define rebuild and reconciliation before adding the second store.')+
      warn('Do not choose a database from a generic “scales better” claim. Partition-key distribution, transaction scope, query shape, indexes, operational tooling, backup/restore and team competence usually matter more than the SQL/NoSQL label.')+
      refs([['https://www.postgresql.org/docs/current/index.html','PostgreSQL documentation','relational transactions, indexes and partitioning.'],['https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html','DynamoDB developer guide','key-oriented access and partition behavior.'],['https://www.mongodb.com/docs/manual/core/data-modeling-introduction/','MongoDB data modeling','document modeling and access patterns.']])
    ),
    section('spatial-indexing','Geo-nearby queries: model space before scaling the service',
      p('Location-aware systems add a different access problem: “find available drivers within a radius” is not an ordinary primary-key lookup. A naive latitude/longitude bounding query can become expensive at large cardinality and update rates. Model the spatial index and update frequency before adding more matching-service replicas.')+
      p('Common approaches encode locality differently. Geohash maps coordinates into hierarchical string cells; neighboring-cell queries need boundary handling. Quadtrees recursively subdivide dense two-dimensional regions; operational implementations must handle updates, partition ownership and hot urban cells. Database-native spatial indexes such as PostGIS can be the right answer when workload and scale fit them. The architecture question is not which structure sounds sophisticated, but which supports the required radius/nearest-neighbor queries, update rate and failure model.')+
      code('Illustrative matching path:\n  ingest driver location -> validate freshness/version\n  update spatial index owned by region/cell\n  query candidate cells near rider\n  filter by exact distance + availability\n  rank candidates\n  reserve/offer using a separate concurrency-safe ownership protocol')+
      p('Spatial lookup only produces candidates. It does not solve the race where two riders select the same driver. Driver assignment needs an authoritative conditional transition or equivalent serialization mechanism. Keep “find nearby” and “claim driver” as separate correctness boundaries.')+
      qa([['Advanced','Why can a geohash prefix miss a nearby point?','Cells have boundaries. Two physically close points can fall into adjacent cells, so a radius search must inspect the appropriate neighboring cells and then apply exact distance filtering.'],['Intermediate','Why not keep every driver location only in the transactional order database?','You can at modest scale, especially with spatial extensions. At high update/query rates, separating rapidly changing location indexing from durable trip authority can reduce contention—but it adds synchronization and freshness contracts that must be explicit.']])+
      refs([['https://postgis.net/docs/','PostGIS documentation','spatial types, indexes and distance queries.'],['https://redis.io/docs/latest/develop/data-types/geospatial/','Redis geospatial indexes','geo indexing and radius/nearby operations.']])
    )
  ]);

  const consistency=lesson(lessons,'consistency');
  appendUnique(consistency,[
    section('distributed-transactions-choice','Distributed transactions: choose the invariant boundary before the pattern',
      p('A workflow touching several services does not automatically need a distributed transaction. First classify the invariant. If money and inventory must change atomically under one authority, keeping them in one transactional boundary may be simpler than splitting services. If steps can complete over time with explicit intermediate states, a saga-style workflow can coordinate local transactions and compensating actions. If the underlying participants support a common atomic commit protocol and its availability/latency trade-offs are acceptable, coordinated commit may be viable—but it is not a default microservice technique.')+
      table(['Approach','Use when','Main architecture cost'],[
        ['Single local transaction','Strong invariant can remain under one data owner','Larger ownership boundary; may constrain independent scaling'],
        ['Saga / workflow','Business process tolerates intermediate states and semantic compensation','Compensation is domain logic; recovery, ordering and observability become explicit'],
        ['Transactional outbox + consumers','Need reliable propagation after a local authoritative commit','Eventual propagation; duplicate/replay-safe consumers required'],
        ['2PC / coordinated commit','Participants/protocol support atomic prepare/commit and blocking risk is acceptable','Coordinator/participant availability, lock duration and operational coupling']
      ])+
      p('Compensation is not database rollback. Refunding a captured payment, releasing inventory and sending a correction are new business actions that can fail and may not perfectly restore the world. Model them as durable state transitions with identity, retries and reconciliation. A saga is complete only when its recovery path is designed.')+
      diagram(['Local authoritative decision','Durable next-step intent','Remote/local step','Persist outcome','Compensate or continue','Reconcile unknowns'], 'The durable decision and the next command must not disappear in a crash window.')+
      qa([['Advanced','When is “use a saga” the wrong answer?','When the invariant should never have been split across owners, or when the business cannot tolerate intermediate states/semantic compensation. Revisit service and data boundaries before adding orchestration.'],['Advanced','Does event-driven choreography remove coordination?','No. It distributes coordination across event contracts and local reactions. You still need ownership, ordering assumptions, duplicate handling, observability, terminal states and recovery from missing or conflicting events.']])+
      refs([['https://microservices.io/patterns/data/saga.html','Saga pattern','local transactions and compensating actions.'],['https://microservices.io/patterns/data/transactional-outbox.html','Transactional outbox','atomic local state plus message intent.'],['https://www.postgresql.org/docs/current/sql-prepare-transaction.html','PostgreSQL prepared transactions','prepared transaction semantics and operational cautions.']])
    )
  ]);

  const replication=lesson(lessons,'replication-partitioning');
  appendUnique(replication,[
    section('consistent-hashing-mechanics','Consistent hashing reduces remapping; it does not solve ownership by itself',
      p('Modulo hashing such as hash(key) % N can remap a large fraction of keys when N changes. Consistent hashing places both nodes and keys on a logical ring so a membership change usually moves only ranges adjacent to the changed node. Virtual nodes can improve distribution and let one physical node own several ring positions. This is useful for caches, partition routers and other systems where membership changes are expected.')+
      p('The ring is only a placement calculation. Production ownership still needs membership/version agreement, transfer state, fencing and rollback. During a rebalance, old and new owners can both believe they should accept writes unless routing epochs or another authority prevent stale ownership. Replication factor and failure-domain placement are separate decisions from the hash function.')+
      code('Illustrative router decision:\n  ring = membershipSnapshot(epoch=42)\n  token = hash(tenantId + ":" + aggregateId)\n  owner = ring.firstNodeClockwise(token)\n  request carries routingEpoch=42\n  owner rejects stale epoch after ownership transfer')+
      table(['Concern','Consistent hashing helps?','What else is required'],[
        ['Limit key movement when nodes change','Yes','Capacity-aware virtual-node placement and transfer process'],
        ['Prevent stale writer after rebalance','No','Epoch/fencing/lease or equivalent ownership authority'],
        ['Replicate across zones','No','Replica placement policy and quorum/failover semantics'],
        ['Fix a single extremely hot key','Usually no','Key redesign, splitting, aggregation or workload-specific mitigation']
      ])+
      qa([['Intermediate','Why use virtual nodes?','They give each physical node multiple ring positions, which can smooth distribution and make capacity-weighted ownership easier. They do not eliminate hot-key workloads.'],['Advanced','Why is “move only a few keys” an incomplete rebalance story?','Those keys may be receiving writes while they move. You need a protocol for source/target ownership, copied state plus concurrent changes, route cutover, stale-writer rejection and rollback.']])+
      refs([['https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf','Consistent Hashing and Random Trees','the original consistent-hashing paper.'],['https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html','DynamoDB partition-key guidance','distribution and hot-partition considerations.']])
    )
  ]);

  const practice=lesson(lessons,'design-practice');
  appendUnique(practice,[
    section('system-design-method','A repeatable system-design method: requirements before components',
      p('A strong design discussion is a sequence of decisions, not a tour of technologies. Begin by narrowing the product scope and naming the correctness invariants. Quantify the workload enough to expose likely bottlenecks. Define the API and data ownership. Only then draw the high-level components, because each box should exist to satisfy a stated requirement or failure boundary.')+
      table(['Step','Produce','Architect-level question'],[
        ['1. Scope','Actors, core use cases, exclusions','What are we deliberately not designing?'],
        ['2. Quality attributes','Latency, availability, durability, consistency, security targets','Which target changes the architecture most?'],
        ['3. Capacity','Peak RPS, read/write mix, payload/data growth, concurrency','What becomes scarce first?'],
        ['4. Contract + data','APIs/events, identities, authoritative records, invariants','Where is the commit/ownership boundary?'],
        ['5. High-level flow','Request/data path and dependencies','Where can work queue, duplicate, reorder or become unknown?'],
        ['6. Deep dives','Indexes, cache, partitioning, messaging, real-time path','Why this mechanism rather than the simpler alternative?'],
        ['7. Failure review','Dependency loss, retries, failover, recovery','What evidence proves recovery preserved the invariant?'],
        ['8. Evolution','Scale trigger, migration and observability','What assumption would make us redesign?']
      ])+
      p('Estimate only to the precision needed for a decision. If 10 million daily requests average roughly 116 requests/s, the average is not the design peak; apply a measured or stated peak factor. If a feed response is 100 KB at 5,000 requests/s, egress is roughly 500 MB/s before protocol/compression effects—large enough that caching and payload design deserve attention. Label assumptions instead of presenting invented numbers as facts.')+
      warn('Do not start with “microservices + Kafka + Redis.” Start with the user journey and invariants. Introduce each component at the point where a simpler design fails a stated requirement.')+
      qa([['Advanced','What makes a system-design answer senior rather than merely broad?','Explicit assumptions, quantified trade-offs, ownership and consistency boundaries, failure/recovery reasoning, and knowing when not to add a distributed mechanism.'],['Intermediate','When should you stop estimating?','When additional precision will not change the architecture decision. Capacity math is a decision tool, not a performance prediction without measurements.']])
    ),
    section('location-platform-case','Worked synthesis: location-aware ride matching without mixing lookup and ownership',
      p('Consider a ride platform with two different correctness problems. The location path ingests frequent driver coordinates and answers approximate nearby queries quickly. The trip path owns durable ride state, driver assignment and payment. Keeping these responsibilities distinct allows the location index to be optimized for freshness and geo queries without making it the authority for who owns a driver.')+
      diagram(['Driver location stream','Regional spatial index','Nearby candidates','Ranking','Conditional driver claim','Durable trip','Notifications / live updates'], 'Candidate discovery may be eventually fresh; assignment must prevent two accepted rides from owning the same driver.')+
      p('Partition location work geographically only after defining boundary behavior and hot regions. A city-center cell can be far hotter than a rural region. Use a spatial index appropriate to the workload, then exact-distance/filter checks. The matching service can offer a driver using a stable ride identity; the authoritative driver state transition decides whether the claim wins. Losing the response after a successful claim becomes a status/reconciliation problem, not permission to create a second ride.')+
      p('Live driver movement can use WebSockets or another streaming transport, but trip truth remains durable. A reconnecting rider should receive a current trip snapshot plus a defined live-update continuation. Notifications are asynchronous and duplicate-tolerant. Payment is a separate intent with its own idempotency/reconciliation boundary. Analytics consumes derived events and must not block ride acceptance.')+
      table(['Failure','Design response'],[
        ['Location index is stale','Filter candidates and tolerate misses; never use location presence as assignment authority'],
        ['Two riders target one driver','Conditional authoritative transition elects one claim'],
        ['Matcher dies after claim','Recover by ride/claim identity and authoritative state'],
        ['Socket disconnects','Reconnect to snapshot/cursor contract; do not infer trip cancellation'],
        ['Region becomes hot','Split/replicate read index and bound matching work; preserve one write owner for assignment'],
        ['Payment response is lost','Persist UNKNOWN and reconcile the original payment intent']
      ])+
      qa([['Advanced','Where is strong consistency actually needed in this design?','At business ownership transitions such as claiming a driver and terminal payment/trip state. Nearby-location search can usually tolerate bounded staleness because candidates are revalidated before ownership changes.'],['Advanced','Why is one global quadtree server a poor end state?','It centralizes update/query capacity and failure. Production designs partition spatial ownership, replicate where appropriate and define routing/rebalance semantics; the data structure alone is not the distributed architecture.']])+
      refs([['https://postgis.net/docs/','PostGIS documentation','spatial query primitives and indexes.'],['https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API','MDN WebSockets','live bidirectional transport.'],['https://microservices.io/patterns/data/transactional-outbox.html','Transactional outbox','durable propagation after local state transitions.']])
    )
  ]);
}
