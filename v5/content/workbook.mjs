export const starter = {
  id:'url-starter', title:'A first URL shortener sketch', time:'20 minutes',
  brief:'Create short links and redirect visitors. Start with editable destinations, a single region and a small pilot. Explain one failure before adding more components.',
  tasks:['Clarify who creates or edits a link, whether links expire, and what stale redirection would mean.','Write the minimum API contract and data record. Draw the create and redirect paths.','Choose one failure after a successful write and predict what the creator sees. Keep the sketch for the cache and reliability sessions.'],
  answer:'Use one durable mapping authority with a uniqueness constraint on the public code. Define create retry behavior independently from code collisions. Read for redirect and check expiry. A cached response later needs a bound on stale edits or revocations. A lost create response needs a way to recover the original mapping, for example a scoped operation identity.',
};

export const capacity = {
  id:'capacity-steps', title:'From calculation to decision',
  intro:'Keep request rate, source operations and concurrency separate. Start with the teaching example, then cover the answer key and complete the next two lines.',
  rows:[
    ['Worked','1,000 RPS × 10% misses × two reads = 200 database reads/s','At a healthy hit rate the source sees one fifth as many operations as the input RPS.'],
    ['Complete','1,000 RPS, 65% hit rate, two reads per miss, safe source budget 500 reads/s','Calculate the source rate, size of overage and one response preserving checkout.'],
    ['Transfer','Traffic doubles, perceived latency rises and half of one failure domain’s source capacity is unavailable','Write assumptions about capacity, completion and queueing. Show the calculation you would use to choose an intervention.'],
  ],
  answer:'65% hits means 35% misses, giving 700 database reads/s under the stated model. This is 200 above a 500 read/s safe budget before background reads or retries. Serve permitted stale catalog data and bound refill/fallback while reserving budget for checkout. For the transfer question, separate new miss load, effective capacity and wasted attempts. With stable throughput, multiply rate by average time for average in-flight work at that boundary. Admit fewer optional requests when the source budget shrinks.',
};

export const rubric = [
  ['Clarification and sizing','States the user journey, measurable target and design-changing assumptions.','Uses correctly scoped units and revises the design when a workload assumption moves.'],
  ['Contract and authority','Names API/state shape, one authoritative write boundary and an invariant.','Traces lifecycle and repeated/concurrent requests through concrete state transitions.'],
  ['Failure and operation','Predicts one failure, names the recovery owner and proposes a useful signal.','Uses durable evidence to resolve uncertainty and shows a safe stop or degraded path.'],
  ['Trade-offs and communication','Explains why the design fits and names an alternative.','Defends a plausible alternative, its downside and an observable revisit trigger.'],
];

