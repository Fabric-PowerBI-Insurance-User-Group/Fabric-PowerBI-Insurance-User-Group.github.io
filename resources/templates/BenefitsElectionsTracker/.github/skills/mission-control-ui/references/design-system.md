# Mission Control UI Design System

Design north star: **Navigate freely. Understand instantly. Act confidently.** Professional Microsoft Fluent-inspired operations dashboard with restrained aerospace/GPS motifs.

| Color | Hex | Use |
|---|---|---|
| Navy | #172B4D | Navigation |
| Blue | #2563EB | Active |
| Green | #16A34A | Confirmed/completed |
| Amber | #F59E0B | Attention/delayed |
| Red | #DC2626 | Blocked/rejected |
| Violet | #7C3AED | Grouping |
| Ice | #F0F7FF | Surfaces |

Pair color with icon and text. Use accessible contrast, keyboard focus, reduced motion, responsive layout, and clear loading/empty/error states.

## Screens and signature components
- **Mission Navigator:** five independent searchable multiselects, effective date exact/range/presets, chips, Select All, Clear, persistent context.
- **Command Center:** unique employees, election records, confirmed, pending, needs attention, upcoming effective dates.
- **Election Records:** searchable, sortable, paginated, filter-aware table with details and preserved context.
- **Flight Plan / Mission Trajectory:** per-election checkpoints and aggregate stage distribution, completed/active/future/delayed/blocked states.
- **Signal Center:** actionable risk, rejection, missing data, delay and discrepancy queue.
- **View As / Group By:** Employee, Employer, Carrier, Coverage Type, Effective Date; changes only the presentation, not the selected records.
- Later: Mission Map, Timeline, Log, comparisons, saved views and permissioned export.

Use recognizable business labels alongside metaphorical titles. Avoid cartoon rockets and gamification. Mobile views must support 320px width without page overflow.
