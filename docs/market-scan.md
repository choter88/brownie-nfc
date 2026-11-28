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

## Should the homeowner pay? (added 2026-11-26)

**Short answer:** history says homeowners pay reliably for outcomes (a repair covered, work done), and rarely for records or information. A record plus a service button is the second kind.

### Homeowners pay, always for an outcome

| Case | What they pay for | The catch |
|---|---|---|
| Frontdoor (American Home Shield) | Home warranty: repairs covered. About 2.09M contracts mid-2025, about 80% kept each year | Much of it is sold at the home sale. That real estate channel shrank for five years before recovering in late 2025 |
| HomeServe | Repair plans for pipes, wiring and heating | Sold through utility partnerships. Brookfield bought it for about £4.1bn (closed January 2023) |
| HVAC maintenance plans | Tune-ups, paid to the provider | Vendor figures put renewal at 70 to 85% a year. The money goes to whoever does the work |
| Honey Homes, Casa | Handyman or home manager on subscription (Casa about $200 a month) | Premium, concentrated in wealthy metros |

### Homeowners won't pay for a record

| Case | What happened |
|---|---|
| Angie's List | Charged consumers for 21 years, dropped the paywall in 2016 because it limited growth and free rivals like Yelp were winning. Money moved to providers |
| HomeZada | Free tier plus Premium at about $99 a year. Pros can gift a year, then the homeowner pays. No public conversion numbers |
| Carfax | Consumers pay per report, but only when buying a car. One case study says the dealer business has overtaken the consumer side |
| Graveyard | HouseFix (2012), Happy Home Company (2016), AAA Northern California House Manager (discontinued), Nationwide Anew (shut down) |

### A third option: someone with money at risk pays
State Farm gives policyholders a Ting fire-risk sensor free in 45 states, pays the service fee for three years, and gets summary hazard data back. Insurers pay because the device prevents claims. Water heater and HVAC failures matter to insurers the same way.

### Contrarian read
- **The real case for homeowner-pays is fairness, not revenue.** If the homeowner is the customer, "the button can never be bought" is guaranteed by the business model, not just promised. Providers could also place tags free, which removes most of their reason to say no.
- **The data says homeowners won't pay for what we sell.** Every homeowner-paid success delivers a repair or a visit. Selling one means becoming a home warranty (regulated in many states, full of claim disputes) or becoming the provider. Both break neutrality.
- **Even homeowner-paid products rely on a channel.** Home warranties come through agents, HomeServe through utilities, HomeZada through pros gifting a year. Our providers are that channel, so they still have to want to place tags.
- **The insurer model clashes with our fairness rules.** Sharing a home's maintenance history with an insurer could raise that homeowner's premium. Only workable with homeowner opt-in, full visibility of what is shared, and a clear benefit to them.
- **The brief promises the record is free forever.** Nothing has launched, so changing it breaks nothing yet. But any homeowner charge must be for something beyond the record, or it reverses a stated principle.

### Recommendation
Keep providers as the payer for launch. In the pilot, ask homeowners whether they would pay for one concrete outcome, such as "tune-up reminder plus a guaranteed visit within 48 hours." That tests demand without building anything.

## Visit sharing in FSM tools (added 2026-11-27)

**Question:** do existing field service platforms let providers share visit details with their customers?

**Short answer:** yes, all three can. But each provider shares only its own visits, mostly item by item, and the history stays in that provider's system.

| Platform | What the homeowner can get | How |
|---|---|---|
| ServiceTitan | The most. The customer portal can show job and work summaries, a work-performed log, work history, which techs came, and the invoice | The office turns on each item. Photos and forms reach the customer only when someone marks each file as customer-facing, and that is off by default |
| Housecall Pro | Branded photo reports with descriptions, sent by email or text and kept in the portal. The portal also shows service history | Built and sent per job. Job notes stay internal. No sign that homeowners see Property Profiles (equipment) |
| Jobber | The least. Photos as email attachments, plus two-way messaging | Notes are internal by default. Client Hub is for quotes and invoices, not a visit record. A community thread asks for per-visit before and after photos |
| Add-ons (CompanyCam, XOi, FieldPulse) | Photo and video reports with an AI-written summary, shared as a link or PDF | Extra subscriptions that link to the main platform |