export const mocks = [
  {
    id:'mock-files', title:'Mock 1 · Private file storage', time:'40 minutes',
    brief:'Design a private file service for account teams that upload large documents and share them with permitted users. Ten uploads/s may overlap at peak arrival. Assume a typical upload of 20 MB until the interviewer provides a better distribution.',
    tasks:['Clarify authority, permissions, allowed file sizes and the publication condition.','Estimate peak incoming byte rate under your assumptions. Define APIs and metadata for start, finish and download.','Sketch upload, verification and download paths. Explain why an old upload notification cannot publish a replacement object.'],
    followups:['Revocation must affect new and previously issued access within one minute.','A client completes upload while two finalization notifications arrive out of order.','Peak file sizes are ten times the typical value during partner batch uploads.'],
    answer:'Begin with an authorized upload intent, server-owned staging identity and conditional publication after checking stored object version, integrity and required inspection. Model PENDING → VERIFYING → READY with reject/expiry paths. At 10 uploads/s and 20 MB per upload, the sustained incoming data rate would be about 200 MB/s under a rate-and-size model before bursts; size distribution and upload duration affect egress/concurrency sizing. Direct byte transfer can avoid tying application capacity to upload time. For revocation, define how capability expiry and caching bound old access and use an enforcement path when the promised window needs earlier control. Bind finalization to identity/version and make repeats safe.',
    diagram:{title:'File authority and byte transfer',lanes:[
      ['Control path','Authorize upload','Record PENDING intent','Verify and mark READY'],
      ['Byte path','Upload to staging','Verify stored version','Serve an authorized read'],
    ],caption:'The control path grants use of a verified object identity. Byte arrival alone cannot grant publication.'},
  },{
    id:'mock-notifications', title:'Mock 2 · Multi-tenant notification service', time:'40 minutes',
    brief:'Several products send paid-order receipts and opt-in updates by two delivery channels. The product owner wants delivery status and rapid recovery from a provider outage.',
    tasks:['Clarify what acceptance, provider acceptance and user delivery mean. Define priority, tenant fairness and opt-out behavior.','Draw the write path, durable work identity, worker budget and provider status path.','Estimate recovery after a 30-minute outage at 80 new messages/s and a sustainable 200 messages/s recovery send rate.'],
    followups:['A provider accepts the call and loses the response. It offers neither lookup nor a repeat-safe key.','A user opts out while an informational campaign is queued.','One tenant consumes half the available recovery sends.'],
    answer:'Persist notification intent durably, separate business identity from attempts, and use a delivery ledger and per-channel budgets. Recheck applicable preferences at send time under the specified policy and protect receipt completion from low-priority floods. Thirty minutes at 80/s adds 144,000 messages. At 200/s total and 80/s incoming, idealized drain is 1,200 seconds, or 20 minutes, before retries, per-channel skew and startup delay. State the duplicate/loss trade-off for ambiguous external outcomes under the provider’s actual contract.',
    diagram:{title:'Notification state and provider evidence',lanes:[
      ['Submission','Validate and classify','Commit notification intent','Return tracking identity'],
      ['Delivery','Apply tenant/channel budget','Attempt provider send','Record evidence or uncertainty'],
    ],caption:'Delivery status should describe the evidence actually received for that notification and channel.'},
  },{
    id:'mock-booking', title:'Mock 3 · Reserve the last seat', time:'40 minutes',
    brief:'Design seat booking for an event with a short sales burst, a temporary hold and an external payment provider. Browsing can lag, while accepted reservations must never promise the same seat twice.',
    tasks:['Clarify hold duration, demand skew and what can appear as pending. Define hold, payment and recovery identities.','Draw the authoritative seat state machine. Show two legitimate buyers competing and one of them retrying.','Explain the interaction between hold expiry, unknown payment and a valid later provider callback.'],
    followups:['Payment succeeds after the hold expired and the seat was sold to someone else.','A replica lags when a buyer immediately reads the status of their new hold.','During a regional outage, product asks both regions to accept seat reservations independently.'],
    answer:'Use a conditional authoritative hold with a durable expiry and checked state transition. Distinguish duplicate commands from competing buyers. Keep provider work outside the seat transaction with a stable payment intent. If expiry wins and the seat is sold, reconcile and execute the agreed refund or alternative rather than overwriting ownership. Use an appropriate path for fresh status. Independent writers for the same seat require a protocol preserving authority; offer a degraded path when the necessary coordination is unavailable.',
    diagram:{title:'Hold confirmation races expiry',lanes:[
      ['Authority','AVAILABLE','HELD under one identity','CONFIRMED or EXPIRED'],
      ['Provider','Durable payment intent','Success, decline or unknown','Reconcile with seat authority'],
    ],caption:'If expiry wins, payment evidence alone cannot reassign the released seat.'},
  },
];

