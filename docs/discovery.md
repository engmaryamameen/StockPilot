# Discovery and release evidence

Initial audience: a general small shop. This is a provisional choice from the project brief; no owner or staff interviews have been supplied yet.

## Audience hypothesis

The first audience is an owner of a single small retail shop who needs to know what is available, what to reorder, and why a count changed. Staff are a second audience for receiving stock and handling orders with limited permissions. [Square's small-business inventory guide](https://squareup.com/us/en/the-bottom-line/operating-your-business/how-to-do-effective-inventory-management-for-small-business) describes item tracking and low-stock alerts as everyday merchant workflows; its [inventory alert guidance](https://squareup.com/help/us/en/article/8333-create-inventory-alerts) also ties thresholds to avoiding stockouts and overstocking. These sources support the problem area, not a claim that StockPilot fits a particular shop. Interviews below must validate the language, workflow, and scope.

## Interview checklist

Interview at least two shop owners or staff. Ask each to demonstrate how they receive stock, sell an item, count inventory, handle returns and damage, identify a shortage, and trace a discrepancy. Record the steps, tools, terminology, and points of confusion. Use fictional products and customers in recordings and development data. Then choose one shop type and adjust the screens and data fields to match the observed workflow.

| Interview | Shop type | Current workflow | Observed issues | Changes to StockPilot |
| --------- | --------- | ---------------- | --------------- | --------------------- |
| 1         | Pending   | Pending          | Pending         | Pending               |
| 2         | Pending   | Pending          | Pending         | Pending               |

## Usability and deployment

### Local engineering verification

On December 14, 2026, an isolated local test shop was used to exercise registration, product creation with opening stock, a supplier receipt, an order draft and completion, product ledger reconciliation, invitation acceptance with restricted product-only access, persistence after refresh, and an owner permission update that appeared in the staff navigation after refresh. The dashboard's date range and totals were checked in the browser at local midnight. The layout was inspected at 390×844, 768×1024, and 1440×900. Automated API and web tests, type checks, formatting, and the production build passed. These are engineering checks, not observations from real shop users.

| Item                                                  | Evidence |
| ----------------------------------------------------- | -------- |
| Two people test the five journeys on phone and laptop | Pending  |
| Feedback and resulting changes                        | Pending  |
| Stable deployed demo link                             | Pending  |
| Screenshots and short walkthrough                     | Pending  |
| Portfolio case study and measured results             | Pending  |

The app should not be presented as released or research validated until these are filled in with real evidence.