### Contrarian read
- **A visit summary for the homeowner (idea 6 above) is table stakes.** ServiceTitan and Housecall Pro shops already have it. It only stands out for shops on paper and maybe Jobber shops.
- **"Off by default" is a warning sign.** ServiceTitan built photo sharing and left it off, and Housecall Pro keeps equipment records out of the portal. Either providers don't value showing customers detail, or they avoid it on purpose (liability, control over when to raise replacement). No usage data found.
- **What nobody offers:** history that outlasts the provider relationship. Three providers mean three portals and three logins. On a switch or a home sale, the history stays behind.

## Insurers and home warranty companies as the buyer (added 2026-11-27)

**Question:** the value proposition looks thin for both providers and homeowners. Should home insurers or home warranty companies pay instead, to cut claims or to deny claims for lack of maintenance?

**The founder's diagnosis:** a provider keeps good records only as the provider of record. Homeowners want each system's history but won't enter it themselves. The provider doing a visit has no reason to keep records on the homeowner's behalf.

**Refinement:** the provider of record does have a reason to log, since the service button brings repeat business. The weak link is the second provider, who would do unpaid work that helps a competitor. Changing who pays doesn't fix that by itself.

### Home insurers: the wrong buyer for HVAC
- **They don't cover the serviced systems.** Standard policies exclude HVAC and water heater failure from wear, age or neglect. They pay for sudden damage those failures cause, mostly water. Water damage and freezing are roughly 23 to 28% of claims by frequency (secondary sources citing the Insurance Information Institute disagree).
- **They already pay for prevention, with sensors.** USAA gives up to 8% off for two connected leak detectors. Chubb, Amica, Mercury and American Modern discount water shutoff devices, and State Farm gives away Ting fire sensors. A sensor stops the loss. A record only hints at risk.
- **They buy data for every home they insure at once.** Verisk's BuildFax already sells permit-based roof age and "major systems" data to insurers. A record on a few hundred homes is worth almost nothing to a carrier. That chicken-and-egg problem is worse than the provider one.
- **They already deny for neglect.** Policies exclude it today, so our data adds little to denials.
- **Long enterprise sales.** Insurers are regulated and have long sales cycles and security reviews. That doesn't fit self-funding.

### Home warranty companies: the right risk, the wrong use
- **They cover exactly the serviced systems,** and "lack of maintenance" is a common denial reason.
- **They already document the failure visit.** They send their own contractor networks, track each job by a dispatch ID, and Frontdoor uses video diagnosis. What they lack is maintenance history from before the claim, and the system's condition when the contract began.
- **Using the record to deny claims loses both people we need.** Homeowners won't keep a record that is used against them. Under the brief the homeowner controls sharing, so only well-maintained homes would share, and those claims get paid anyway. The provider loses too: in a warranty network, the contractor is paid when the claim is approved.
- **No record isn't proof of neglect.** Our coverage will never be complete. A law firm's reading is that in New York and Florida the warranty company must prove an exclusion applies. Treat that as a lead, not settled law.
- **It breaks "fairness first."** The homeowner-pays section above already flagged this for insurers.

### The flip: use the record as a shield
The same data works for the homeowner: "your record gets your claim approved." That also gives providers a reason to log: homeowners ask techs to tap the tag, like getting a stamp in a car's service book. A warranty company could pay for something fair, such as faster approval for documented homes or a tagged baseline at contract start. The numbers below weaken this.

### Carfax got its records from shop software
Carfax didn't ask mechanics to log separately. It pulled service records from shop and dealer software through data partnerships (Reynolds, ALLDATA's 35,000+ locations, Pep Boys), and gave shops something back: customer reminders and listings. The equivalent here: the tag identifies the unit, and the provider's existing software supplies what was done. This challenges the brief's "no integrations in v1," though it fits the rule that integrations "must only ever speed things up, never be required."

## FSM APIs (added 2026-11-27)

