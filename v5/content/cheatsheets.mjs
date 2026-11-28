export const sheets = [
  {
    id:'first-week', title:'First week on a project',
    fields:['First user journey','Decision owner and deadline','Unknown that could change the design','Evidence to collect this week','First deliverable and its owner'],
    checks:['Ask who uses, supports, deploys and pays for the service.','Trace one request or walk the current process with the people doing it.','Name the biggest constraint and an assumption that a small test can settle.','Identify one useful result the whole team can explain.'],
    example:['Pilot partner sees accepted order status.','Product lead chooses pilot scope on Friday.','Supplier client compatibility on the target Java runtime.','Compare three representative SOAP responses on both runtimes.','One deployed status path with support lookup. Maya owns it.'],
  },{
    id:'testable-requirements', title:'Turn vague requests into testable requirements',
    fields:['Actor and operation','Metric and observation boundary','Target, time window and load','Allowed degradation and invariant','Owner and verification'],
    checks:['Write a measurable scenario with actor, trigger, conditions and response.','Name where a timer or observer begins and ends.','Ask whether the target applies in a dependency outage.','Record the person who agrees to trade-offs and what evidence they will see.'],
    example:['Pilot partner reads an order in the portal.','Successful status read elapsed time at the public API.','Illustrative p95 under 300 ms at 80 reads/s for a 30-minute rehearsal.','A provider delay may show pending. Cross-tenant disclosure is forbidden.','Product confirms behavior. Engineering verifies it with a representative workload.'],
  },{
    id:'review', title:'Design review in 20 minutes',
    fields:['User outcome and invariant','Authority and normal path','Concurrent operation and failure point','Recovery evidence and operator','Open decision, owner and date'],
    checks:['Minutes 0–4. Confirm the scope and why this design is being reviewed.','Minutes 4–10. Trace a request and two competing writes.','Minutes 10–16. Interrupt the operation after commit or dependency acceptance.','Minutes 16–20. Compare one alternative and record the main unresolved risk.'],
    example:['Create at most one committed order for a repeated intent.','Order database owns order plus idempotency record.','Two attempts share a key. An external payment response is lost.','Payment intent plus provider reconciliation evidence. Fulfillment team owns follow-up.','Provider lookup behavior. Nina confirms it by Thursday.'],
  },{
    id:'scope', title:'Cut scope when the date is fixed',
    fields:['Milestone and hard constraints','Essential journey','Cut option and time recovered','New operating cost or risk','Sponsor decision and follow-up'],
    checks:['Find the critical dependency instead of summing unrelated estimates.','Protect access, correctness and recoverability in every option.','State what manual work a cut creates and who owns it.','Give two feasible choices and explain what would invalidate each.'],
    example:['Pilot in six weeks with partner-safe access.','Submit order and track acceptance.','Defer self-service exports to recover a week of team effort.','One approved manual export per pilot week, with audit and support ownership.','Sponsor approves pilot cut. Reassess at five active partners.'],
  },{
    id:'release', title:'Release with lean QA and DevOps support',
    fields:['Release owner and decision window','Build and deployment evidence','Critical acceptance checks','Smoke journey and outcome metrics','Stop trigger and recovery route'],
    checks:['Confirm repeatable deployment, access and a representative rehearsal.','Check the highest-risk data, authorization and integration examples.','Confirm schema/reader compatibility and a valid recovery path.','After release, exercise a customer journey and inspect outcome data.'],
    example:['Leena owns the pilot release and first 30 minutes of watch.','Versioned artifact and rehearsal record tied to release candidate.','One repeated command, one cross-tenant denial, one SOAP timeout.','Submit and find an order. Check acceptance and completion age.','Stop on an order-state mismatch. Disable new writes and follow the rehearsed repair route.'],
  },{
    id:'cutover', title:'Migration go/no-go',
    fields:['Current and target write authority','Verified position and business checks','Pause or fence route','First irreversible point and recovery','Decision owner and recorded evidence'],
    checks:['Name API, worker, job and support paths with write access.','Verify the baseline, change position, representative totals and critical journeys.','Block target writes until the old authority is controlled.','Before going back, account for target-only writes and external effects.'],
    example:['Old account owns all order writes. Destination is read-only during rehearsal.','Source position P42 applied. Payment status and pending orders reconcile.','Pause API writes and deliveries. Disable scheduled and support writers.','First target-only order. Recover via verified reverse catch-up or forward repair.','Release lead records position, discrepancies, approval and timestamp.'],
  },{
    id:'incident', title:'First 15 minutes of an incident',
    fields:['Start time, impact and affected cohort','Two plausible explanations','Next discriminating evidence','Mitigation and communications owner','Evidence of recovery'],
    checks:['Choose a customer outcome and record the last known good observation.','Collect the recent change and a representative operation identity.','Follow one affected operation and compare with an unaffected cohort.','Prefer a bounded mitigation. Confirm the journey recovers afterward.'],
    example:['Paid orders in schema v3 have stalled since 10:00.','Consumer compatibility or a slow warehouse provider.','Compare matching outbox, consumer receipt, quarantine and provider task records.','Restore compatible processing. Sam sends the status update.','Oldest affected order age declines and guarded replay creates one valid task per order.'],
  },{
    id:'sponsor', title:'Explain a decision to a sponsor',
    fields:['Decision needed','Why it matters now','Recommendation','Credible alternative','Risk or cost to accept','Date and decision owner'],
    checks:['Describe the customer or delivery consequence in ordinary language.','Give an alternative the sponsor could reasonably choose.','Name the date a delay starts to remove options.','Record remaining uncertainty and the next checkpoint.'],
    example:['Choose the scope of the six-week modernization.','Runtime support ends soon and payment-state comparison still differs.','Ship the compatible runtime pilot and hold the data cutover.','Move both after a rehearsed, reconciled cutover at a later date.','One more interval of support on the current data platform.','Product sponsor decides Wednesday after supplier compatibility review.'],
  },{
    id:'evidence', title:'What did this success actually prove?',
    fields:['Observed signal and identity','What the signal establishes','Effect still unproved','Evidence to inspect next','Owner and next action'],
    checks:['Separate an observation from the authority that can prove completion.','Record observation time and identity.','Check whether a retry could repeat a local or a remote effect.','Choose the signal closest to the customer-visible outcome.'],
    example:['API returned 202 for intent A7.','The request was accepted under the contract.','The shipment has not been proved complete.','Check the durable fulfillment task and provider status.','Fulfillment operator checks oldest pending intent and follows the recovery procedure.'],
    table:[
      ['HTTP 202','Accepted under the API contract','Business completion','Status resource and durable intent'],
      ['Database commit','Local transaction took effect','Successful response or external effect','Lookup by original operation identity'],
      ['Broker acknowledgement','Delivery progress under the broker contract','Business or provider completion','Consumer effect, receipt and provider evidence'],
      ['Provider response','The outcome described by the provider contract','Local state and later settlement','Durable ledger, inquiry or reconciliation'],
      ['Green dashboard','A reported signal met its condition','Coverage of an affected cohort or absence of a telemetry gap','User journey, durable state and telemetry health'],
    ],
  },
];
