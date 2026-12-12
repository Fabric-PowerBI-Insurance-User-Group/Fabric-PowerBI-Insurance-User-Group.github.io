# Filtering and Analytics

Canonical filters: employeeIds[], employerIds[], carrierIds[], coverageTypeIds[], effectiveDate {mode: all|exact|multiple|range|preset, dates[], from, to, preset}. Empty means unrestricted. OR within a dimension; AND across dimensions. Validate dates and document timezone and inclusive bounds.

Compute `authorizedElections` first, then `filteredElections` from all active predicates. All charts, records, signals, and summary cards use this same population. Group By/View As does not alter it. Preserve filters during drill-down and back navigation; active chips and zero-result states must be visible.

Metrics:
- Unique Employees: distinct stable Employee ID values in filtered election records.
- Election Records: count distinct authoritative Election IDs after validated deduplication.
- Confirmed: authoritative carrier-confirmed elections, not waived or merely effective-date-passed.
- Pending: configured pending statuses, excluding rejected, waived, unknown unless explicitly defined.
- Needs Attention: distinct elections with unresolved actionable signals.
- Upcoming Effective Dates: clearly labeled count and defined as-of period.

Test multi-value OR, five-dimension AND, dates, grouping invariance, employee deduplication, zero matches, preserved context, and permission-first aggregation. Waived election records remain filterable by employee, employer, coverage type and date even when carrier is blank; carrier filters must not implicitly assign a carrier to waivers.