| | Jobber | Housecall Pro | ServiceTitan |
|---|---|---|---|
| Visit data | GraphQL API with Visit, Job and Property objects, plus webhooks | Jobs, job attachments (read and add), and a job completed webhook | Richest: installed equipment, job notes, job history, forms |
| Equipment records | None | No API endpoint found | Yes |
| Access | Each shop connects with one click (OAuth). An unreviewed app can connect up to 5 shops, and beyond that it needs Jobber's review. Marketplace apps must be free unless Jobber agrees otherwise case by case | Per-shop API key, only on MAX (about $299 to $329 a month) or XL. Otherwise a partner contract that Housecall Pro grants at its discretion | Shops building their own integration need the top two packages. Listed apps pay annual dues plus a per-shop fee or a revenue share |
| Pooling data across providers | No clause against it found | Unclear. Use is "solely" for "yourself or your customers, and not for the benefit of any other entities" | Forbidden under the standard terms: no storing over 24 hours, a shop's data shown only to that shop, no combining data from multiple shops, no using one shop's data to benefit another |

### What this means
- **The Carfax route works on Jobber, maybe on Housecall Pro with a contract, and not on ServiceTitan.** ServiceTitan is the biggest HVAC platform, and its terms read as if written to stop exactly this. Certified-partner terms might differ (not checked).
- **Jobber fits well.** It is already the pilot target, 5 free connections is pilot size, and its lack of equipment records is the gap Jobber users complain about. The tag says which unit, and Jobber says what was done.
- **The provider problem shrinks but doesn't go away.** The second provider still has to connect once. That's one click instead of logging every visit.

## Home warranty numbers (added 2026-11-27)

All of these figures are weak. There's no government source, and the surveys come from This Old House, which also reviews and ranks these companies.

- **Share of homes with a warranty:** probably 4 to 6%. Estimates cluster around 5% of US households (ConsumerAffairs; Colonnade Advisors via batchdata). One aggregator says 3.8% with no source. Frontdoor (American Home Shield) reported 2.11M members in Q2 2026, and Choice claims 2.4M homes. One secondary source says about 1.4M of 5.64M homes sold in 2020 came with a warranty, so many contracts start at a home sale.
- **Denial rate:** about 4% of claims. In a January 2026 survey of 2,000 plan holders (an online panel), about 90% were approved, nearly 4% denied and 6% pending. A February 2024 survey found 20 denials among 1,000 customers. Both surveyed people who still had a plan, so customers who left after a denial are missing and the real rate is likely higher.
- **Denials by system:** no published figure found. The closest is the claim mix: 49% systems, 40% appliances, 9% add-ons.
- **Denial reasons:** in the 2026 survey, pre-existing conditions about 29%, item not covered about 29%, cost over the coverage cap 20%, and lack of maintenance 13%. An undated This Old House survey gives pre-existing 31%, not covered 26% and maintenance 18%.
- **The math:** 4% denied × 13 to 18% for maintenance is about 0.5 to 0.7% of claims, roughly 1 in 150 to 200.

### What this changes
- **The "deny for lack of maintenance" idea fails on size, not just fairness.** It's a fraction of a percent of claims.
- **It also weakens the shield idea.** Only about 5% of homes have a warranty, and few of those claims get denied for maintenance. That's too thin to be the main reason a homeowner wants the record.
- **Pre-existing conditions are about twice as big a reason.** A dated record of each system's condition at the home sale would matter more than maintenance logs. Home inspectors already examine every system at that moment.
- **Overall:** the insurer and warranty direction looks weaker with numbers attached. The strongest finding is the Jobber integration: records come straight from the software the tech already uses, with no extra logging.

