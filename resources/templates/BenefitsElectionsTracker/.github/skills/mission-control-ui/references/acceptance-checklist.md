# Acceptance Checklist

## Application
- [ ] All five dimensions filter independently with multi-select; OR within dimension, AND across dimensions.
- [ ] Group By changes presentation, not filtered population.
- [ ] Summary, trajectory, signal queue, and records use identical authorized scope.
- [ ] Unique employees and election records are counted separately.
- [ ] Drill-down preserves filter context; mobile, keyboard, focus, contrast, empty/error/loading states work.
- [ ] Waived, pending, rejected, carrier-confirmed, and effective statuses are not conflated.

## Excel ingestion
- [ ] Multiple `.xlsx` workbooks accepted; one employer per workbook validated from data, not filename.
- [ ] `Elections`, `Employees`, `Plan Offerings` loaded by sheet name; `Read Me` ignored.
- [ ] Required headers, identifiers, dates, and relationships validated with actionable file/sheet/row diagnostics.
- [ ] Explicit full/partial waivers retained; missing records not interpreted as waived.
- [ ] Carrier and plan validated against employer-scoped offerings.
- [ ] Same normalized provider contract used for Excel, synthetic, and Fabric sources.
- [ ] Duplicate/reimport behavior is idempotent; conflicts and invalid rows are surfaced.
- [ ] Import lineage and employer context retained; unauthorized employee data never exposed.
- [ ] Three unchanged demo workbooks yield 58 unique employees, 290 election records, and 2027-02-01 effective dates.
- [ ] Tests cover multi-sheet, multi-file, invalid schema/date/relationship, cross-employer filters, and reimport.
- [ ] Build, lint, and tests run; any unverified Fabric connection is explicitly disclosed.
