# Stillwatch
A single-operator incident-response workspace for two synthetic ransomware cases.

[Open the live Stillwatch dashboard](https://komal0403-stack.github.io/stillwatch/)

## Run locally
Run with Node.js 22.13 or newer. No npm install or API keys are required.
```
node server.mjs
```
Open the address printed in your terminal. SQLite stores decisions in data/. Use STILLWATCH_DATA to select another directory. Run the workflow checks with node tests/workflow.mjs.

## Client walkthrough
1. Open the topology and inspect the file server. In Signal explorer inspect the correlated privilege and lateral-access events and mark one reviewed.
2. Preview Restrict suspect writes. Compare the denied operation with the retained read and token-validation paths. Record a decision reason. Apply the remaining scoped controls.
3. In Recovery lab choose the altered candidate first. Inspect the rejected digest. Repeat with the recovery candidate and run each gate. The identity check verifies signatures with ephemeral keys. Record the canary scope and fallback. Exercise rollback.
4. In Evidence ledger register a local file, add a handover note and enter a reporting deadline confirmed by the legal lead. Export the journal and retain its head independently. Verify using node tools/verify.mjs journal.json TRUSTED_HEAD.
5. Switch to the healthcare incident. Use the response guide to discuss stale clinical records, key exposure, evidence custody, emergency workflows and failover authority.

## Data and boundaries
Import public/desk/samples/telemetry.json or collect a one-minute sample using Python 3:
```
python3 tools/collect.py /path/to/sample-directory fs-prod-01 > telemetry.json
```
The read-only collector compares regular-file metadata in one directory. It estimates renamed files by inode and writes by positive file-size growth. Overwrites, transient activity, hard links and inaccessible files limit coverage. Normalized endpoint and identity events can also be imported. See core/engine.mjs for validation and core/catalog.mjs for detection rules.

Containment and continuity are policy exercises. The project has no privileged connections to enterprise IAM, EDR, clinical records or replication systems. Snapshot restoration uses synthetic records in memory. Model results do not establish an actual clinical SLA, immutability or malware clearance. Journal fingerprints need independent custody. The local server binds only to loopback.