## Not checked
- Carrier, Lennox and Trane dealer programs.
- Actual user numbers for Equiptic, Centriq and ZYYAH.
- Whether Housecall Pro's customer portal shows Property Profiles, and which plan tiers include customer sharing on each platform.
- Visit sharing in FieldEdge, Workiz and ServiceM8.
- Whether Jobber's API exposes visit notes and photos. Needs a free Jobber developer account and a look in GraphiQL, Jobber's schema browser.
- ServiceTitan certified-partner terms, and Housecall Pro partner contract terms, on pooling data across shops.
- Home warranty denial rates by system. None published.
- Whether warranty companies would pay to reduce pre-existing condition disputes.
- Home inspectors as a channel for placing tags at the home sale.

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
- [Consumerist: Angie's List drops subscription requirement](https://consumerist.com/2016/07/13/angies-list-officially-drops-subscription-requirement-to-browse-write-reviews)
- [TechCrunch: Angie's List to drop paywall for freemium](https://techcrunch.com/2016/03/03/home-services-marketplace-angies-list-to-drop-paywall-for-a-freemium-model/)
- [Fox Business: Angie's List drops membership fee](https://www.foxbusiness.com/markets/angies-list-will-drop-membership-fee-as-part-of-new-profitable-growth-plan)
- [Motley Fool: Frontdoor Q3 2025 earnings call](https://www.fool.com/earnings/call-transcripts/2025/11/05/frontdoor-ftdr-q3-2025-earnings-call-transcript)
- [Motley Fool: Frontdoor Q2 2025 results](https://www.fool.com/data-news/2025/08/06/frontdoor-ftdr-q2-revenue-up-14)
- [Business Wire: Frontdoor Q3 2025 results](https://www.businesswire.com/news/home/20251105000942/en/Frontdoor-Delivers-Exceptional-Third-Quarter-2025-Financial-Results/)
- [Wikipedia: HomeServe](https://en.wikipedia.org/wiki/HomeServe)
- [Bloomberg: Brookfield to buy HomeServe for £4.1bn](https://www.bloomberg.com/news/articles/2022-05-19/brookfield-to-buy-uk-repair-site-homeserve-for-4-1-billion)
- [Morningstar: HomeServe confirms Brookfield takeover](https://morningstar.co.uk/uk/news/AN_1672829285793850900/in-brief-homeserve-confirms-completion-of-brookfield-takeover.aspx)
- [SF Standard: Handyman as a service](https://sfstandard.com/2026/06/28/handyman-as-a-service/)
- [Yahoo Finance: $200 a month home maintenance startup](https://finance.yahoo.com/markets/stocks/articles/200-month-startup-says-youll-140500756.html)
- [TechCrunch: Happy Home Company shuts down](https://techcrunch.com/2016/11/04/the-happy-home-company-shuts-down-team-members-move-to-google/)
- [Coverager: AAA Northern California discontinues House Manager](https://coverager.com/?p=163748)
- [Coverager: Nationwide shuts down Anew](https://coverager.com/?p=159688)
- [HomeZada FAQ](https://homezada.com/faq)
- [HomeZada: professionals pricing](https://homezada.com/professionals/pricing)
- [3Pillar: Carfax case study](https://www.3pillarglobal.com/?p=30040)
- [State Farm: Ting fire safety](https://statefarm.com/insurance/home-and-property/ting-fire-safety)
- [State Farm newsroom: more than one million free Ting sensors](https://newsroom.statefarm.com/state-farm-offers-customers-more-than-one-million-free-ting-sensors/)
- [ServiceTitan: Share job photos, forms, and documents in the customer portal](https://help.servicetitan.com/release-hub/docs/share-job-photos-forms-and-documents-in-the-customer-portal)
- [ServiceTitan: New Customer Portal end user experience](https://help.servicetitan.com/how-to/the-new-customer-portal-experience)
- [ServiceTitan: New Customer Portal webinar recap](https://www.servicetitan.com/blog/webinar-recap-unlock-a-better-customer-experience)
- [Housecall Pro: Photo report on jobs](https://help.housecallpro.com/en/articles/14299953-photo-report-on-jobs)
- [Housecall Pro: Using notes](https://help.housecallpro.com/en/articles/1083638-using-notes-customers-jobs-and-addresses)
- [Housecall Pro: Customer attachments section](https://help.housecallpro.com/en/articles/10371113-customer-attachments-section)
- [Housecall Pro: Property profile](https://help.housecallpro.com/en/articles/3703307-property-profile)
- [Housecall Pro: What is a customer portal](https://www.housecallpro.com/resources/what-is-customer-portal/)
- [Jobber: Client Hub](https://getjobber.com/features/client-hub/)
- [Jobber Community: before and after photos for individual visits](https://community.getjobber.com/discussions/customer-management-and-self-serve/needed-feature-add-before--after-photos-for-individual-visits/7153)
- [Jobber with CompanyCam](https://getjobber.com/integrations/jobber-with-companycam)
- [XOi: Customers buy what they can see](https://xoi.io/blog/customers-buy-what-they-can-see)
- [CompanyCam: AI notes turn inspections into reports](https://companycam.com/resources/blog/companycam-ai-notes-turn-job-inspections-into-instant-reports)
- [FieldPulse: Dynamic job reports](https://help.fieldpulse.com/using-fieldpulse/work/dynamic-job-reports.md)
- [Insurify: does homeowners insurance cover HVAC](https://insurify.com/homeowners-insurance/knowledge/hvac-systems)
- [Policygenius: water damage statistics](https://www.policygenius.com/homeowners-insurance/water-damage-statistics)
- [ConsumerAffairs: water damage claims statistics](https://consumeraffairs.com/homeowners/water-damage-insurance-claims-statistics.html)
- [USAA: Connected Home program](https://www.usaa.com/support/insurance/homeowners/connected-home/?akredirect=true)
- [Chubb: water defense](https://www.chubb.com/waterdefense)
- [Amica: leak detection discounts](https://www.amica.com:443/en/products/home-insurance/discounts/water-damage-mitigation-devices.html)
- [NerdWallet: smart home insurance discounts](https://www.nerdwallet.com/insurance/homeowners/learn/smart-home-insurance-discount)
- [Verisk: property history solutions](https://www.verisk.com/products/property-history-solutions/)
- [Verisk: BuildFax solutions on Duck Creek](https://www.verisk.com/company/newsroom/verisk-and-duck-creek-announce-the-addition-of-verisks-buildfax-solutions-to-the-duck-creek-platform/)
- [Frontdoor contractor Policies and Procedures Guide](https://contractor.frontdoorhome.com/resources/policies-and-procedures-guide/)
- [Frontdoor: keys to success with video diagnosis](https://contractor.frontdoorhome.com/resources/keys-to-success-with-video-diagnosis/)
- [Louis Law Group: American Home Shield denial guide (law firm marketing)](https://www.louislawgroup.com/american-home-shield-denial-guide-maitland-florida)
- [Brake & Front End: Carfax partners with Pep Boys](https://www.brakeandfrontend.com/carfax-partners-with-pep-boys-to-expand-service-history-database/)
- [Auto Remarketing: Reynolds and Carfax add service records](https://www.autoremarketing.com/ar/reynolds-and-carfax-team-up-to-add-service-records-to-vehicle-history-reports)
- [Vehicle Service Pros: ALLDATA partners with Carfax](https://www.vehicleservicepros.com/collision-repair/article/21189329/alldata-partners-with-carfax-to-boost-shop-revenues)
- [Jobber Developer Center](https://developer.getjobber.com/docs/)
- [Jobber App Review process](https://developer.getjobber.com/docs/publishing_your_app/app_review_process/)
- [Jobber developer terms](https://developer.getjobber.com/docs/legal/terms)
- [Housecall Pro API docs](https://docs.housecallpro.com/)
- [Housecall Pro API terms](https://docs.housecallpro.com/docs/terms/api-terms)
- [Housecall Pro API overview](https://help.housecallpro.com/en/articles/8505035-api-overview)
- [Housecall Pro webhooks](https://help.housecallpro.com/en/articles/5683520-how-to-enable-webhooks)
- [Housecall Pro pricing](https://www.housecallpro.com/pricing/)
- [ServiceTitan API reference](https://developer.servicetitan.io/docs/apis)
- [ServiceTitan API terms](https://www.servicetitan.com/legal/api-terms)
- [ServiceTitan approved integration paths](https://help.servicetitan.com/docs/understand-approved-integration-paths-in-servicetitan)
- [ServiceTitan App Marketplace program guide](https://www.servicetitan.com/legal/app-marketplace-program-guide)
- [This Old House: home warranty survey](https://thisoldhouse.com/home-finances/reviews/home-warranty-survey)
- [This Old House: why claims get denied](https://www.thisoldhouse.com/home-finances/reviews/warranty-claim-denied)
- [ConsumerAffairs: home warranty statistics](https://consumeraffairs.com/homeowners/home-warranty-statistics.html)
- [batchdata.io (citing Colonnade Advisors)](https://batchdata.io/?p=25171)
- [Gitnux: home warranty statistics](https://gitnux.org/home-warranty-industry-statistics/)
- [Frontdoor Q2 2026 results](https://markets.financialcontent.com/postgazette/article/bizwire-2026-8-6-frontdoor-reports-second-quarter-2026-results)
- [Signal SCV: Choice Home Warranty](https://signalscv.com/2026/04/choice-home-warranty-and-the-quiet-crisis-reshaping-american-homeownership/)
