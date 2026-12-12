# Benefits Election Domain

Suggested entities: Employer(id,name), Employee(id,employerId,name), Carrier(id,name), CoverageType(id,name), PlanOffering(employerId,coverageType,carrier,plan), Election(id,employeeId,employerId,coverageType,carrier,plan,decision,status,effectiveDate,submittedAt,sentAt,confirmedAt), Checkpoint(electionId,stage,status,timestamp), Signal(electionId,type,severity,owner,nextAction), Activity(electionId,actor,timestamp,change).

An employee can have multiple elections. Employer affiliation must be sourced from the election context, not assumed from current employment. An explicit `Waived` decision is a real election record and may have no carrier or plan. Do not count waivers as carrier-confirmed coverage. Missing election data is not a waiver.

Illustrative lifecycle: Submitted -> Validated -> Sent to Carrier -> Carrier Confirmed -> Coverage Effective. Configure actual business states; allow rejection, correction, cancellation, and retroactive changes. An effective date is not evidence coverage is active. Keep processing progress, health, schedule, and effective date distinct.

For Excel sources, read [excel-data-ingestion.md](excel-data-ingestion.md). Map Elections, Employees, and Plan Offerings into these entities; use Employer ID, Employee ID, and Election ID as stable keys. Validate plan offerings by employer + coverage type + carrier + plan. Preserve source file, sheet, and row references for troubleshooting.
