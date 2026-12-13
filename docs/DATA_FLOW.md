# Data flow

## Analyze
    raw text (browser)
     -> maskPII -> {masked, map}                 map never leaves the browser
     -> POST /api/analyze {text: masked}
     -> segment, vague hits, entities, project type, schema
     -> extractClaims + runProbe (parallel, Promise.allSettled, Groq)
     -> labelSlots (verifyQuote inside) -> items, rejected
     -> compileQuestions
     -> AnalyzeResponse
     -> unmaskResponse(response, map)            restores values, shifts offsets
     -> UI: highlights, ledger, composeBrief(items), questions

## Edit
    userEdit(item) -> user_set -> composeBrief again.  revert -> previous item. No server call.

## Reconcile (Phase 3)
    reply -> maskPII(reply, { prefix: "REPLY", existingMap }) -> /api/reconcile {reply, projectType, items(masked)}
     -> extractReplyClaims + runProbe (parallel, Promise.allSettled, Groq)
     -> reconcile (verify against reply, source="reply"; probe + ambiguity checks; settled conflicts)
     -> promoted items, conflicts, new questions -> unmaskReconcileResponse (replyMap before requestMap) -> UI
Evidence with source "reply" has offsets into the reply, not the request.
The browser masks items with the same map before sending them.

## Item states (Figure 7)
    missing -> unclear            partial hint in reply
    missing|unclear -> confirmed  reply quote (confirmedBy="reply")
    missing|unclear|confirmed -> user_set   user edit or override
    user_set -> previous          revert
