# Market scan: is anyone doing this already?

- Date: 2026-11-26
- Question: is there anything in the market similar to the idea in [brief.md](brief.md)?
- Method: web search. Most sources are vendor marketing, so treat their claims as claims.

## Short answer

Nothing found sells the whole thing: a tag on home equipment that opens a record the homeowner owns, that any provider can log to, where the homeowner picks who gets the service button. Every individual piece does exist, and some sit inside software the pilot providers already pay for.

## Closest matches, most threatening first

### 1. Field service software (the biggest threat)
- ServiceTitan techs already scan a barcode or QR code on equipment to pull up model, serial number and service history. If there's no match, they create the record from the scan.
- ServiceTitan shops also put QR stickers on equipment they install, and those stickers open the shop's own online scheduler. That is the "Request service" button, inside a tool they already pay for, with nothing extra to enter.
- How it differs: the sticker always sends the homeowner back to the provider who placed it, and each shop's history stays in its own system.

### 2. Contractor label systems
- Shurtape's Duck Pro BR Code labels with the free BitRip app go on rooftop units, boilers and water heaters. Each scan records a time and location, and other app users with access to the code can see the data. Sold through distributors, used mostly in commercial work.
- Equip.ID, FlowPath and Tapped Tags do the NFC version for commercial and field service work.
- A 2014 product (ACHR News) already let customers scan a QR tag on HVAC equipment to request service. Twelve years later, that still isn't standard practice.

### 3. Manufacturer connected equipment
- Resideo Pro-IQ (Honeywell Home ElitePRO thermostat, ACHR 2026 residential product of the year) puts the contractor's logo on the thermostat screen and in the homeowner's app, and sends the contractor alerts before a system fails. The contractor pays per household; free to the homeowner.
- For HVAC, that is our business model and pitch, backed by live equipment data instead of a sticker.

### 4. Homeowner record apps (crowded, many failures)
- Centriq: fills in records from a label photo, distributed through home builders, claims 400,000+ homes.
- HomeBinder: only handed out by professionals such as real estate agents.
- Equiptic: new, HVAC focused, shares the home's history with the tech you book.
- Others: HomeZada, Hearth, ZYYAH, RezDox.
- Failures: HouseFix ("Carfax for homes") shut down in 2012. Porch's 2014 home history reports on Realtor.com never became the standard.

## What looks unclaimed
- A neutral record tied to the physical unit and shared across providers.
- A service button the homeowner controls and nobody can buy.
- Verified visit logs from secure tags. Every competitor found uses plain QR codes.

## Contrarian read
- **Nobody offers the unclaimed part because providers don't want it.** Every existing sticker keeps the customer with whoever placed it. We ask the first provider to put up a sticker that makes it easier to switch to the next one. The pitch has to beat "a free QR sticker to my own scheduler," which ServiceTitan shops already have.
- **Double logging could kill the pilot.** A ServiceTitan tech already logs equipment there. Asking them to log it again in our app is how the 80% logging target fails. Since integrations are out of v1, pilot with shops not on ServiceTitan: small shops on paper, or shops on Jobber or Housecall Pro.
- **The real competitor is the provider's software, not Centriq.** The dead homeowner apps support the brief's bet that providers should do the work. That bet puts us up against software the provider already uses.
- **Nobody in this market is asking for secure tags.** Competitors use QR stickers at roughly $0.50 to $3 each. Ours work out to about $3.60 to $4 each. Providers need a benefit they can feel to justify that, and "verified" may not be one they care about yet.

## Housecall Pro and Jobber (added 2026-11-26)

| | ServiceTitan | Housecall Pro | Jobber |
|---|---|---|---|
| Equipment records | Yes, dedicated | Yes, "Property Profiles" with service history and equipment life for replacement recommendations | No dedicated module found. Staff suggest custom fields on the client record |
| Tech scans a code on the unit | Yes, barcode or QR | Not mentioned | Not found |
| QR sticker to the shop's scheduler | Yes, used by shops | Not found | Not found |
| Customer sees equipment records | Not checked | Not mentioned | Not found |

- A Jobber community user said they couldn't justify paying for Jobber without equipment history lookup. The thread itself blocked automated reading, so this comes from a search summary.
- Housecall Pro plans run roughly $59 to $329 a month across three tiers; sources conflict on exact figures.
- **Pilot implication:** Jobber shops have the weakest equipment history and a stated need, so they are the best pilot target. Housecall Pro shops are next. ServiceTitan shops are the worst fit until there is an integration.

## Ways to add value for providers

Ranked by how much only a shared, tag-anchored record can do it. Every idea stays inside the brief's rules: the homeowner owns the record, the button is never sold, no leads, no unsolicited outreach.

### Only we can do these
1. **Arrive prepared.** A tech who taps sees model, serial, refrigerant, past repairs and parts from every provider (anonymized) before touching the unit. Fewer second trips and faster diagnosis, which also helps junior techs during the labor shortage. This is the main reason a second provider logs at all, so it drives the growth loop.
2. **Proof you were there.** A secure tag tap plus photos and a timestamp makes a visit log hard to fake. Useful in "you never came" disputes, warranty claims and home warranty company claims. This is the selling point for secure tags: not security, evidence.
3. **Keep the customer through a home sale.** A sale is usually where a provider loses a home. With a record that transfers, the new owner sees "Maintained by [provider]" and the button on day one. The new owner can still swap, so it stays fair.
4. **Warranty registration with visible proof.** Lennox, Trane and Goodman tie the longer warranty to registration within 60 days (Trane: about 5 years base vs 10 registered). Trane tells homeowners not to assume the dealer registered. Tag setup already captures make, model, serial and install date, so the record can pre-fill registration, remind the tech before day 60, and show the homeowner "Registered" on the card. Manufacturer portals likely have no public API, so start with pre-filled details and a deadline reminder.

