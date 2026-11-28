export const lessons = [
  ['networking','Networking & HTTP'], ['index','API Design'], ['security','Security & Identity'],
  ['scalability','Scalability'], ['microservices','Microservice Boundaries'],
  ['rate-limiting','Rate Limiting & Backpressure'], ['databases','Databases'], ['caching','Caching'],
  ['consistency','Consistency & Distributed Transactions'], ['replication-partitioning','Replication & Partitioning'],
  ['messaging','Messaging'], ['search-pipelines','Search & Data Pipelines'],
  ['reliability','Reliability'], ['observability','Observability'], ['deployment-runtime','Deployment & Runtime'],
  ['disaster-recovery','Disaster Recovery'], ['bdd','Behavior-Driven Development'], ['tdd','Test-Driven Development'],
  ['design-practice','End-to-End Design Practice'], ['decision-guides','Architecture Decision Guides'],
  ['capacity-cost','Capacity & Cost Estimation'], ['failure-case-studies','Production Failure Case Studies'],
  ['java-spring-internals','Java & Spring Internals'], ['migration-modernization','Migration & Modernization'],
  ['interview-workbook','Architecture Interview Workbook'], ['revision-toolkit','Revision & Learning Toolkit'],
];

export const groups = [
  ['Foundations',['networking','index','security']],
  ['Scale & service design',['scalability','microservices','rate-limiting']],
  ['Data & consistency',['databases','caching','consistency','replication-partitioning']],
  ['Messaging & pipelines',['messaging','search-pipelines']],
  ['Reliability & operations',['reliability','observability','deployment-runtime','disaster-recovery']],
  ['Testing & design',['bdd','tdd','design-practice']],
  ['Companion guides',['decision-guides','capacity-cost','failure-case-studies','java-spring-internals','migration-modernization','interview-workbook','revision-toolkit']],
];

export const sessions = [
  {
    title:'Follow one request and sketch a design', minutes:50,
    read:[['networking#worked','Trace one slow HTTP request'],['index#contract','Define the API contract'],['workbook#url-starter','Attempt the first URL shortener sketch']],
    outcome:'Draw create and redirect paths, pick the authoritative store, and explain one failure. Spend 20 minutes on the sketch. Keep it to revise in later sessions.',
  },{
    title:'Give the data a safe write path', minutes:45,
    read:[['databases#indexes','Derive an index from a query'],['databases#isolation-schedule','Trace competing writes'],['index#pagination','Page through changing data'],['databases#experiment-index','Compare query plans']],
    outcome:'Choose a key, one invariant the database must enforce, and an index that supports your read path.',
  },{
    title:'Treat copies and load as separate decisions', minutes:40,
    read:[['caching#invalidation-race','Trace a stale refill'],['capacity-cost#sensitivity-review','Calculate load when hit rate falls'],['workbook#capacity-steps','Work the capacity problem']],
    outcome:'Revise your redirect path for a hot link. State how quickly a revoked link must stop redirecting and what happens to the origin when the cache disappears.',
  },{
    title:'Follow background work through a failure', minutes:45,
    read:[['messaging#walkthrough','Follow order O7 through delivery'],['messaging#experiment-ack','Predict the crash aftermath'],['reliability#deadline-budget','Spend one deadline']],
    outcome:'Draw the durable state before and after one interruption. Explain what the caller knows, what can repeat, and how recovery proves the effect.',
  },{
    title:'Make the change operable', minutes:45,
    read:[['observability#signals','Choose evidence for a user problem'],['deployment-runtime#worked','Roll out a new state safely'],['architecture-practice#lean-release','Release with lean support']],
    outcome:'Write one outcome signal, one release check, one stop condition, and who owns recovery.',
  },{
    title:'Defend the design under pressure', minutes:60,
    read:[['workbook#mock-files','Attempt the private file storage mock'],['workbook#investigation','Investigate the stalled fulfillment case'],['architecture-practice#modernization','Defend a six-week migration']],
    outcome:'Complete one timed design and score it. Revisit the section behind your weakest decision, then try a different prompt.',
  },
];