export const incident = {
  id:'investigation', title:'Investigate stalled fulfillment', time:'20 minutes',
  brief:'This fictional evidence packet starts at 10:12. After each reveal, write the next evidence you would request and what would change your hypothesis. Use the recorded order fixtures on paper.',
  reveals:[
    ['1 · Customer impact','Oldest paid order awaiting fulfillment rose from 40 seconds to 11 minutes after 10:00. The queue delivery dashboard remains green.','Before turning the page, write two plausible causes and one business signal that distinguishes them.'],
    ['2 · Durable facts','Orders O7 and O9 both show PAID. Outbox rows E91 and E93 show PUBLISHED. O7 has a fulfillment task. O9 does not. The affected cohort grew as schema version 3 reached 40% of events.','Which evidence should you request to distinguish queue delay from consumer handling?'],
    ['3 · Consumer evidence','A healthy consumer for version 2 is committing tasks. Version 3 fixture E93 is in quarantine with reason UNKNOWN_SCHEMA. Deployment B adds publishing for an optional field, but older readers reject the new schema version.','Choose a safe mitigation, a condition for replay and the proof of recovery.'],
  ],
  answer:'Recover a reader that can handle the version, compare impacted records using event and order identities, then replay with a durable consumer guard and an explicit ordering policy where needed. Verify the number of correct terminal business outcomes, oldest age and any duplicates. A falling queue depth may reflect quarantine and green delivery says little about fulfillment progress.',
};

export const design = [
  {
    id:'java-lld', title:'Low-level design · Cancellation policy and durable effects',
    intro:'An order may be cancelled only while unclaimed. Requests and messages can repeat. Keep domain rules understandable in isolation and make state transitions atomic at their storage boundary.',
    diagram:{title:'Separate the decision from the durable transition', lanes:[
      ['Command','CancelOrder(orderId, key)','Load authorized order','Apply policy to state'],
      ['Persistence','Conditional state change','Commit outcome and outbox','Return stable result'],
    ],caption:'The policy explains allowed behavior. The storage boundary decides which competing transition wins.'},
    steps:['Sketch CancelOrderHandler, CancellationPolicy, OrderRepository and an outcome type. Name which component can enforce an atomic transition.','List allowed transitions for CREATED, CLAIMED, CANCELLED and unknown order. Decide how to handle a repeated key with a changed payload.','Propose a unit example for the policy and a database-level test that controls the cancel-versus-claim race.'],
    answer:'Let a pure policy classify states, then use a conditional write or equivalent transaction protocol at the order authority. The handler handles identity, authorization, declared outcomes and durable handoff. A unit test proves the rule in isolation. A concurrency test proves that competing claim and cancel paths cannot both succeed under the specified rules. Verify duplicate recovery through the same scoped key.',
  },{
    id:'leader-majority', title:'Three nodes · A leader loses its majority',
    intro:'Assume a three-member majority protocol with a fixed membership and a replicated log. A is leader and becomes isolated from B and C. Ignore timing races until you can trace the two network groups.',
    diagram:{title:'Partition after leader A appended an uncommitted entry', lanes:[
      ['Isolated A','Old leadership view','Single log copy','Cannot acknowledge majority commit'],
      ['B + C','Can form majority','Elect eligible leader','Replicate new committed history'],
      ['After healing','Recognize newer term','Reconcile conflicting uncommitted suffix','Serve according to current authority'],
    ],caption:'The majority can continue if it can elect an eligible leader. Previously committed facts and an uncommitted suffix have different recovery rules.'},
    steps:['Draw the partition and label which side can form a majority. Mark what happens to an uncommitted entry on A.','Separate the client’s observed timeout from the commit status. Explain what a membership change would require beyond this exercise.','Explain what read policy is needed before serving a freshness-sensitive read from an isolated old leader.'],
    answer:'A alone cannot confirm a majority commit. B and C can elect a leader subject to the protocol’s log and election rules and commit through their majority. When A learns the newer term, it must yield under the protocol and an uncommitted conflicting suffix can be repaired. A client uses the system’s operation/status contract for uncertainty. Majority arithmetic alone does not define safe stale-leader reads, membership changes, or the complete protocol.',
  },
];
