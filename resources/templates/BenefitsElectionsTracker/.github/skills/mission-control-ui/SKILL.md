---
name: mission-control-ui
description: Design, build, or review a Mission Control benefits election tracking Fabric App, including multidimensional filtering, Excel multi-workbook and multi-worksheet ingestion, employee and employer analytics, election trajectories, and exception handling.
---
# Mission Control: Benefits Election Tracking

## Purpose
Build an enterprise-ready benefits election tracking application. **One view of benefits elections. Unlimited ways to navigate.** Maintain a professional Fluent-inspired Mission Control visual language, without distracting science-fiction decoration.

## Required workflow
1. Inspect repository, existing app framework, data access, security, and tests. Preserve existing conventions.
2. Read [design-system.md](references/design-system.md) for the UX and visual vocabulary.
3. Read [filtering-and-analytics.md](references/filtering-and-analytics.md) for filtering, grouping, and metric semantics.
4. Read [domain-and-behavior.md](references/domain-and-behavior.md) for election relationships and processing stages.
5. **When using Excel, uploading workbooks, loading sample data, or connecting Fabric data, read [excel-data-ingestion.md](references/excel-data-ingestion.md) before implementing the provider or importer.** Follow its worksheet mappings, validation, idempotency, and ingestion tests.
6. Read [privacy-and-access.md](references/privacy-and-access.md) for authorization and safe data handling.
7. Implement the requested scope, verify against [acceptance-checklist.md](references/acceptance-checklist.md), and run build/lint/tests where available. State any gaps.

## Non-negotiable rules
- Support independent multi-select dimensions: Employee, Employer, Insurance Carrier, Coverage Type, Coverage Effective Date. OR within a dimension, AND across dimensions.
- Filtering determines the record population; View As/Group By determines presentation only. All panels must use the same authorized filtered population.
- Distinguish unique employees from election record counts; explicit waivers from missing elections; carrier confirmation from coverage effectiveness.
- Support **multiple .xlsx workbooks, one employer per workbook, and multiple named worksheets per workbook**, combined into one authorized dataset without mixing employer associations.
- Use a shared typed provider contract for synthetic, Excel, and Fabric-backed data; Excel import must not be coupled to UI components.
- Reject or quarantine invalid records with actionable diagnostics; never silently discard, invent, or duplicate elections on reimport.
- Never infer approval or coverage effectiveness from dates alone. Protect employee-level benefits data in queries, logs, exports, and shared views.
- Use synthetic, clearly labeled sample data only when actual data is unavailable and a demo is requested.

## MVP order
1. Mission Navigator and filtering.
2. Command Center summary metrics.
3. Election Records and drill-down.
4. Mission Trajectory individual and aggregate views.
5. Signal Center.
6. Excel multi-workbook ingestion with validation and source provenance, as soon as workbook data is required.

## Output
Deliver implemented changes, tests, setup guidance, assumptions, and explicit verified/unverified integration status. Do not claim a Fabric deployment or live data connection without testing it.