export const diagnostic = [
  {
    id:'timeout', title:'An order request times out after a database commit.',
    prompt:'What can each side know? Does a retry with a new operation key answer the original question?',
    answer:'The client cannot infer the write outcome from the timeout. The service has a committed order. Use the original scoped identity to recover the result. If the same identity is reused with a different payload, apply the documented conflict rule.',
    repair:[['networking#worked','If you conflated elapsed time with the write outcome, trace the request boundaries.'],['index#reliability','If you suggested a new key, work through operation identity.']],
  },{
    id:'race', title:'Two customers each see one remaining seat.',
    prompt:'Can both requests succeed if each has its own valid idempotency key? Where should the decision happen?',
    answer:'The keys distinguish two legitimate operations. They cannot settle who gets the seat. An atomic conditional transition at the seat’s authority grants one hold under the stated invariant.',
    repair:[['databases#isolation-schedule','If you relied on the initial read or the idempotency key, trace competing writes.']],
  },{
    id:'copy', title:'A cache returns a product immediately after its price changed.',
    prompt:'What has the hit established? Which price can checkout accept?',
    answer:'The cache served a copy according to its current policy. It may hold an earlier version. The purchase path must apply its authoritative price or explicitly honored quote contract.',
    repair:[['caching#invalidation-race','If you equated a hit with freshness, trace a delayed read refilling the cache.']],
  },{
    id:'ack', title:'A worker commits a local effect and stops before acknowledging.',
    prompt:'What can the broker do next? What proves the business effect already happened?',
    answer:'The broker can redeliver according to its contract. A durable receipt committed with the local effect lets the worker handle the repeat. A remote effect needs its own recovery evidence.',
    repair:[['messaging#walkthrough','If you made acknowledgement the business commit, walk through the durable states.']],
  },{
    id:'scale', title:'Request rate holds steady but average service time rises from 100 to 800 ms.',
    prompt:'What happens to average in-flight work at stable throughput? Where would you measure before scaling?',
    answer:'Average in-flight work increases by a factor of eight if throughput is stable and the same observation boundary is used. Split waiting from service time and find the constrained resource before adding capacity.',
    repair:[['capacity-cost#concurrency','If you assumed the same request rate implies the same resource demand, work through rate, time and concurrency.']],
  },{
    id:'rollback', title:'A new cluster has accepted orders the old cluster has never seen.',
    prompt:'Can routing back recover service? What must you establish first?',
    answer:'The old cluster would need the new facts or an agreed forward repair. Identify the write authority, compare change positions and check external effects before changing routing.',
    repair:[['migration-modernization#cutover-gates','If your plan was to flip DNS, review the first target-only write.']],
  },
];

