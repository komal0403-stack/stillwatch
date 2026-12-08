# Incident command field guide

Use this guide to facilitate two exercises. In the first, a shared file server shows rapid renames, heavy writes and activity under a backup administrator identity. In the second, suspicious privileged activity reaches a second region during a zero-trust migration. The clinical records platform, federation service and replication pipeline share dependencies. Each decision below names the evidence that would justify it and the service that could suffer if it goes wrong.

The workspace exercises use synthetic incidents. Production actions in this guide belong to the named system owners using their authorized endpoint, identity, network and backup systems. Service probes, clean restores and custody records from those systems are the evidence an incident commander would need before declaring recovery.

## Establish incident command

| Owner | First decision | Record |
| --- | --- | --- |
| Incident commander | Set severity, open an independent communications channel, assign an investigator and service owners. | UTC declaration time, incident ID, decision owner, next update time. |
| Business or clinical lead | Identify the minimum functions users need now. In healthcare, confirm how clinicians will see current records and record new orders during disruption. | Tested care workflow, fallback owner, unresolved patient-safety risk. |
| Identity and infrastructure leads | Identify dependencies of the suspect account, file share, regional replica and identity service. | Named principals, affected resources, verified working path and rollback owner. |
| Evidence custodian | Secure short-retention logs and choose a representative host for acquisition. | Collection IDs, source timestamps and clock offsets, custody, restricted evidence location. |
| Privacy and legal lead | Determine affected jurisdictions, contractual duties, trigger time and reporting owner. | Authority or contract, deadline with timezone, facts known, receipt when filed. |

