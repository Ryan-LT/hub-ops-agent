# Hub Ops Agent: one-page brief

**The prospect (fictional).** A mid-size last-mile delivery company in Ho Chi Minh City: about 40 hubs, 1,500 shippers and 60,000 parcels a day for e-commerce platforms. The pilot slice in the demo covers 4 hubs.

**Their problem.** Every morning, each hub manager pulls delivery scans from the TMS, staff records from HR and the roster from a shared sheet that hub leads type by hand. The three disagree: re-uploaded scans inflate failure counts, the roster lists people HR says have left, and a forecast is sometimes missing. Questions like "how did we do last week?" and "are we short tomorrow?" take about an hour to answer, so staffing gaps are found late. A short hub runs out of time on its routes, deliveries fail, and failed deliveries cost re-delivery trips and platform SLA penalties. Meanwhile new shippers quit in their first month, which keeps the short hubs short.

**Who uses the agent.** Hub managers and the area operations manager, daily, in Vietnamese or English. The operations director, weekly.

**Why this problem.** I have seen it up close through family who work in last-mile operations. It asks the same few questions every day, and its data is messy in the usual ways (duplicates, mixed formats, conflicting sources, gaps). That makes it a good fit for an agent with fixed, tested tools, and a good test of honesty: the right answer is sometimes "I can't tell you that".

**The two people in the room**

| | Business stakeholder: Head of Operations (owns the budget) | Technical expert: Head of Data & IT |
|---|---|---|
| Cares about | Failed-delivery rate and SLA penalties, cost per parcel, part-timer and overtime spend, not disrupting hubs during peak season, a clear exit if it fails | Whether the numbers are right and traceable, customer data security, integration with TMS, HR and sheets, who maintains it, lock-in |
| Main objections | "We already have a BI dashboard." "What does it cost, and what if it doesn't work?" "A TMS vendor is offering an AI add-on." | "LLMs make up numbers." "Our data cannot leave our servers." "Our data is too messy for AI." |
| My answer | Dashboards answer the questions someone predicted; managers ask follow-ups in their own words, and the agent answers them from the same verified queries. Keep the dashboard for fixed KPIs. A fixed-price 6-week pilot on 3 hubs with success metrics agreed on day one. Unlike a TMS add-on, it works across TMS, HR and sheets, and they own the code. | The model never calculates: every number comes from a tested query, a number check blocks any number it cannot trace, and every answer has a trace down to raw rows. Open-weight model on their own hardware: no data leaves. Messy data is handled by explicit rules that flag rather than guess, and the cleaning log makes data quality visible. Measured: 97% on the golden set, 83% on a held-out set, no untraceable number shown. |

**What the demo shows.** Three questions on synthetic data: last week's failed-delivery rate and why (the TMS re-uploads 1,504 scans; Thu Duc's shippers are running out of time); tomorrow's shortfall (Thu Duc is 7 shippers short, Go Vap is tight, and Binh Thanh cannot be sized because its forecast is missing, which the agent says instead of guessing); and new-shipper attrition (up from 15.8% to 26.3% of each month's hires, worst at Thu Duc, with the onboarding rules from the handbook).

**Assumptions and limits**
- All data is synthetic, shaped after real hub operations. Company, people and numbers are invented.
- The staffing standard (40 parcels per shipper per day, 10% buffer) and the handbook are assumptions to replace with the customer's own.
- The parcel forecast is taken as given; the agent does not forecast. Four tools only: anything else gets a clear refusal.
- The model is a small local one (qwen3:8b). It still misses some questions (see the eval), which is why answers carry their trace and unverifiable numbers are blocked.
- The eval is 41 questions written by me and scored automatically. In a pilot, the first deliverable is a golden set written with the hub managers.
- No user interface, sign-in or permissions yet: a pilot would run inside the customer's chat tool, with single sign-on.
