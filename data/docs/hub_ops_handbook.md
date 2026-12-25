# Hub Operations Handbook (fictional, demo only)

## staffing
- One full-shift shipper handles 40 delivery attempts a day in the city (motorbike).
- A new shipper carries at most 25 parcels a day in their first 2 weeks, not 40 (see onboarding).
- A shipper who works only the morning or only the afternoon counts as 0.5 of a shipper.
- Required shippers for a day = forecast parcels / 40, rounded up.
- Plan a 10% buffer for no-shows: target = required x 1.1, rounded up.
- Status: "short" when confirmed shippers are below required, "tight" when at or above required but below target, "ok" at or above target.
- Only shippers with a shift on the roster count as confirmed. A roster row with no shift is unconfirmed until the hub lead fills it in.

## escalation
- A hub short by more than 2 shippers for tomorrow must request part-time shippers from the city pool by 15:00 today.
- If the pool cannot cover it, the hub lead agrees with the area manager which routes move to the next day, before 18:00.
- The HR system is the source of truth for who is employed. The hub roster sheet is the source of truth for who works which shift.

## failed_deliveries
- A failed delivery is an attempt scanned as FAILED. Failed-delivery rate = failed attempts / all attempts, after duplicate re-uploads are removed.
- Target: at or below 10% per hub per week.
- Every failed scan needs a reason. Hub leads review the share of "no reason recorded" weekly; above 5% means the shippers need a refresher.
- A failed parcel is re-attempted the next working day; the second attempt is counted as a new attempt.

## reason_codes
- customer unreachable: the customer does not answer the phone or the number is unavailable.
- customer asked to reschedule: the customer is away or asks for another day.
- wrong address: the address or phone number on the order is wrong or cannot be found.
- customer refused: the customer refuses the parcel.
- no cash for COD: the customer cannot pay cash on delivery.
- shipper ran out of time: the shipper could not reach the stop before the end of the shift. Rising numbers usually mean routes are overloaded.
- weather: heavy rain or flooding.

## onboarding
- New shippers spend their first 2 days riding along with a senior shipper; they do not carry their own route.
- In their first 2 weeks, new shippers carry at most 25 parcels a day.
- The hub lead checks in with each new shipper on day 7 and day 21.
- Early attrition = a new shipper leaving within 30 days of their start date. It is tracked monthly by hiring cohort; a cohort is only complete 30 days after its last hire.