Start the reporting investigation at declaration. An active clock can precede a complete forensic account. The brief supplies no statutory duration. The legal lead records each applicable deadline and who can authorize an initial notification, then updates it as the facts change. Coordinate shared decisions independently of suspected corporate messaging. Escalate a loss of clinical access immediately through the clinical operations channel. [Incident response governance](https://csrc.nist.gov/pubs/sp/800/61/r3/final) · [Ransomware response checklist, part 2](https://www.ic3.gov/CSA/2023/231019.pdf)

## Case 1 · The shared file server

1. **Bound the damage.** Capture the affected share, first abnormal write time, active client sessions, process identifier and accountable service owner. Compare rename and write rates with the same share's normal backup window. Correlate the reported process name with a trusted endpoint event and changed file samples. A filename alone carries little diagnostic weight.
2. **Stop the writer.** Apply a targeted share or storage write restriction to the suspect identity and terminate its affected sessions. A confirmed local process may write below the share layer. Have the endpoint owner suspend or contain that writer using the approved endpoint control. Record the process identity and capture volatile state when feasible without prolonging active harm. Observe storage writes and independent file-change telemetry after the change.
3. **Keep business services usable.** Preserve a tested clean read path. If application writes must continue, route them to a validated separate store or invoke the application's documented downtime procedure. A writable share with a new name on the same compromised host provides little separation. Ask an application user to test the business operation, including any queue or write acknowledgement.
4. **Trace the credential.** Join the backup principal's sign-ins, source devices, active tickets, privilege grants and backup job schedule to the storage timeline. Compare the maintenance approval and account owner's expected actions through an independent channel. Preserve records of successful *and* failed attempts. Credential use alone cannot identify the human responsible.
5. **Find the spread.** Group file-service sessions and authentication events by source, destination and principal. Investigate new source-to-destination pairs and changes across multiple hosts soon after login. For a legacy host, use gateway decisions, SMB audit logs and directory logs to establish coverage. Mark unobserved segments as unknown.
6. **Choose the recovery path.** A live repair requires a bounded affected dataset, removal of the writer and its access, and independently validated host integrity. Restore verified data to a separate qualified volume, test permissions and application reads/writes, then switch a limited group. Where host trust remains uncertain, keep the affected system under containment and serve clients from a clean replacement. Preserve the original for investigation.

The two checks after containment answer different questions. Falling rename rates indicate that the observed behavior changed. A genuine business transaction shows whether useful service survived. A blind monitoring agent can also produce a quiet graph. Check collection health before lifting restrictions. [Ransomware response checklist, part 2](https://www.ic3.gov/CSA/2023/231019.pdf)

## Case 2 · Multi-region healthcare response

### Scope the enforcement decision

Feed authenticated identity, device or workload posture, resource identity and current incident restrictions into a policy decision service. Apply the resulting decision at an enforcement point that actually sees the traffic. A share ACL cannot contain raw local storage writes. A cloud gateway cannot enforce policy on a path that bypasses it. Cover the legacy path with a reachable host, switch or storage control and verify the effective decision at the destination. Begin with the affected resource and widen the scope when observed activity persists. [Zero trust architecture](https://csrc.nist.gov/pubs/sp/800/207/final)

| Scope, in escalation order | Targeted action | Evidence for widening or releasing |
| --- | --- | --- |
| Session or process | End a confirmed writer session, restrict the principal at the resource and suspend the confirmed process where supported. | Check fresh storage and session events. A second source with the same identity calls for identity-wide revocation. |
| Identity | Revoke active sessions and refresh grants across relying services, suspend risky privileges, expire affected access at resource boundaries and switch required jobs to a clean workload identity. | Verify that previously issued credentials fail at relying services. Local token-validation caches can delay revocation. Verify the replacement job independently. |
| Workload or segment | Restrict east-west paths to documented, necessary service pairs. Preserve clinical application access and federation through clean paths. | Use permitted and denied test flows at each enforcement point. An unidentified cross-segment route keeps containment open. |
| Dataset or regional replication | Fence the suspect writer and pause affected replication at both ends. Preserve watermarks and journal positions. Keep unaffected datasets flowing where policy and evidence permit. | Stop escalation once dirty writes cease and the clinical workflow is usable. Resume only after verifying a clean source and destination and reconciling the lag. |
| Service-wide emergency | If narrow controls fail, the commander and clinical lead activate the approved downtime workflow before widening isolation of the affected service. | Escalate continuing harm or an unavailable fallback immediately. Record the clinical decision and the residual risk. Full network disconnection is outside this exercise. |

### Re-establish identity and key trust

Keep federation serving legitimate users through previously verified infrastructure. Separate recovery administrators, signing-key management and backups from the suspect account. Restrict privileged changes to independently verified administrators on clean devices. Preserve federation configuration, signing history, role assignments and token issuance logs before remediation where feasible.

With the identity owner, validate the identity provider's software, configuration and signing material against a separately protected baseline. Establish a clean administrative path using independently verified people and pre-established recovery material. Re-enrol responders with phishing-resistant authentication. Reissue workload identities with minimum rights and short validity. Verify policy at each relying application. Conduct a controlled key rollover if signing material is suspect, verify propagation, and reject the old signing key on the incident owner's schedule. Re-establishing trust in a compromised issuer takes precedence over accepting fresh tokens from it.

For possibly exposed **data encryption keys**, inventory affected versions and ciphertext separately from federation keys. Protect access to the key service. Use new versions for new writes and plan rewrapping or re-encryption with the data owner. Keep old keys under restricted recovery custody until an authorized restore proves historical backups can still be read. Rotation cannot retract plaintext or ciphertext already obtained by an adversary.

### Investigate suspected insider use

Compare each identity's behavior with its normal job, peer role, scheduled maintenance window and approved source systems. A backup service can legitimately have high throughput. A privilege grant followed by a first-seen destination and file rewrites outside its scheduled window warrants investigation. Group correlated records by identity, workload and time. Preserve the raw records and baseline period with the finding. Confirm sensor health and alternate explanations. The incident commander owns the access restriction. HR and legal handle any personal attribution through restricted channels.

### Test continuity

Probe the user journey end to end. For clinical records, confirm an authorized reader sees the correct patient, record version and freshness timestamp. For writes, test safe order entry and read-back with a designated test record. Confirm an authorized sign-in and a rejected revoked session on a clean relying application. A successful login or HTTP status alone supplies little evidence of clinical usability.

The scenario's 99.99% objective allows **4 minutes 19.2 seconds** of downtime across a 30-day month under a time-based definition. The contract determines the actual window and measurement. Record observed downtime, data staleness and degraded functions separately. Read-only access can preserve visibility while still preventing critical write workflows. Activate the site's clinical downtime protocol if the latest orders or medication records cannot be validated. The clinical lead owns the decision to use a stale view and subsequent reconciliation.

## Verify a backup and promote clean service

| Gate | Evidence to collect | If the check fails |
| --- | --- | --- |
| Provenance and retention | Obtain the snapshot identity, creation time, object version and retention/lock audit from an independently controlled vault. Compare against the earliest plausible compromise, including earlier identity misuse. | Quarantine the candidate. Test an earlier generation or independent copy. |
| Byte integrity and key access | Verify the trusted, independently protected manifest or signature. Compare freshly calculated digests of restored objects. Test authorized decryption through the recovery key path. | Preserve the mismatch and suspect copies. Investigate manifest authority, storage or keys. |
| Clean-room restore | Use isolated recovery credentials, verified base images, restricted egress and a read-only backup source. Restore to a separate destination. Check for known indicators, unexpected executables, persistence and configuration drift. | Keep the candidate isolated. Select an earlier candidate or escalate the absence of a usable copy. |
| Application consistency | Validate database consistency, file counts and permissions. Use synthetic records to exercise application reads and writes. Reconcile transactions between the snapshot and incident watermark from trusted journals. | Quantify missing or conflicting records. Obtain the data owner's disposition. |
| Cross-region readiness | Validate destination policy, issuer trust, key access, monitoring and service dependencies. Fence the old writer. Compare source and target sequence numbers. Test an authorized and a denied request in the recovery region. | Hold promotion. Document actual data age and the service fallback. |
| Controlled return | Direct a limited cohort to the clean path. Observe errors, data freshness, writes and identity decisions. Obtain service-owner sign-off, then expand traffic in stages and transfer write ownership once. | Fence new writes, preserve the new journal and reconcile committed transactions before redirecting the cohort to a verified path. |

A matching digest proves equality with the reference bytes. Even a correctly locked backup can contain pre-existing corruption. Independent provenance, a working decryption path and application-level validation answer separate recovery questions. For live restoration, retain forensic copies of affected volumes and keep a clear record of which clean generation supplied each restored dataset. [Recovery of data integrity](https://csrc.nist.gov/pubs/sp/1800/11/final)

## Evidence, communications and closure

**Evidence handoff.** Assign each item a case ID, source system, collection method, collector and UTC timestamp. Record clock skew, original format, SHA-256 digest, protected evidence location and access classification. Keep originals under restricted, retention-enforced storage and analyze working copies. Record each transfer with sender, receiver, time, purpose and digest verification. Clinical or personal data stays in the appropriate evidence system. Share minimum necessary identifiers in general incident reports. A chain of hashes stored with mutable records needs an independent trusted anchor to demonstrate tampering by someone who can rewrite the entire store. [Forensic evidence handling](https://www.nist.gov/publications/guide-integrating-forensic-techniques-incident-response)

**Situation update.** The commander sets an update cadence. Send an immediate update on patient-safety impact, wider spread, failed recovery verification or suspected compromise of identity trust. Each update records the last verified time, confirmed impact, suspected scope, successful and failed controls, service or clinical workaround, next decision, decision owner and expected update. Privacy and legal approve external notices for the applicable jurisdiction. Preserve versions, recipients and delivery receipts. A draft or exported brief requires an authorized person to submit it.

**Close and harden.** Agree on a monitoring interval based on the workload cycle and independently verify fresh telemetry throughout it. Before closing, check access revocation at downstream systems, application-owner validation, data reconciliation, evidence custody and remaining notification deadlines. Assign an owner and due date to each follow-up. Prioritize separate backup administration and retention tests, managed service identities, controlled access to recovery keys, enforcement on missing east-west paths, and gateway or endpoint coverage for legacy hosts. Schedule a repeat restore and a regional failover exercise that includes fencing, application checks and a return to normal service. [Incident response and organizational improvement](https://csrc.nist.gov/pubs/sp/800/61/r3/final)