### FSM tools already do these, so they matter mainly to shops on paper
5. **Tune-up reminders that renew maintenance plans.** Recurring revenue is the theme of 2026 trade coverage. Vendor figures put plan renewal at roughly 70 to 85% a year, with automated renewal campaigns doing better than manual ones. "Your tune-up is due" goes to the homeowner, and Request service goes to whoever holds the button. This is what justifies $1 per home per month.
6. **A clean visit summary for the homeowner.** Photos, what was done, what is due next. Small shops look professional for free, since it comes straight out of the visit log.
7. **Replacement planning.** Equipment age, repair count and old refrigerant visible to the homeowner and to the button holder. Housecall Pro already does a version from a single shop's data. Ours covers every provider's history. Shown to the homeowner first so it reads as planning ahead, not upselling.
8. **Review prompts after a visit.** Every FSM already does this. Cheap to add, but not a reason to switch.

### Avoid
- Scheduling, invoicing or payments. That turns us into a worse Housecall Pro at a fraction of the price. Stay a layer that FSM tools can sit beside.
- Anything that sells homeowner data to manufacturers, insurers or home warranty companies.

## Not checked
- Carrier, Lennox and Trane dealer programs.
- Actual user numbers for Equiptic, Centriq and ZYYAH.
- Housecall Pro customer portal and plan tiers for equipment features.

## Sources
- [ServiceTitan: Track & Manage Installed Equipment](https://help.servicetitan.com/residential-s-r/docs/track-manage-installed-equipment)
- [ServiceTitan Community: QR codes on equipment with Scheduling Pro](https://community.servicetitan.com/t5/Scheduling-Pro-powered-by/Success-with-Scheduling-Pro-The-Power-of-QR-Codes-on-Equipment/ta-p/36559)
- [ACHR News: Contractor ditches binder for app and scannable labels (BitRip)](https://www.achrnews.com/articles/163522-hvac-contractor-ditches-paper-pen-and-binder-for-app-and-scannable-labels)
- [ACHR News: Duck Pro BR Code by Shurtape](https://www.achrnews.com/articles/162967-duck-pro-by-shurtape-br-code-scannable-solutions-shurtape-technologies-llc)
- [ACHR News: 2014 QR code tracking software for HVAC](https://www.achrnews.com/articles/127395-aug-18-2014-qr-code-tracking-software-introduced-for-hvac-other-service-companies)
- [Equip.ID on the App Store](https://apps.apple.com/kn/app/equip-id/id1471442175)
- [FlowPath: NFC tags for work orders](https://intercom.help/flowpath/en/articles/13928344-using-nfc-tags-to-trigger-work-orders-or-forms-in-flowpath)
- [Tapped Tags: equipment tagging](https://tappedtags-com.pages.dev/for/equipment-tagging)
- [Resideo: Pro-IQ helps contractors win](https://www.resideo.com/us/en/corporate/newsroom/featured-articles/pro-iq-services-helps-contractors-win/)
- [Resideo: Customer Alerts, per-household pricing](https://www.resideo.com/us/en/pro/products/air/services/customer-alerts-hh07/)
- [Resideo: ElitePRO wins ACHR 2026 Best Residential Product](https://www.resideo.com/us/en/corporate/newsroom/featured-articles/elitepro-wins-achr-residential-product-of-the-year-2026/)
- [Equiptic on the App Store](https://apps.apple.com/us/app/equiptic/id6775201514)
- [BiggerPockets on Centriq](https://www.biggerpockets.com/blog/?p=89369)
- [HomeBinder on SourceForge](https://sourceforge.net/software/product/HomeBinder/)
- [Hearth on the App Store](https://apps.apple.com/app/id6759873999)
- [Dallas Innovates: ZYYAH](https://dallasinnovates.com/?p=172177)
- [Built In: RezDox](https://builtin.com/articles/colorado-future-5-startup-rezdox-q4-2022)
- [TechCrunch: HouseFix closes](https://techcrunch.com/2012/10/08/housefix-the-carfax-for-homes-closes-up-shop)
- [TechCrunch: Porch home history reports](https://techcrunch.com/2014/03/25/porch-makes-detailed-reports-about-a-homes-past-improvement-projects-available-to-realtor-com-users)
- [Oxmaint: HVAC QR asset tagging](https://oxmaint.com/industries/hvac/hvac-qr-code-asset-tagging-service-history-cmms)
- [Housecall Pro: Property Profiles](https://www.housecallpro.com/features/property-profiles/)
- [Jobber: HVAC customer management](https://getjobber.com/industries/hvac-crm-software/)
- [Jobber Community: equipment/asset history log](https://community.getjobber.com/discussions/insights-reporting/equipmentasset-history-log/2494)
- [PricingSaaS: Housecall Pro pricing](https://pricingsaas.com/companies/housecallpro)
- [Lennox: why is my system denied coverage](https://www.lennox.com/buyers-guide/guide-to-hvac/faqs/why-is-my-system-denied-coverage)
- [Trane: warranty and registration](https://www.trane.com/residential/en/resources/warranty-and-registration/)
- [Goodman: how quickly does registration need to occur](https://www.goodmanmfg.com/resources/faq/how-quickly-does-registration-need-to-occur)
- [ACHR News: seven business trends reshaping home service contractors](https://www.achrnews.com/articles/166429-seven-business-trends-reshaping-home-service-contractors)
- [Enterprise DNA: automating service agreement renewals](https://enterprisedna.co/resources/blog/trades-automate-service-agreement-renewals)
- [Applause: CSR script for service agreements](https://www.applausehq.com/blog/how-to-structure-a-csr-script-that-actually-sells-hvac-service-agreements)
