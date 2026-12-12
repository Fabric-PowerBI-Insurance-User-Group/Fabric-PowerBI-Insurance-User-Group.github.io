# Excel Multi-Workbook and Multi-Worksheet Ingestion

## When to apply
Use this contract when the app imports employer enrollment `.xlsx` workbooks, reads multiple sheets, consolidates employer data, or replaces demo data with Fabric tables. This guidance specifies the data contract, not a claim that the skill itself reads files. Implement a real parser/provider in the app.

## Workbook contract
- Support multiple `.xlsx` files, **one employer per workbook**, without hardcoding file names or employer count.
- Locate sheets by **case-insensitive normalized worksheet name**, never by index. Required: `Elections`, `Employees`, `Plan Offerings`. Optional/documentation-only: `Read Me` (do not import as business data).
- Read the first header row and all populated rows of each required sheet; tolerate blank trailing rows; reject missing required headers and ambiguous duplicate header names.
- Read Excel Tables or worksheet cell ranges as appropriate; don't assume a fixed row count or that all workbooks contain the same number of employees.
- Support multiple worksheets within the same file and combine all validated workbooks into one logical dataset while preserving `Employer ID` and source lineage.

## Actual demo sheet mapping
**Elections** columns:
`Election ID`, `Employer ID`, `Employer`, `Employee ID`, `Employee Name`, `Coverage Type`, `Insurance Carrier`, `Plan Name`, `Election Decision`, `Election Status`, `Processing Stage`, `Coverage Effective Date`, `Submitted Date`, `Carrier Sent Date`, `Carrier Confirmed Date`, `Exception Type`, `Action Owner`, `Last Updated`.

**Employees** columns:
`Employee ID`, `Employee Name`, `Employer ID`, `Employer`, `Enrollment Summary`.

**Plan Offerings** columns:
`Employer ID`, `Employer`, `Coverage Type`, `Carrier`, `Plan Name`, `Annual Enrollment Effective Date`.

**Read Me:** documentation; never treat as election data.

Map workbook columns to typed domain entities and preserve raw values for diagnostics. Trim benign whitespace in IDs/headers without modifying meaningful values. Date cells may be native Excel dates, serial numbers, or ISO/locale-formatted strings: parse deterministically, detect 1900/1904 date system when relevant, and normalize **coverage effective dates as date-only values** without timezone shifts. Do not silently coerce ambiguous dates.

## Relationships and validations
1. Verify each workbook contains exactly one distinct nonblank Employer ID across its business sheets, and employer name is consistent; do **not** derive identity from filename.
2. Verify Election IDs are unique within the intended business scope; detect duplicate Employee IDs with inconsistent employer/name details; do not assume employee names are globally unique.
3. Verify each election's Employee ID exists in `Employees` for the same Employer ID.
4. For `Elected` rows, verify nonblank carrier and plan, and a matching `Plan Offerings` row by Employer ID + Coverage Type + Carrier + Plan Name.
5. For `Waived` rows, preserve the election with no carrier/plan. Distinguish full waivers (all offered coverage types waived) from partial waivers; missing rows must never imply a waiver.
6. Validate required IDs, coverage types, election decision/status, dates, and logical ordering of processing timestamps. Preserve unknown statuses explicitly rather than inventing transitions.
7. Detect duplicate records across files and reimports; log conflicts. Do not silently merge different employers, overwrite a newer election, or count repeated imports twice.
8. Quarantine invalid rows or reject a workbook according to a documented, consistent policy. Provide file, worksheet, row number, column, and reason for each diagnostic; make import outcome visible to users.

## Data provider abstraction
Expose one typed, authorized contract consumed by the UI, e.g. `BenefitsDataProvider.load(context): Promise<BenefitsDataset>`. Implement distinct adapters as appropriate:
- `SyntheticBenefitsProvider` for explicitly labeled prototype fixtures.
- `ExcelBenefitsProvider` for validated workbook imports (server-side parsing preferred).
- `FabricBenefitsProvider` for normalized Fabric-backed tables.

All providers return the same normalized Employer, Employee, PlanOffering, Election, Checkpoint, Signal structures. Keep workbook parsing, normalization, authorization, and UI state in separate modules. Do not couple React components to `.xlsx` parsing or filesystem paths.

## Fabric architecture
For MVP, ingest from a configured, authorized source or user-uploaded workbooks through a server-side service. For production, land raw files in an approved Fabric location, validate and normalize into Fabric tables, and query through a supported authenticated data access layer. Confirm current supported Fabric App runtime and APIs before implementing. Do not require client-side access to storage credentials or lakehouse internals. Keep provenance fields (`sourceFile`, `sourceSheet`, `sourceRow`, `importBatchId`, `importedAt`).

## Idempotency and updates
- Give every import a batch ID, content checksum, employer ID, and status; record outcomes.
- Reimporting an identical workbook must not create duplicate election records.
- Choose a documented merge/upsert or replace-by-employer-and-enrollment-period policy; do not silently delete historical elections.
- Define conflict handling for corrected elections and changed plan offerings; preserve audit lineage.
- Never move or rewrite existing production storage locations without explicit configuration/approval.

## Demo fixture expectations
The three provided synthetic workbooks each have four sheets (`Elections`, `Employees`, `Plan Offerings`, `Read Me`) and respectively 12, 19, and 27 employees, with five offered coverage types and annual effective date **2027-02-01**. Treat these as test fixtures, not hardcoded production assumptions. Seven carriers appear across the offerings. Explicit full and partial waivers are present. Validate the real contents rather than assuming counts or statuses.

## Acceptance tests
- Load 3 workbooks and all 3 business sheets each; skip `Read Me`.
- Consolidate records across employers while preserving employer-scoped keys and relationships.
- Verify 58 distinct employee IDs and 290 election records for the unchanged demo fixtures, with no double counting on repeated import.
- Verify every annual coverage effective date is 2027-02-01.
- Verify all-waived employees and partial waivers remain visible and never counted as confirmed coverage.
- Validate multiple medical/dental plans and carrier/plan offering relationships.
- Test missing worksheet, missing column, blank ID, invalid date, orphan election, duplicate election, conflicting employer, invalid plan, and partial import.
- Verify filters and summary metrics operate across all employers after import, with permissions enforced before aggregation.
