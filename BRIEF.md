# Hub Ops Agent: one-page brief

**The prospect (fictional).** A mid-size last-mile delivery company in Ho Chi Minh City: about 40 hubs, 1,500 shippers and 60,000 parcels a day for e-commerce platforms. The pilot slice in the demo covers 4 hubs. Users: hub managers and the area operations manager daily, in Vietnamese or English; the operations director weekly.

**Their problem.** Every morning, each hub manager pulls delivery scans from the TMS, staff records from HR and the roster from a shared sheet that hub leads type by hand. The three disagree: re-uploaded scans inflate failure counts, the roster lists people HR says have left, and a forecast is sometimes missing. Questions like "how did we do last week?" and "are we short tomorrow?" take about an hour to answer, so staffing gaps are found late. A short hub runs out of time on its routes, and failed deliveries cost re-delivery trips and platform SLA penalties. Meanwhile new shippers quit in their first month, which keeps the short hubs short.

**Why this problem.** I have seen it up close through family who work in last-mile operations. The same few questions every day, over messy data (duplicates, mixed formats, conflicting sources, gaps): a good fit for an agent with fixed, tested tools, and a test of honesty, since the right answer is sometimes "I can't tell you that".

**The two people in the room**

| | Business stakeholder: Head of Operations (owns the budget) | Technical expert: Head of Data & IT |
|---|---|---|
| Cares about | Failed-delivery rate and SLA penalties, cost per parcel, part-timer and overtime spend, not disrupting hubs during peak season, a clear exit if it fails | Whether the numbers are right and traceable, customer data security, integration with TMS, HR and sheets, who maintains it, lock-in |
| Main objections | "We already have a BI dashboard." "What does it cost, and what if it doesn't work?" "A TMS vendor is offering an AI add-on." | "LLMs make up numbers." "Our data cannot leave our servers." "Our data is too messy for AI." |
| My answer | Dashboards answer predicted questions; managers ask follow-ups in their own words, answered from the same verified queries. Keep the dashboard for fixed KPIs. A fixed-price pilot with success metrics agreed on day one (below). Unlike a TMS add-on, it works across TMS, HR and sheets, and they own the code. | The model never calculates: every number comes from a tested query, a number check blocks any it cannot trace, and every answer traces down to raw rows. Open-weight model on their hardware: no data leaves. Messy data: explicit rules that flag, never guess. Expert know-how is kept as rules a hub manager can read and change; code, not the model, applies them. Measured: 33 of 33 questions used while building, 12 of 14 held out, no untraceable number shown; on multi-step "why" questions, 60/60 runs pass with the expert rules, 0/60 without. |

**What the demo shows.** On synthetic data (company, people and numbers invented): last week's failed-delivery rate (468 re-uploaded scans removed); tomorrow's shortfall (Thu Duc is 7 shippers short; Binh Thanh's forecast is missing, which the agent says instead of guessing); new-shipper attrition (up from 15.8% to 26.3% of each month's hires); and the question a manager really asks, "why is Thu Duc worse?". There the expert's rules connect the numbers: shippers running out of time at a hub that is already short means too few people, not customer problems, so the next step is to request part-time shippers from the city pool by 15:00. The agent recommends; the manager decides.

**The pilot: 6 weeks, 3 hubs.** Weeks 1–2: golden questions and rules written with their hub managers; time today's morning routine. Weeks 3–6: daily use, with every answer marked right or wrong by the manager. Success is agreed up front: time saved each morning, share of answers marked right, shortfalls flagged before the 15:00 pool deadline. If it holds, the next stage is the agent drafting the pool request for the hub lead to approve.

**Assumptions and limits**
- The staffing standard (40 parcels per shipper a day, 10% buffer), the handbook and three rule thresholds are my assumptions.
- The agent does not forecast; anything beyond its four lookup tools and two playbooks gets a clear refusal.
- The small local model (qwen3:8b) still misses some questions; every answer carries its trace.
- The eval: 47 questions written by me, scored automatically; the pilot replaces it with the managers' own.
- The web page is a local demo with no sign-in yet: a pilot runs inside their chat tool, with single sign-on.
