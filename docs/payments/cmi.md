# CMI card payments: research before implementation

Research date: 10 November 2026. Labels: **[O]** official source (CMI, Conseil de la concurrence, an acquirer's own
site, Moroccan law), **[T]** third-party (press, integrators, open-source code), **[!]** old, conflicting or
unconfirmed. Verify everything with the acquirer before signing.

## Status in this codebase

`src/features/payments/providers/cmi.ts` is a **planned** provider: its configuration is validated and it declares its
CSP needs, but it refuses to process anything, and the registry refuses to enable it. The generic pipeline it will
plug into is implemented and tested: raw-body verification hook, idempotency, order locking, amount and currency checks,
audit trail. Implementation starts once the merchant contract is signed and the official kit is received.

## Key findings

1. **CMI no longer signs merchants.** [O] The Conseil de la concurrence made CMI's commitments binding (31 Oct 2024;
   communiqué 4 Nov 2024). CMI must stop signing new merchant contracts, including for its e-commerce gateway, and
   transfer existing ones to payment institutions. CMI is now a neutral multi-acquirer technical platform. **A new
   merchant signs with an acquirer**, and CMI remains the processor.
   - CMI's partner acquirers [O]: Al Filahi Cash, Attijari Payment, CDM Pay, Damane Cash, Lana Cash, M2T
     (Chaabi Payment), Saham Paiements.
   - Independent acquirers also exist (Naps, VPS, Barid Cash) [T].
   - Ignore pages describing direct affiliation with CMI. Those include CMI's own legacy "Commerçants" pages and most
     integrator blogs [!].
2. **For IPTV, the deciding risk is legal, not technical.** Law 013.26, amending copyright law 2-00, was published
   in Bulletin officiel no. 7533 on 10 Aug 2026 [T: press reports; we could not find the official French text]. It
   targets the illegal pay-TV chain, including resellers, with blocking orders and penalties of up to 4 years' prison
   and 600,000 MAD for repeat offenders. Press accounts differ on details.
   - Pay-TV distribution is authorised by HACA under law 77-03 [O]. Whether a reseller of a licensed platform needs
     its own authorisation is undetermined.
   - Expect any acquirer to ask for proof of distribution rights before signing (see below).
   - **Get a legal opinion before going further.**
3. **There is no public official technical specification.** CMI's gateway is the Asseco NestPay platform ("3D Pay
   Hosting", "ver3" SHA-512 hash). The official kit and test environment are handed over at onboarding [O, from
   CMI's e-commerce booklet]. The public details below come from third-party code.

## Eligibility and documents

- **Legal form.** CMI's legacy merchant page accepts a « personne physique (professionnel au statut d'indépendant) »
  or an entity with its head office in Morocco [O]. SARL, SARL AU and an individual trader with RC and patente fit.
  Auto-entrepreneurs are **unclear**: they are not on the trade register, so ask the acquirer [!].
- **Prerequisites (legacy CMI forms)** [O]:
  - an existing website;
  - a Moroccan bank account;
  - a guarantee deposit, withheld from card transactions (amount not public);
  - an irrevocable standing debit order.
- **Documents** [O]:
  - Company: statuts and signatories' powers, RC, patente, cheque specimen, the manager's ID.
  - Individual: RC, patente, cheque specimen, ID.
  - Also expected [T]: ICE, IF, RIB.
- **Merchant questionnaire** [O]. It asks for:
  - legal and tax identifiers, headcount and turnover;
  - what you sell, with tick-boxes for intangible goods, subscriptions and micro-transactions, plus a description;
  - average basket and monthly volume;
  - customer origin;
  - the site URL, languages, displayed currencies and host;
  - and it includes a law 09-08 consent clause.

## Process, timeline, fees

- **Likely flow today:**
  1. Contact an acquirer.
  2. KYC (identity checks) and contract.
  3. Activity and website review.
  4. Test credentials (client id, store key).
  5. Integration and tests.
  6. Site and integration validation.
  7. Go-live.
- **Timeline.** Attijari Payment advertises acceptance « en moins de 48 heures après la validation de votre dossier »
  [O]. Integrators report 3–6 weeks in total for a complete file [T].
- **Fees.** No official public tariff.
  - Integrators [T, unverified]: ~1.2–2.5% for domestic cards, ~2.8–3.2% for international cards, 2,500–4,000 MAD
    setup, sometimes a 5–10% rolling reserve.
  - The domestic interchange fee is capped by Bank Al-Maghrib [O; amount per press].

