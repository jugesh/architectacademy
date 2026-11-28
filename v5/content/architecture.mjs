export const practice = [
  {
    id:'discovery', title:'Find the first product slice',
    intro:'You join a new team building a partner order portal. Sales wants exports and dashboards. Support needs to see whether an order was accepted. A small group of partners needs a reliable way to submit one order and get its status. Start by resolving which outcome defines the first release.',
    decisions:[
      ['Ask for an observable outcome','Choose a first journey that can be demonstrated with a representative user. Write the success condition, one unacceptable outcome, an expected workload and what is still assumed.'],
      ['Draw the boundary','List actors, data ownership, external dependencies and explicit exclusions. Write down one decision someone else owns, such as whether the business can promise immediate confirmation.'],
      ['Build a thin slice','Use one path through the interface, validation, durable storage, deployment and evidence. Start with a modular Spring application and one store if that meets the constraints. Verify that support can find a submitted request using a known identifier.'],
      ['Earn the next component','Add a durable background worker if useful work outlives the response or must survive an interruption. A separate service needs an independent ownership, scale, isolation or release reason plus operational support.'],
    ],
    diagram:{title:'Move from one user outcome to a working slice', lanes:[
      ['User journey','Partner submits order','Service records acceptance','Partner reads status'],
      ['Delivery proof','Deploy a narrow path','Trace one request','Check recovery evidence'],
    ],caption:'Demo the journey and its operational evidence together. Use what you learn to revise the next milestone.'},
    exercise:'Assume sales will only recruit a pilot partner if exports exist. Decide whether a controlled manual export can meet the pilot constraint. Write the exclusion, owner and date for revisiting it.',
    answer:'Confirm the pilot promise, confidentiality needs and processing limits with sales and support. A bounded manual export can fit if one owner can safely produce and audit it. Put automated exports behind a measurable trigger such as pilot count, turnaround or error burden. If automation is a contract requirement, reduce another feature or move the date.',
  },
  {
    id:'evolution',title:'Evolve one system as constraints change',
    intro:'These three designs all serve the same partner order journey. For each transition, name the requirement that changed, the new failure you must design for, and the evidence that would justify staying where you are.',
    diagram:{title:'Three versions of the same application', lanes:[
      ['1. Local','Partner API','Order module','One PostgreSQL authority'],
      ['2. Asynchronous','Partner API commits order + outbox','Worker reads pending work','Provider + recovery ledger'],
      ['3. Independent','Orders owns order state','Durable event contract','Fulfillment owns its own state'],
    ],caption:'Each row preserves order ownership. The second introduces durable handoff. The third gives fulfillment an independent deployment and operating boundary.'},
    matrix:[
      ['Local transaction','One team and short, predictable local work','Service latency, transaction contention, and changes coordinated inside one deployment','Measure end-to-end time and contention under realistic load'],
      ['Durable background work','Completion can be delayed and must survive process loss','Publication, retries, duplicate work, backlog, unknown remote outcome','Measure oldest work age, durable completions and recovery time'],
      ['Independent fulfillment','Distinct owners or release/scale needs justify the boundary','Contract evolution, independent outages, observability and support ownership','Track coordinated releases, change lead time and failure isolation'],
    ],
    exercise:'The bottleneck is a lock in the order database, all changes are made by one team, and fulfillment work is brief. What evidence would make you consider a service split next quarter?',
    answer:'Start with the lock and access path. Watch evidence of release coupling, clearly separable ownership, useful scale isolation or availability requirements. A new network boundary has a cost and does not remove an existing order lock.',
  },
  {
    id:'modernization',title:'Defend a six-week modernization',
    intro:'A legacy Java order application must move to a supported runtime. It calls a fragile SOAP supplier and shares its database with jobs and reports. A new account and cluster are available. Five engineers are forming a team, there is limited QA and DevOps support, and a pilot customer expects a result in six weeks.',
    decisions:[
      ['Week one','Make a map of request, batch, report and support writers. Capture representative current behaviors with scrubbed fixtures. Pin down acceptance, maximum interruption, recovery time, access requirements and which migration outcomes the sponsor promised. Spike the supplier client on the target runtime and run one deployment/restore rehearsal.'],
      ['Weeks two and three','Deliver a narrow compatible path under the target runtime. Put reproducible checks around the supplier contract and fragile customer journeys. Exercise timeouts and unknown supplier outcomes. Keep an explicit compatibility inventory including schema changes, credentials, scheduled work and rollback.'],
      ['Weeks four and five','Prove a rehearsal with the intended ownership boundary. For a cluster move, verify baseline plus change capture, compare relevant business facts and practice a final bounded write pause if allowed. Track write ownership for API, workers and support utilities.'],
      ['Week six','Ship the smallest supported result if the evidence gates pass. State which optional scope is deferred, who owns it and when it will be revisited. If two irreversible changes are coupled, bring a supported smaller milestone or a changed date to the sponsor.'],
    ],
    diagram:{title:'Decide which migration boundary changes first', lanes:[
      ['Track A','Supported runtime','Representative SOAP contract','Compatible rollout'],
      ['Track B','Destination permissions','Baseline and change capture','Single-writer cutover'],
    ],caption:'Treat the tracks independently when the contract permits. Sequence them deliberately when a dependency forces coupling.'},
    matrix:[
      ['Upgrade in place','Runtime is the blocking deadline and the current data plane can remain','Legacy runtime dependencies may force additional changes','Target-runtime checks, comparable behavior, verified rollback'],
      ['Extract one capability','One seam can be routed, observed and owned independently','New API and operations burden, compatibility across both implementations','Traffic can be narrowed, both routes pass acceptance tests, ownership is explicit'],
      ['Move in phases','Account or data deadlines require staged cutover','Copy correctness, lag, target-only writes and external reconciliation','Rehearsed restore, change position, comparison and write fencing'],
    ],
    exercise:'The deadline moves forward two weeks. Replay still shows a mismatch in payment status at the target. The sponsor requests both runtime and cluster move. Write your recommendation and two credible options in six lines.',
    answer:'Identify the mismatch as an unresolved correctness risk and explain its effect on payments. Offer the supported runtime pilot with the data authority retained if independent and deployable, or a later combined cutover after agreed evidence. If compliance requires the move by the fixed date, evaluate a smaller affected scope or a documented stop window with the decision authority. State that no target writer activates while ownership/evidence remain ambiguous.',
  },
  {
    id:'teams',title:'Work with the team you actually have',
    intro:'Team experience changes how you get evidence and who makes decisions. Two capable engineers can also be new to the domain, release system or one another.',
    matrix:[
      ['Newly formed team','Start with a pairing session and one vertical slice','Agree review, tests, deployment, escalation and named decision rights','Can another engineer explain, deploy and recover the first slice?'],
      ['Experienced team','Ask for the last outage, constrained release and design shortcut that worked','Delegate local choices and bring cross-team guarantees and product constraints into review','Can owners defend their options and exit conditions?'],
      ['Split ownership','Map producer, consumer, infrastructure and support responsibilities','Agree contract evolution, escalation time and who can stop rollout','Does a failed handoff have a clear owner and evidence trail?'],
    ],
    diagram:{title:'Route a decision by its impact', lanes:[
      ['Local and reversible','Team proposes change','Validate at its boundary','Record if it matters later'],
      ['Shared or hard to reverse','Name affected owners','Review options and evidence','Assign a decision date'],
    ],caption:'Use the wider review for shared contracts, sensitive data, independent teams and irreversible changes. Delegate contained implementation choices.'},
    exercise:'Two senior engineers disagree over a separate inventory service. Write the question that would resolve the disagreement, evidence you can collect this week, who decides and a revisit trigger.',
    answer:'Use the same workload, ownership and constraints for both alternatives. Check whether release coupling or measured contention requires a separate boundary. A representative timed contention check and deployment history may settle the decision. Record the decision with affected teams and an observable condition for revisiting it.',
  },
  {
    id:'constraints',title:'Handle a fixed date, limited people and scope changes',
    intro:'The sponsor adds a major export feature midway through the first release and keeps the date. Approach this as a product decision with engineering evidence and an operating cost.',
    decisions:[
      ['Write the commitment','Name the milestone and user journey already promised, the date, team capacity, and the new feature’s hard requirement. Learn what the new scope replaces.'],
      ['Find the actual bottleneck','Check whether engineering time, environment access, data reconciliation, approval or acceptance testing is the critical dependency. Reduce scope at that bottleneck.'],
      ['Offer a small set of options','For each, describe shipped behavior, deferred capability, likely operational work, known risk and the evidence still needed. State an accountable decision date.'],
      ['Respond to new evidence','When a design assumption fails during implementation, update the decision, tell teams already building against it, and move the schedule while choices are available.'],
    ],
    diagram:{title:'Turn a scope request into a decision', lanes:[
      ['Understand','New capability','Find actual constraint','Identify reversible cuts'],
      ['Decide','Option and impact','Sponsor chooses','Update scope and owners'],
    ],caption:'A named decision owner prevents a progress update from silently becoming a commitment.'},
    exercise:'The export must contain confidential fields. The team can ship an approved manual export or a self-service export with incomplete policy review by the milestone. Draft the options and owner fields.',
    answer:'Make the approved manual option narrow, time-limited and owned if it can meet privacy, auditing and support requirements. Protect the authorization boundary on the automated option and adjust scope or date to validate it. Document the relevant policy and decision owner, including who accepts any burden introduced by the manual path.',
  },
  {
    id:'lean-release',title:'Release with limited QA and DevOps support',
    intro:'Assume developers will own the first release. Shape the release to the team’s ability to validate, observe and recover it. Use the same outcome signals in development rehearsal and on the real release.',
    decisions:[
      ['Define evidence early','Agree on representative acceptance examples with product and domain owners. Choose checks for incorrect data, inappropriate access, duplication, broken integration and startup failure where relevant.'],
      ['Make delivery repeatable','Use a versioned build and routine deployment path with environment configuration and credentials handled outside source. Capture who can stop the release, where to watch it, and which user journey to exercise.'],
      ['Prove recoverability','Check schema and data compatibility across old and new versions. Practice rollback or a forward repair appropriate to the data boundary. For irreversible data, verify backup and an applicable restore route.'],
      ['Review after it ships','Verify the journey, compare completion/error signals, and hand off a short runbook with escalation and ownership. Retest the riskiest assumption before widening rollout.'],
    ],
    diagram:{title:'A lean release with an explicit stop condition', lanes:[
      ['Before deploy','Acceptance checks','Rollback / repair rehearsal','Name release owner'],
      ['After deploy','Exercise real journey','Compare outcome signal','Continue or stop and recover'],
    ],caption:'A green health check can coexist with a broken customer path. Confirm completion with the evidence named before launch.'},
    exercise:'Tomorrow is the first release. A new application version writes a status the old readers cannot understand. No one has rolled back this service. Design the smallest safe release and conditions for stopping.',
    answer:'Roll out compatible readers first and keep the new writes disabled until the narrow path is verified. Rehearse stop or forward repair in a representative environment. Decide which metrics and customer actions gate rollout and name the operator. If the team cannot establish recoverability, defer the incompatible behavior or revise scope.',
  },
  {
    id:'decision-rhythm',title:'Run the day-to-day decisions',
    intro:'Make decisions where they can unblock delivery. Keep a short record of the decision, owner, alternatives, evidence, downside and revisit trigger. Revisit it when evidence invalidates a stated assumption.',
    matrix:[
      ['Requirements conflict','Turn both goals into scenarios and show the consequence of each choice','Decision owner and acceptance criteria','“What behavior may degrade and for how long?”'],
      ['Implementation uncovers a false assumption','Check the impact on existing work, decide whether to revert, revise or experiment','Updated decision, owners and next checkpoint','“Which team has already acted on the old assumption?”'],
      ['Operational symptom','Establish customer impact and compare two plausible causes before changing multiple variables','Safe mitigation and a recovery signal','“What would distinguish delayed processing from missing work?”'],
      ['Architecture review','Walk a normal request, one competing write and one failure after commit','One open risk, owner and date','“What remains durable after this step fails?”'],
    ],
    exercise:'A provider test shows the timeout can occur after acceptance and it offers no reliable lookup. Product promises immediate final confirmation. Write a decision record with the constraint, options, owner and next measurement.',
    answer:'Describe the uncertainty and the real consequence of a repeat. Present a durable pending path with an explicit escalation/reconciliation policy, a different provider or a revised business promise. The deciding stakeholders own product trade-offs and integration choice. Test the actual provider behavior and tracking evidence before signing off the revised guarantee.',
  },
];
