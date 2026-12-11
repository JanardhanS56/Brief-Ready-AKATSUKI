# P3.1 Reply Test Case Leads (Collected Real Pairs)

Seven unique, PII-scrubbed real public request + follow-up reply pairs collected so far for Phase 3 (`P3.1`).  
Source URLs are omitted to obey the repo rule (`Never commit names, emails, phone numbers or URLs`).

## Coverage so far
- `full`: 1 (`003`)
- `partial`: 3 (`001`, `002`, `004`)
- `conflicting`: 2 (`005`, `007`)
- `off_topic`: 1 (`006`)

To finish `P3.1`, collect ~5–9 more real reply pairs prioritizing `full`, `conflicting`, and `off_topic` across `landing_page`, `ecommerce`, `content`, and `branding`, then format them as Phase 3 reconciliation test fixtures/cases in `data/eval/`.

---

## Collected Pairs

### 001 — `pph-logo-color` (`branding`, `partial`)
- **Initial request:** `Experience Level: Entry I'm looking to get a logo design for my freelance business. I'd like to keep it to graphic forms and minimal but it should reflect the nature of the work in some way, ie, photo retouching being about defining and focussing the narrative of images, through mood enhancement, cleaning, compositing etc. I guess I'd like to just use my initials [NAME], and i'll send some references of design i like before we start.`
- **Question asked:** `Do you have color preferences?`
- **Client reply:** `I think just greyscale, for clarity.`

### 002 — `pph-logo-budget` (`branding`, `partial`)
- **Initial request:** Same as `001`.
- **Question asked:** `Thanks for the clarification.Can you tell me about the budget and deadline?`
- **Client reply:** `No budget in mind. Thanks`

### 003 — `gh-rchain-multilanguage` (`website`, `full`)
- **Initial request:** `Specific: we have a Wordpress instance running for content input. Measurable: the goal is to have the MVP site structure realized as defined in: [URL] Achievable: a few activists are working on it, but design and content input are needed. Realistic: end of the month is an appropriate deadline, but the KYC app is an unknown. Timely: improving onboarding is a top priority. Measure of Completion: MVP site is live Suggested Budget: $5000 (125 collective hours)`
- **Question asked:** `What multilanguage support do you plan to have? What do you think of Polylang plugin?`
- **Client reply:** `Hi [NAME], at this point we're working on a Minimal Viable Product of the member.site which doesn't include multi-language support. Personally I don't know anything about the Polylang plugin. Their issue tracker does not inspire confidence: [URL]`

### 004 — `gh-rchain-calendar` (`website`, `partial`)
- **Initial request:** Same as `003`.
- **Question asked:** `Somebody tell me a story about the calendar? What does the world look like when it's working? Bonus points for telling the side of the story where material gets added to the calendar as well as when the calendar is read.`
- **Client reply:** `In the RAM meeting I got access to a 'main' (for lack of a better word) calendar, so I'll integrate it into the Calendar page. We also discussed getting the About section fleshed out. For nav purposes we may not want it go too deep, so we might make each sub-page a sort of SPA that contains all the content in sections.`

### 005 — `gh-rchain-mobile` (`mobile_app`, `conflicting`)
- **Initial request:** `### Benefit to RChain Exploring bounties and staying up to date with them becomes way easier and accessible. ### Budget and Objective _Estimated Budget of Task:_ **$[1400]** _Estimated Timeline Required to Complete the Task:_ **[10th of October 2018]** _How will we measure completion?_ **[App available for download in the Apple App store and Google Play store]** The Github repository: [URL]`
- **Question asked:** `Can this be done as a mobile-happy web site, please?`
- **Client reply:** `[NAME] Yep, sure can! I think the first step would be to build a general API for interacting with the bounties database as mentioned in #789.`

### 006 — `gh-rchain-invoice` (`other`, `off_topic`)
- **Initial request:** `### Description Contributor Goal: RAM can create an invoice by changing the month of payment Action: get invoice data from [Bounty App]([URL]) to Personal Gsheet. Budget: $1000 Deadline: 4/1/2018 Restriction: trustable person because of access to private data Repeated action for 75 collaborators with [RAMmain registration]([URL]) - duplicate TAB "Temp", rename "Copy of Temp" to "T" TAB "Copy to" and paste it in "Or paste a web address here" Press OK and go to next email address Can this be programmed in a Macro, Script ??`
- **Question asked:** `Is there any reason for Operations to do all this make-work for the RAMs at all? Why not just say to RAMs: "grab the [InvoiceTemplate][1] and make a copy; fill in the green parts: name, ETH and postal address; when you fill in your github name, watch your rewards flow in from [URL] automatically; save as PDF and submit it."`
- **Client reply:** `Because these fields have also to be on the invoice: Pers Folder TempInvoice Tax form SoW And an already filled out form with name, postal address, ETH-address gives less errors. Probably you don't know how **bad** people are by filling out forms on their own. Wrong cells, Forgotten cells, Wrong input, etc. That gives me much more work. So I've chosen to do it like this. _p.s. I didn't mean to close this issue at all. Who is the genius who put the "close and comment" button right next to "comment" with no way to undo?_`

### 007 — `reddit-freelancewriters-copy-2024` (`content`, `conflicting`)
- **Initial request:** `They need copy for 20 pages. They're aiming for the end of September which is doable. I'll fix the project at $16,500 or you can pay me on a day rate basis.`
- **Question asked:** `Confirming project budget ($16,500) and timeline (end of September) for 20 pages of copy.`
- **Client reply:** `We're happy to proceed in one way or another and just need to discuss the budgets with you before proceeding. Oh, and we've got deadlines we agreed with our client. They're next Monday. We need at least 10 pages of copy by then. Our total budget for the project is $1,500 but this could be increased to $2,000.`