## Website and compliance checklist

These feed Phases 3, 6 and 9.

**Law 31-08 (consumer protection), official text:**

- **Art. 29 — the offer must show:**
  - the main characteristics of the service;
  - the merchant's name, phone, email and address, RC number and capital, and tax ID if subject to VAT;
  - the licence number, its date and the issuing authority, if the activity requires a licence;
  - price, payment and execution terms;
  - the withdrawal right;
  - how long the offer is valid, and the minimum subscription duration;
  - an order summary the customer can confirm or modify.
- **Art. 30:** the terms of sale (CGV) must be reachable from the homepage and **expressly accepted** before the order
  is confirmed. The checkout needs a checkbox.
- **Art. 32:** confirmation on a durable medium, including the complaints address, withdrawal terms and termination
  terms.
- **Art. 36–38 — withdrawal right:**
  - 7 days (30 days if the confirmation is missing);
  - refunds within 15 days;
  - **no** withdrawal right for a service that started, with the consumer's agreement, before the 7 days ended. Capture
    explicit consent to immediate start at checkout.

**Data protection (law 09-08):**

- Declare customer-data processing to the **CNDP** and publish a privacy policy.
- Hosting abroad counts as a transfer abroad and needs prior CNDP authorisation.

**CMI / acquirers:**

- prices in MAD;
- card logos on the site;
- HTTPS everywhere;
- legal notices with RC, ICE, IF and patente;
- a live site with real product descriptions;
- orders validated on the signed server callback, never on the browser return [O/T].

## Restricted activities: what the acquirer will likely ask

No acquirer publishes a prohibited-activity list. Card networks require transactions to be legal in both the merchant's
and the cardholder's country, and run anti-piracy programmes (Mastercard BRAM) [T]. LegitScript lists red flags for
illicit IPTV [T]:

- "thousands of live channels";
- resold streams;
- no rights agreements;
- geo-block bypass;
- checkout via WhatsApp or Telegram.

**Likely requested** (our inference; not published by any acquirer):

- a signed distribution or reseller agreement with the rights holder or a licensed platform, covering Morocco and online
  sale;
- evidence of the upstream rights;
- a HACA authorisation if you distribute TV services yourself;
- permission for any brands or logos shown;
- the channel list;
- upstream invoices.

The platform already avoids the red flags it controls: checkout and payment run on the site, never over WhatsApp, and
product descriptions must be accurate.

## Technical flow (third-party sources; the official kit is the reference)

**Endpoints:**

- Test: `https://testpayment.cmi.co.ma/fim/est3Dgate`
- Production: `https://payment.cmi.co.ma/fim/est3Dgate`
- XML status API: `/fim/api`

**Flow:**

1. Our server builds a signed form.
2. The browser auto-submits it to `est3Dgate`.
3. The customer pays on CMI's hosted page with 3-D Secure.
4. **CMI POSTs the result server-to-server to `callbackUrl`.**
5. The browser is sent to `okUrl` or `failUrl`.

**Request fields:**

- `clientid`, `storetype=3D_PAY_HOSTING`, `TranType=PreAuth`
- `amount` (dot decimal), `currency=504` (MAD), `oid` (unique)
- `okUrl`, `failUrl`, `shopurl`, `callbackUrl`, `CallbackResponse=true`
- `lang` (fr / ar / en), `rnd`, `hashAlgorithm=ver3`, `encoding=UTF-8`, `HASH`
- Optional: billing fields. Custom fields are echoed back.

**Hash "ver3"** (identical in the CMI-authored plugin and copies of the kit):