export const enhancements = {
  networking:{
    first:['problem','layers','worked'], deep:['connections','implementation'],
    checkpoint:'Sketch DNS, transport, TLS, proxy and application. Put one measurement at each wait you could distinguish.',
    figure:{
      title:'Where an HTTP request can wait',
      lanes:[
        ['Before sending','Client pool','DNS / connect','TLS handshake'],
        ['After sending','Gateway queue','Application','Dependency'],
      ],
      caption:'A reused connection can skip setup. A controller timer measures only its own interval. Match every timer to where it starts and stops.',
    },
  },
  index:{
    first:['contract','api-reasoning-path','reliability','pagination'],
    deep:['resilience','webhooks','lifecycle','checkout-design'],
    checkpoint:'Explain what a caller can safely do after an accepted request, a lost response and a conflicting retry.',
    figure:{
      title:'One logical request can have several HTTP attempts',
      lanes:[
        ['Attempt A','POST key K','Order commits','Response lost'],
        ['Attempt B','POST key K','Find durable result','Return order ID'],
      ],
      caption:'Both attempts express the same intent. A new key changes the operation identity and can create another order.',
    },
    experiment:{
      id:'experiment-retry',title:'Predict the result of a repeated request',time:'15 minutes',
      steps:['Choose a create endpoint you know. Draw its client, service and data store.','Assume the write succeeds but the response is lost. Predict the outcomes for the same key and same body, the same key and changed body, and a new key.','On paper or in your own development environment, compare the predictions with the documented contract or observed responses and stored records.'],
      evidence:'Record the stable operation key, response, number of committed rows and remaining ambiguity. Identify where an external effect would need a separate check.',
      solution:'A compatible retry with the same key should recover the existing accepted effect under the contract. A changed payload under that key needs a conflict policy. A fresh key can be a new operation. Match response evidence with durable state rather than counting successful HTTP attempts.',
    },
  },
  databases:{
    first:['requirements','indexes','transactions','isolation-schedule'],
    deep:['sql-checkout','query-diagnosis','models','spring-commit'],
    checkpoint:'Identify one predicate and sort order, one write constraint, and the point at which a concurrent update wins.',
    figure:{
      title:'Both buyers can read the same remaining stock',
      lanes:[
        ['Buyer A','Reads stock = 1','Conditional update wins','Commit hold A'],
        ['Buyer B','Reads stock = 1','Conditional update loses','Report unavailable'],
      ],
      caption:'Both reads can be valid observations. The condition is evaluated at the write authority under the chosen concurrency protocol.',
    },
    experiment:{
      id:'experiment-index',title:'Predict what an index changes',time:'20 minutes',
      steps:['Pick a query that filters by customer and sorts orders by creation time. Predict which access or sort work a composite index might remove.','Compare your prediction with a representative query plan in your own development database, or sketch the two possible plans on paper.','Change the assumed selectivity or row count. Explain how that could change the preferred plan.'],
      evidence:'Write down the predicate, order, index column order, plan change and write/storage cost of maintaining the index.',
      solution:'An index beginning with the equality predicate and continuing with the ordering keys can support the access pattern. The planner may still prefer a scan for a tiny table or a broad filter. Verify estimates, sort behavior and actual work under representative data.',
    },
  },
  caching:{
    first:['read-pattern','invalidation-race','worked'],deep:['refill-leases','cache-outage-budget'],
    checkpoint:'Name what may be stale, who owns the authoritative value, and how you protect it when the cache is cold.',
    figure:{
      title:'A delayed refill can resurrect an old value',
      lanes:[
        ['Reader','Miss and read version 7','Paused before refill','Fills version 7 late'],
        ['Writer','Version 7 is current','Commit version 8 and invalidate','Version 8 remains authoritative'],
      ],
      caption:'The hazard exists when invalidation completes before the old reader fills. Try numbering the steps in that order before deciding how a version check could help.',
    },
  },
  messaging:{
    first:['message-basics','walkthrough','queue-log-worked','ack','outbox'],
    deep:['consumer-transaction','relay-protocol','partition-recovery','backlog-workbook'],
    checkpoint:'Explain outbox, local effect and broker acknowledgement in plain language before studying relay SQL and offset recovery.',
    figure:{
      title:'Interruption between a local commit and acknowledgement',
      lanes:[
        ['Before interruption','Receive event E91','Commit task and receipt','Worker stops'],
        ['After restart','Redeliver E91','Find existing receipt','Acknowledge delivery'],
      ],
      caption:'Mark which facts survive in the consumer’s database. Then move the interruption before the commit and redraw the second row.',
    },
    experiment:{
      id:'experiment-ack',title:'Move the failure and predict the next delivery',time:'15 minutes',
      steps:['Draw the order service, broker and fulfillment worker. Record event E91 on every hop.','First stop the sequence after the local effect commits and before acknowledgement. Then move the stop to just before the local commit.','Compare the two outcomes on paper, or inspect a delivery and a worker record in a development system you already use.'],
      evidence:'For each position, write what the broker might repeat, what durable facts remain, and what proves a business effect was applied.',
      solution:'Before commit there is no durable local effect and redelivery can apply it. After commit the effect already exists. A receipt committed with it lets redelivery recover without repeating that local effect. A remote shipment would need independent evidence.',
    },
  },
  reliability:{
    first:['problem','deadline-budget','worked'],deep:['retry-composition','payment-recovery','resilience-drill'],
    checkpoint:'Decide whether a lost response permits a safe retry, an inquiry by stable identity, or an explicit unresolved state.',
    figure:{
      title:'A lost response has two possible histories',
      lanes:[
        ['History A','Intent recorded','Provider never acts','Reconcile original intent'],
        ['History B','Intent recorded','Provider acts','Reconcile original intent'],
      ],
      caption:'The caller sees a timeout in both histories. Recovery must use evidence from the provider under its supported contract.',
    },
    experiment:{
      id:'experiment-deadline',title:'Spend a deadline before granting a retry',time:'15 minutes',
      steps:['Choose a slow request you know. Sketch pool wait, dependency call, local work and time to return a response.','Give the whole request 800 ms. Suppose the first dependency attempt and waits have consumed 660 ms and 90 ms must remain for local work and return.','Decide how much budget remains, whether another attempt fits and whether repeating the operation is safe. Use local logs or estimates to compare with your own service.'],
      evidence:'Record the remaining budget, retry owner, operation identity and what you would do if the previous effect may already have happened.',
      solution:'Only 50 ms remains for any retry including its waits. Even a fast retry needs a repeat-safe contract. Where the outcome is unknown, a durable pending state and reconciliation may be the appropriate path.',
    },
  },
};
