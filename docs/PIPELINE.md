# Pipeline (plan section 7)

| Stage | What | Function | Owner |
|---|---|---|---|
| 0 | mask PII (browser), normalise, split with offsets | maskPII, segment | janardhan |
| 1 | vague terms, dates, numbers, counts, currencies | findVagueTerms, parseEntities | janardhan |
| 2 | project type, load schema | classifyProject, getSchema | janardhan |
| 3 | slot extraction `{slot,value,quote,start,end}` | extractClaims | sameer |
| 4 | Reader A strictest, Reader B broadest, neither contradicts text | runProbe, computeSpread | sameer |
| 5 | quote must be exact span | verifyQuote | janardhan |
| 6 | Confirmed / Unclear / Missing | labelSlots | janardhan |
| 7 | questions | compileQuestions | sameer |
| 8 | brief and checklist | composeBrief | janardhan |

## Labelling (Figure 5), per schema slot
    claim exists?
      yes -> quote verified?
               no  -> reject and log, then treat as "no claim"
               yes -> prefer clean grounded claim over vague/mismatched claims:
                      quote contains vague term?   yes -> UNCLEAR
                      A & B agree and match value? no  -> UNCLEAR
                      otherwise                          CONFIRMED
      no  -> either reader has a verified textual hint? yes -> UNCLEAR
                                                        no  -> MISSING
Missing probe data or `claim.value` mismatches against agreed Reader A/B normalized readings count as disagreement. Reader quotes go through the same verifier.

## Questions (Figure 6)
    candidates = Unclear + Missing
    score = criticality * spread * (1 + blocking)     blocking = number of slots in `blocks`
    priority = score / max score
    merge slots sharing mergeGroup -> keep top 5-7 -> tag Must-ask / Nice-to-ask
    plain language, A/B options. Unclear items use the two readings as options.
Criticality: scope 3, deadline 3, content 2, polish 1.

## Reference case: "Build a modern website quickly"
deliverable Confirmed; visual_style and deadline Unclear; pages, features, content_owner, purpose, budget, acceptance Missing.
The brief contains only "Deliverable: website".