1. Sort the posted field names case-insensitively, using natural order.
2. For each field except `hash` and `encoding`: trim the value, escape `\` as `\\` and `|` as `\|`, then append the
   value followed by `|`.
3. Append the escaped store key.
4. Compute SHA-512 and base64-encode the **raw** digest, not the hex string.

**Callback verification:**

1. Recompute the hash over every received field except `HASH` and `encoding`. The kit HTML-decodes values first.
2. Compare it to `HASH` in constant time.
3. Require `ProcReturnCode == "00"`, a known `oid`, and the stored amount and currency. That last part is our generic
   pipeline's job.

**Callback reply (plain text):**

- `ACTION=POSTAUTH`: accept and capture.
- `APPROVED`: acknowledge without capture.
- `FAILURE`: reject.

**Retries:** NestPay resends callbacks until it gets an answer, every 5 minutes in a 2014 vendor document. That is not
confirmed for CMI, so the handler is idempotent on `oid` and `TransId` anyway.

**Test cards [T]:**

- Visa `4000000000000010`
- Mastercard `5453010000066100`
- Both use CVC `000` and any future expiry.

**Refunds:** done in CMI's merchant back office (confirm, partial or full refund, cancel) [O]. API refunds are
unconfirmed.

## Questions for the acquirer

1. Do you accept streaming/IPTV resale? Under which merchant category code, and what proof of rights is needed? Is a
   HACA authorisation required? What are the deposit, reserve and commission?
2. Do we integrate CMI's hosted page with the same NestPay "ver3" kit, or your own gateway? Who issues the client id,
   store key, test access and go-live approval?
3. Are SARL AU and auto-entrepreneurs accepted? What is the full document list?
4. What exactly is on the website review checklist?
5. Callback details:
   - the exact `POSTAUTH`, `APPROVED` and `FAILURE` semantics;
   - retry interval and timeout;
   - source IPs and TLS requirements;
   - how to replay a callback;
   - what happens when we don't answer.
6. Pre-authorisation or immediate capture? Are refund, void and status APIs available? What are the refund limits,
   chargeback process and payout delay?
7. Recurring payments or stored cards for subscriptions? Foreign cards? 3DS2? Which PCI-DSS self-assessment (SAQ)?
8. Fees and a realistic timeline.

## Sources

Official:

- Conseil de la concurrence: [27 Sep 2024](https://conseil-concurrence.ma/wp-content/uploads/2024/09/Communique-CMI.pdf), [4 Nov 2024](https://conseil-concurrence.ma/communique-du-conseil-de-la-concurrence-13/)
- CMI news: [DG statement](https://www.cmi.co.ma/fr/nos-actualites/le-cmi-garantit-la-continuite-la-securite-et-la-fluidite-des-paiements-dg), [transition](https://www.cmi.co.ma/fr/nos-actualites/transition-monetique-le-centre-des-paiements-garantit-la-continuite-la-securite-et)
- CMI pages: [partner acquirers](https://cmi.co.ma/fr/acquereurs-partenaires-du-cmi), [e-commerce](https://www.cmi.co.ma/fr/solutions-paiement-ecommerce), [FAQ](https://www.cmi.co.ma/fr/foire-aux-questions)
- CMI documents: [e-commerce booklet](https://www.cmi.co.ma/sites/default/files/2024-09/cmi_solutions_livret_e-com.pdf), [merchant questionnaire](https://www.cmi.co.ma/sites/default/files/2024-07/questionnaire_marchand_cmi.pdf)
- [Attijari Payment](https://www.attijaripayment.com/fr/questions-frequentes), [Chaabi Payment](https://www.chaabipayment.ma)
- [Law 31-08 (Ministry of Justice)](https://adala.justice.gov.ma/api/uploads/2024/03/01/protection%20de%20consommateur-1709283839988.pdf), [HACA decision 32-19](https://www.haca.ma/fr/print/5529)

Third-party:

- [La Vie Éco](https://www.lavieeco.com/argent/paiements-electroniques-place-au-modele-multi-acquereur/), [FNH](https://fnh.ma/article/actualite-economique/paiements-electroniques-cmi-transformation)
- [Atlasinfo (law 013.26)](https://atlasinfo.fr/iptv-le-maroc-durcit-sa-loi-contre-le-piratage-jusqua-4-ans-de-prison-pour-les-recidivistes.html), [Le360](https://fr.le360.ma/politique/lutte-contre-le-streaming-illegal-le-maroc-sort-le-grand-jeu_Z7E5TRJVYJGDPO6Q3ISJ7EQNX4/)
- [LegitScript on illicit IPTV](https://www.legitscript.com/fraud-risk-and-prevention/illicit-iptv-what-every-payments-team-needs-to-know/)
- [Kolonell (integration timelines)](https://kolonell.com/fr/blog/homologation-cmi-boutique-b2b-maroc-delais-pieges-2026)
- [CMI-authored plugin (third-party repo)](https://github.com/deepcodesystem/WordPress-donation-CMI), [CmiPayBundle](https://github.com/CmiEcom/CmiPayBundle), [cmi-payment-php](https://github.com/mehdirochdi/cmi-payment-php)
