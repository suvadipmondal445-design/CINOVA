> From: https://chatgpt.com/c/6b300557-b4a8-83ee-b559-073e6935230b

# you asked

message time: 2026-12-26 23:50:15

**[1The project](https://careers.filesure.in/project)[2Send your work](https://careers.filesure.in/project/send)**

# CIN checker

Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

**Use AI. We expect it.** Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.

There is one task. It takes about 3 hours. Send everything from the [Send your work](https://careers.filesure.in/project/send) tab by **Tuesday, 29 December at 11:59 pm India time**.

## The task: build a CIN checker

Every Indian company has a 21-character Corporate Identity Number (CIN), for example L17110MH1973PLC019786. Every LLP has an LLPIN, for example AAA-1234. Build a web page where someone pastes a list of CINs and LLPINs, one per line, and gets back what each one means:

- Valid or not (and if not, exactly what is wrong)
- Company or LLP
- Listed or unlisted
- State
- Year of incorporation
- Company type (public, private, one-person company, government company, …)

Research the CIN format yourself. Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).



**Design counts as much as the code.** Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

- How clear and pleasant it is to use, the first time, with no instructions
- Layout, typography, spacing and colour
- How it looks and works on a phone as well as on a laptop
- What it shows when the input is empty, wrong, or very long

## What to send

1. **Live link to the page.** It must open for anyone, without signing in.
2. **Code repository.** A public GitHub link, with all your code pushed.
3. **Your full AI chats.** Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, **and also save each chat as a Markdown file (.md)** in a folder named **ai-chats** in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
4. **A video where you show us your project,** as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.

**Without the AI chats and the video, the project is not reviewed.**

## The video: show us your project, as you would in a live interview

Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.



We’d like to hear the story of your project:

- **What you built.** Open the page and use it, the way a customer would.
- **The decisions you made.** What did you choose, and why? What did you decide against?
- **How you steered the AI.** What did you ask for, and where did you have to change its direction?
- **What the AI got wrong.** Show us a real example.
- **How you fixed it.** How did you notice, and what did you do?

**Talk to us, don’t read to us.** In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.

**If you read from a script, we can’t take your project forward, because we can’t tell what you understand.**

## The next round: live, with your AI tools

If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.

## What we look at

- **Does it work?** We’ll paste in tricky numbers.
- **Is it well designed?** Would a first-time visitor understand it and enjoy it?
- **How do you prompt?** Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
- **Do you understand what you built?** Can you explain it simply? What I am supposed to do? What I am supposed to do, man?

---

# chatgpt response

Bro, first of all, **don't panic. This is actually a pretty good opportunity for you.** They aren't asking you to build a massive company-information platform. They're asking you to build one polished, useful tool in approximately 3 hours.

And yes, you can absolutely build this using ChatGPT, Cursor, or another AI coding tool.

Let me explain exactly what you're supposed to do.

# 1. What are you building?

You're building a website called **CIN Checker**\.

Imagine a CA (Chartered Accountant) has 50 company identification numbers and wants to understand what each number represents.

Instead of manually checking each one, they paste all 50 into your website.

Your website automatically analyses each number and displays its details.

For example, someone enters\:

```text
L17110MH1973PLC019786
U72900WB2020PTC123456
AAA-1234
INVALID123
```

Your website should produce something like\:

| Input | Result |
|--------|--------|
| L17110MH1973PLC019786 | Valid CIN |
| U72900WB2020PTC123456 | Valid CIN, if checksum and format pass |
| AAA-1234 | Invalid LLPIN format |
| INVALID123 | Invalid length and format |

The important thing is that it must explain *why* something is valid or invalid.

# 2. What information must your website extract?

For a company CIN, you need to extract\:

| Information | Meaning |
|--------|--------|
| Listing status | Listed or unlisted |
| Industry code | Economic activity classification |
| State | State of registration |
| Incorporation year | Year the company was incorporated |
| Ownership type | Public or private |
| Registration number | Last six digits |

For an LLP, you need to identify it separately and validate its LLPIN format.

You aren't building a database of every Indian company. You're building a **smart format decoder and validator**\.

That distinction is important.

# 3. Understand the CIN format

This is the most important technical part of your assignment.

A CIN always has 21 characters\:

# L17110MH1973PLC019786

**L**

Listing status

**17110**

Industry code

**MH**

State

**1973**

Year

**PLC**

Company type

**019786**

Registration no.

Illustration of the six CIN segments.

The meanings\:

- L = Listed, U = Unlisted.
- MH = Maharashtra, WB = West Bengal, DL = Delhi, KA = Karnataka.
- PLC = Public Limited Company.
- PTC = Private Limited Company.
- OPC = One Person Company.
- GOI = Union Government company.
- SGC = State Government company.
- NPL = Section 25 company (legacy classification).

Sources worth studying\:

- [Government CIN structure documentation](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf?utm_source=chatgpt.com#page=24)
- [Government of India CIN instructions](https://mospi.gov.in/sites/default/files/publication_reports/Instruction.pdf?utm_source=chatgpt.com#page=3)
- [Official MCA LLPIN search](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html?utm_source=chatgpt.com)

For LLPINs, use the format `AAA-1234`\. An LLPIN doesn't encode the state, incorporation year or company type. Your website must explain that instead of inventing those details.  [Data Galactica](https://datagalactica.com/blog/llpin-number-format-check-india?utm_source=chatgpt.com) [ujjivansfb.bank.in](https://www.ujjivansfb.bank.in/banking-blogs/personal-finance/llpin-meaning-how-to-find?utm_source=chatgpt.com) [Ministry of Corporate Affairs](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html?utm_source=chatgpt.com)

**Important technical distinction\:** Your tool can verify whether a number follows the expected format. It cannot prove that a company actually exists, is active, or is officially registered without checking MCA records. Label this honestly as format validation.

# 4. What I recommend you actually build

Don't make a boring HTML form. Make it look like a professional FileSure product.

**FileSure**

(Free tool)

---

# Decode company identities.

Validate Indian CINs and LLPINs in seconds. Understand every segment, line by line.

**Enter CINs or LLPINs**

L17110MH1973PLC019786
U72900WB2020PTC123456
AAA-1234

One identifier per line 3 entries

**Decode identifiers**

# 2

Valid formats

# 1

Invalid formats

# 3

Total checked

Conceptual design mockup, not a working checker.

Your finished website should have\:

1. A clean header with FileSure branding.
2. A large textarea for pasting multiple identifiers.
3. A Decode button.
4. Results in attractive cards or a table.
5. Green valid and red invalid indicators.
6. Detailed explanations of errors.
7. Copy results and download CSV buttons.
8. Clear all button.
9. Example input button.
10. Mobile-responsive layout.

Make empty input, malformed input, duplicate entries, and hundreds of entries work properly.

# 5. How to build it

I recommend\:

| Technology | Purpose |
|--------|--------|
| React | Frontend |
| TypeScript | Reliable parsing |
| Vite | Project setup |
| Tailwind CSS | Styling |
| Lucide | Icons |
| Vercel | Free hosting |
| GitHub | Public repository |

You don't need a backend or database for this assignment.

The core logic is a parser\:

```javascript
function decodeIdentifier(input) {
  const value = input.trim().toUpperCase();

  // Check whether it's an LLPIN
  // Check whether it's a CIN
  // Validate each individual segment
  // Return decoded information or exact errors
}
```

Don't stop at checking the length. Validate each segment separately.

For example\:

- Wrong first character → Invalid listing status.
- Wrong industry segment → Industry code must contain five digits.
- Unknown state → Unrecognised state code.
- Invalid year → Invalid incorporation year.
- Unknown ownership code → Unrecognised company type.
- Incorrect total length → CIN must contain exactly 21 characters.

For LLPINs, explain that the number's format is valid but its internal characters don't encode company information.

# 6. Your actual work plan

Here's how I'd divide the work.

1. **Research — 20 minutes**
   
   Understand CIN segments, state codes, ownership codes and LLPIN structure. Write down your validation rules.
2. **Build the parser — 40 minutes**
   
   Implement CIN and LLPIN detection, validation, decoding and error messages. Test edge cases.
3. **Build the interface — 60 minutes**
   
   Create the FileSure-inspired interface, responsive results, statistics and CSV export.
4. **Testing and polishing — 30 minutes**
   
   Test empty input, invalid identifiers, duplicates, large lists and mobile layouts.
5. **Deploy — 20 minutes**
   
   Push everything to GitHub and deploy through Vercel.
6. **Video and submission — 30 minutes**
   
   Record your demonstration, export AI chats and submit all deliverables.

# 7. The part people might forget

FileSure explicitly requires FOUR deliverables.

## Final submission checklist

**Your progress** /4 completed

**AI chat requirement is especially important.**

They want to see how you actually work with AI.

- Save your real ChatGPT conversations using a chat-export browser extension.
- Save them as `.md` files.
- Put them inside `ai-chats` in your GitHub repository.
- Open the Markdown files and verify that your prompts and AI responses are present in full.
- Don't ask ChatGPT to recreate your conversation.

**Video requirement\:**

You must show your face and screen. Demonstrate the website, explain your technical decisions, show a genuine AI mistake and how you corrected it. Speak naturally; don't read an AI-generated script.

# 8. What are they really testing?

This is not just a coding test.

| What they evaluate | What you should demonstrate |
|--------|--------|
| Engineering | Your checker handles difficult inputs |
| Design | It looks like a real professional product |
| AI skills | You can give precise instructions and correct AI |
| Understanding | You know how your code works |
| Ownership | You can modify your project live in an interview |

One thing I'd particularly recommend: implement separate labels for **Format valid** and **MCA registration unverified**\. That's a small decision that demonstrates professional judgement.

---

# My recommendation

Treat this as a mini product launch, not a college assignment.

Your goal is to make the reviewer think\:

*"This person understands the problem, knows how to use AI, and can turn an idea into a polished working product."*

You have until **Tuesday, 29 December 2026, 11:59 PM IST**\.

**I can work alongside you through the entire build, starting with the actual CIN/LLPIN validation logic, then the interface, testing, and deployment.**

---

# you asked

message time: 2026-12-26 23:53:31

Tell me a free AI API I can use. And basically make the prompt for what I'm supposed to create, a website or a EXE file, what? And please make the prompt. Make the UI of the website like a human-made. Give it a good finish. And give it a good finish like make it very minimalistic website with, hey, I want you to use the Comic UI in the website. I want to use the Comic UI. Before making the prompt, explain how it will going to be, how it is identifying what the company is all about. And also the AI should research about the company at first and also give it an overview of how the company is working in some past few years and something like that. It should be good. Do what you please and make the prompt great with the Comic UI

---

# chatgpt response

Bro, I have a better idea. Let's not build just another CIN validator. Let's build a **professional Indian Company Intelligence &amp; CIN Decoder** that looks like a real FileSure product.

But there's one important distinction: your assignment is primarily a CIN/LLPIN checker. The company research feature should be an additional layer, not something that compromises the accuracy of the required checker.

## 1. Website or EXE file?

(My recommendation: Website)

Build a responsive web application, not an EXE.

Why?

- FileSure explicitly asks for a live website that anyone can open.
- You can deploy it free using Vercel.
- It works on mobile, laptop and desktop.
- You can share one link with the reviewers.
- You don't need users to install anything.

Recommended stack\:

| Technology | Purpose |
|--------|--------|
| React + TypeScript | Application |
| Vite | Development |
| Tailwind CSS | Styling |
| Lucide | Icons |
| Gemini API | Optional AI-powered company summaries |
| Vercel | Hosting |
| GitHub | Source code |

## 2. What free AI API should you use?

**Google Gemini API**

(My first choice)

Google's Gemini API has offered a free usage tier for selected models, subject to model-specific limits and availability. It's a good starting point for generating company summaries from verified source material.

Official documentation: [Gemini API docs](https://ai.google.dev/gemini-api/docs) · [Pricing and free-tier details](https://ai.google.dev/gemini-api/docs/pricing)

---

**Groq API**

Alternative for fast inference

Groq offers developer access with free limits on supported models. It's another option for summaries and structured analysis.

[Groq documentation](https://console.groq.com/docs/overview) · [Pricing](https://groq.com/pricing/)

**My choice: Gemini API.**

However, don't make AI responsible for deciding whether a CIN is valid.

Use deterministic TypeScript code for\:

- CIN structure validation.
- LLPIN structure validation.
- State identification.
- Incorporation year extraction.
- Listing status.
- Company type decoding.

Use AI for\:

- Explaining company information.
- Summarising business activities.
- Analysing verified financial and filing information.
- Producing understandable company overviews.

That separation makes your project much more credible.

## 3. How the finished product should work

I want to give the website two distinct capabilities.

(Core feature)

# 1. CIN &amp; LLPIN Decoder

Paste one identifier or hundreds. The system analyses every character and returns a structured result.

**Example output\:**

- CIN format: Valid
- Entity: Company
- Listing status: Unlisted
- State: West Bengal
- Incorporation year: 2020
- Company category: Private Limited

---

(AI feature)

# 2. Company Intelligence

After obtaining a company's verified identity and source information, the AI generates a research report.

**Example research report\:**

- Company overview and business activities.
- What products or services it offers.
- Its industry and market position.
- Recent developments over the past 3–5 years.
- Available revenue and financial trends.
- Director and management information, when verified.
- Important filings and corporate changes.
- Sources and links supporting the findings.

### How does the AI know what a company does?

This is important: a CIN does not contain the company's name, products, revenue or business history.

The process should work like this\:

**Step 1 — User enters CIN**

Example: L17110MH1973PLC019786

**Step 2 — Deterministic decoder**

Extracts the encoded information and validates its structure.

**Step 3 — Company identification**

Finds the matching company name and official master data using MCA records or a reliable data provider.

**Step 4 — Research**

Collects company website information, annual reports, financial statements and news.

**Step 5 — Gemini AI**

Summarises the collected evidence and produces a company intelligence report with citations.

One important limitation: MCA has official company/LLP master-data services, but you should not assume there is a freely available public API for every record. The MCA documentation describes its master-data lookup service.  [Online Help](https://www.mca.gov.in/MCA21/dca/WebHelp/Help_MCA21_English.pdf?utm_source=chatgpt.com#page=24) [nsws.gov.in](https://www.nsws.gov.in/s3fs/2022-05/Fill%20Common%20Registration%20Form.pdf?utm_source=chatgpt.com#page=8)

For your three-hour assignment, make the decoder fully functional first. Make company intelligence an optional feature that works with available verified source data. Don't fabricate historical financials or company developments.

Also, never expose your Gemini API key in frontend JavaScript. Put it in a Vercel server-side API route and use an environment variable.

---

## 4. The visual direction: Comic UI

(Chosen design direction)

I would call this design **Editorial Comic Minimalism**\.

Not a childish cartoon website. Think of a premium SaaS dashboard mixed with a beautifully designed comic book.

**Subtle halftone textures**

**Hand-drawn accents**

**Clean typography**

**Bold accent colours**

My proposed design system\:

| Element | Direction |
|--------|--------|
| Background | Warm ivory / paper |
| Primary | Deep forest green |
| Accent | Comic orange |
| Text | Almost-black |
| Typography | Manrope + Space Grotesk |
| Cards | Rounded corners, thin ink borders |
| Shadows | Slight offset comic-style shadows |
| Illustrations | Small hand-drawn details |
| Motion | Subtle hover and loading animations |

The comic elements should be used sparingly: tiny speech bubbles, little starbursts, numbered section markers and subtle halftone backgrounds.

The overall website should still feel trustworthy to accountants, lawyers and business owners.

# 5. Your master prompt — give this to Cursor / Claude Code

This is the prompt I'd use. It tells the coding agent to act as a senior frontend engineer, product designer and validation engineer.

Copy everything below into Cursor or your preferred AI coding environment.

> **Document**
> 
> # PROJECT: FILESURE — CIN & COMPANY INTELLIGENCE
> 
> Act as a senior full-stack engineer, product designer, UX researcher and software architect.
> 
> Build a production-quality, responsive web application called **FileSure CIN Checker & Company Intelligence**.
> 
> This is a take-home hiring assignment. The application must be polished enough to look like an actual product launching on FileSure.in tomorrow.
> 
> Do not build a generic AI-generated dashboard. Every component, interaction, visual decision and feature must feel deliberately designed by a professional human product team.
> 
> ## 1. TECHNOLOGY STACK
> 
> Use:
> - React
> - TypeScript
> - Vite
> - Tailwind CSS
> - Lucide React icons
> - Recharts for financial visualisations, where appropriate
> - Google Gemini API for optional AI research and explanations
> - Vercel for deployment
> 
> Keep the architecture modular, maintainable and easy to understand.
> 
> Do not introduce unnecessary dependencies.
> 
> ## 2. DESIGN SYSTEM — EDITORIAL COMIC MINIMALISM
> 
> The design must combine professional SaaS design with a sophisticated Comic UI.
> 
> Visual direction:
> - Warm ivory or off-white background.
> - Deep forest green as the primary colour.
> - Comic orange as the accent colour.
> - Near-black typography.
> - Subtle halftone dot patterns.
> - Small hand-drawn illustrations and speech bubbles.
> - Thin black borders on selected cards.
> - Slight offset shadows on interactive elements.
> - Beautiful rounded cards.
> - Spacious layouts.
> - Smooth micro-interactions.
> 
> Typography:
> - Manrope for body text.
> - Space Grotesk for headings and important numbers.
> 
> Important:
> The Comic UI must be sophisticated, not childish.
> Do not use excessive cartoons, emojis, gradients or random decorative elements.
> Maintain a clean professional appearance suitable for CAs, lawyers, founders and business owners.
> 
> Create a consistent design system with reusable components.
> 
> ## 3. APPLICATION LAYOUT
> 
> Build the following sections:
> 
> A. NAVIGATION
> - FileSure logo and wordmark.
> - CIN Checker.
> - Company Intelligence.
> - About.
> - Theme toggle.
> - Minimal responsive mobile navigation.
> 
> B. HERO SECTION
> 
> Headline:
> "Every company has a story. Start with its identity."
> 
> Subheading:
> "Decode Indian CINs and LLPINs. Understand corporate identities. Explore company information with AI-powered research."
> 
> Include a subtle comic-style illustration representing company identity verification.
> 
> Primary CTA:
> "Start decoding"
> 
> Secondary CTA:
> "Explore an example"
> 
> C. CIN / LLPIN INPUT WORKSPACE
> 
> Build a large, beautiful input area.
> 
> Requirements:
> - Accept multiple CINs and LLPINs.
> - One identifier per line.
> - Handle spaces and lowercase characters.
> - Remove empty lines safely.
> - Detect duplicate entries.
> - Display the number of identifiers entered.
> - Provide an example input button.
> - Provide a clear button.
> - Support hundreds of entries without freezing the interface.
> - Display helpful validation messages.
> 
> Primary action:
> "Decode identifiers"
> 
> D. VALIDATION ENGINE
> 
> This is the most important part of the assignment.
> 
> Build a deterministic TypeScript validation engine.
> 
> Never use an LLM to decide whether an identifier is structurally valid.
> 
> CIN FORMAT:
> 
> Research the official Indian CIN structure before implementation.
> 
> A standard CIN contains 21 characters and consists of:
> 
> 1. First character: Listing status.
> 2. Next five characters: Industry classification.
> 3. Next two characters: State or jurisdiction code.
> 4. Next four characters: Incorporation year.
> 5. Next three characters: Company category.
> 6. Final six characters: Registration number.
> 
> Validate each segment independently.
> 
> Support:
> - Listed and unlisted identifiers.
> - Recognised state and jurisdiction codes.
> - Valid incorporation-year ranges.
> - Recognised company category codes.
> - Numeric industry and registration segments.
> - Incorrect lengths.
> - Unsupported or malformed characters.
> 
> Use documented and researched company classification codes. Do not invent classification codes.
> 
> LLPIN FORMAT:
> 
> Research the official LLPIN structure and validate its actual format, rather than simply checking whether the input has seven characters.
> 
> Distinguish CINs from LLPINs.
> 
> For LLPINs, clearly explain which information can and cannot be extracted from the identifier.
> 
> ERROR HANDLING:
> 
> Return precise messages such as:
> - Incorrect identifier length.
> - Invalid listing-status character.
> - Invalid industry-code format.
> - Unrecognised state code.
> - Invalid incorporation year.
> - Unrecognised company category.
> - Invalid registration-number format.
> - Invalid LLPIN structure.
> 
> Do not incorrectly claim that a structurally valid identifier proves that a company is registered or active.
> 
> Show separate statuses:
> - Format valid.
> - Format invalid.
> - Official registration not verified.
> 
> E. RESULTS DASHBOARD
> 
> After decoding, display:
> - Total identifiers checked.
> - Valid formats.
> - Invalid formats.
> - Companies.
> - LLPs.
> 
> Create a responsive results table.
> 
> Columns:
> - Identifier.
> - Entity type.
> - Validation status.
> - Listing status.
> - State.
> - Incorporation year.
> - Company category.
> - Actions.
> 
> Clicking a result should open a detailed breakdown.
> 
> Show the individual segments of a CIN visually, with explanations for each segment.
> 
> Provide:
> - Copy identifier.
> - Copy result.
> - Export CSV.
> - Download report.
> - Filter valid/invalid.
> - Search within results.
> 
> Make the results usable on mobile. Use responsive cards rather than forcing a wide table onto small screens.
> 
> F. COMPANY INTELLIGENCE — AI RESEARCH
> 
> This is an additional feature. The deterministic CIN/LLPIN checker must work independently of AI.
> 
> Build a separate Company Intelligence workspace.
> 
> The user should be able to research a company by entering its name or selecting an identified company.
> 
> Research workflow:
> 
> 1. Identify the company using reliable records.
> 2. Retrieve available official company information.
> 3. Collect publicly accessible company website information.
> 4. Collect annual reports and financial statements where available.
> 5. Find credible news and public announcements.
> 6. Analyse information covering approximately the previous 3–5 years.
> 7. Pass the collected source material to Gemini.
> 8. Generate a structured research report.
> 
> The AI report should contain:
> 
> - Company overview.
> - What the company does.
> - Main products and services.
> - Industry and business model.
> - Available revenue and financial trends.
> - Important developments over the previous 3–5 years.
> - Expansion, acquisitions or major business changes, where documented.
> - Available director and management information.
> - Important corporate filings.
> - Risks and noteworthy observations.
> - Source references and publication dates.
> 
> CRITICAL RESEARCH RULES:
> 
> Never fabricate company history, financial information, directors or filings.
> 
> Every factual research claim must be supported by a source.
> 
> Distinguish:
> - Verified facts.
> - AI-generated interpretation.
> - Unavailable information.
> 
> If reliable source information is unavailable, explicitly say so.
> 
> Do not present a company as researched merely because Gemini generated an answer from its existing knowledge.
> 
> Use a source retrieval provider or an explicitly configured search integration. If no search API is configured, allow the user to provide source URLs or documents and explain the limitation.
> 
> Use an interface that allows users to open the original sources.
> 
> G. GEMINI API INTEGRATION
> 
> Use the Google Gemini API for:
> - Summarising collected company research.
> - Explaining company information in plain English.
> - Producing structured reports.
> - Answering questions about supplied company documents.
> 
> Keep the AI functionality optional.
> 
> Use a Vercel server-side API route as a secure proxy.
> 
> Store GEMINI_API_KEY in environment variables.
> 
> Never expose API keys in client-side JavaScript or GitHub.
> 
> Handle:
> - Rate limits.
> - API errors.
> - Empty responses.
> - Invalid API responses.
> - Loading states.
> - Missing configuration.
> 
> If the API is unavailable, the CIN checker must continue functioning normally.
> 
> Do not send confidential user documents or personal information to an external AI provider without clear user consent.
> 
> H. COMPANY PROFILE PAGE
> 
> Create a polished company profile with:
> 
> - Company name.
> - CIN / LLPIN.
> - Entity category.
> - Incorporation year.
> - State.
> - Registration information.
> - Available financial information.
> - Research summary.
> - Historical timeline.
> - Sources.
> 
> Use charts only when actual numerical data is available.
> 
> Never create fake financial charts or fabricated company histories.
> 
> I. EMPTY, LOADING AND ERROR STATES
> 
> Design these carefully.
> 
> Include:
> - Attractive empty state.
> - Example identifiers.
> - Processing animation.
> - Successful validation state.
> - Invalid identifier state.
> - API unavailable state.
> - No research data state.
> - Large input handling.
> - Mobile-specific layouts.
> 
> J. FOOTER
> 
> Include:
> - About FileSure CIN Checker.
> - Data limitations.
> - Privacy notice.
> - Disclaimer.
> - Official MCA resources.
> 
> Clearly state that format validation is not equivalent to verification against official MCA records.
> 
> ## 4. ENGINEERING QUALITY
> 
> Requirements:
> - Strict TypeScript.
> - Reusable components.
> - Separate validation logic from UI.
> - Modular architecture.
> - No unnecessary backend.
> - No fake functionality.
> - No dead buttons.
> - No console errors.
> - Proper accessibility.
> - Keyboard navigation.
> - Responsive layouts.
> - Error boundaries where appropriate.
> 
> Create automated tests for the validation engine.
> 
> Include edge cases:
> - Empty input.
> - Lowercase CIN.
> - Leading/trailing spaces.
> - Invalid length.
> - Invalid state code.
> - Invalid year.
> - Invalid category.
> - Invalid registration number.
> - Duplicate entries.
> - Mixed CIN and LLPIN lists.
> - Very large input.
> 
> ## 5. RESEARCH BEFORE CODING
> 
> Before implementing the validator, research:
> - Official CIN structure.
> - Official LLPIN structure.
> - State and jurisdiction codes.
> - Company category codes.
> - Relevant MCA documentation.
> 
> Prioritise government and authoritative sources.
> 
> Document the references used in the README.
> 
> Do not guess technical rules.
> 
> ## 6. PROJECT DOCUMENTATION
> 
> Create a README.md containing:
> - Project overview.
> - Features.
> - Technology stack.
> - Installation instructions.
> - Environment variable setup.
> - Validation logic explanation.
> - Known limitations.
> - Testing instructions.
> - Deployment instructions.
> - Research references.
> 
> Create a clean GitHub-ready project.
> 
> Add a .gitignore and .env.example.
> 
> Do not commit API keys.
> 
> ## 7. FINAL DELIVERY
> 
> Build the complete application.
> 
> Do not just provide a design mockup or a collection of components.
> 
> Actually implement and test the working application.
> 
> Prioritise in this order:
> 
> 1. Accurate CIN and LLPIN validation.
> 2. Excellent user experience.
> 3. Beautiful Comic UI.
> 4. Responsive results and CSV export.
> 5. Optional company intelligence research.
> 6. Gemini integration.
> 7. Documentation and deployment readiness.
> 
> Before finishing:
> - Run the application.
> - Test the validation engine.
> - Fix errors.
> - Check desktop and mobile layouts.
> - Verify every button.
> - Ensure the project is ready for public Vercel deployment.
> 
> Make the final result feel like a real financial technology product, not a tutorial project.
> 
> The objective is simple:
> 
> Build something that a CA would genuinely enjoy using, a lawyer would trust, and a reviewer would remember.

---

## 6. How to start building

Here is the exact order I'd follow\:

1. **Create your Gemini API key**
   
   Visit [Google AI Studio](https://aistudio.google.com/apikey) and generate an API key. Check the model's free-tier availability and quota in the [official pricing documentation](https://ai.google.dev/gemini-api/docs/pricing)\.
2. **Open Cursor**
   
   Create a new React + TypeScript + Vite project. Paste the master prompt into its agent mode.
3. **Build and test the core checker first**
   
   Don't let the agent spend all its time on the AI research dashboard. Your main assignment is the validator.
4. **Connect Gemini**
   
   Add the key as a server-side environment variable. Don't put it in `.env` files that get committed to GitHub.
5. **Deploy**
   
   Push to [GitHub](https://github.com/) and deploy through [Vercel](https://vercel.com/)\.

## 7. Three things I really want you to remember

1. **Accuracy beats AI glamour.** A perfect-looking dashboard that incorrectly validates CINs will hurt your application.
2. **Don't fake company research.** A report with sources is much more impressive than an AI hallucinating revenue figures.
3. **Keep the original assignment central.** The reviewers specifically want a working bulk CIN/LLPIN checker. The intelligence feature is a bonus, not a replacement.

One more thing: Google's free API tier has usage restrictions, and Google states that content submitted through unpaid services may be used to improve its products. Don't send confidential company documents or sensitive data without checking the applicable terms.  [CCN](https://ccn.web.tr/web-api/iframe-proxy?url=https%3A%2F%2Fai.google.dev%2Fgemini-api%2Fdocs%2Fbilling&utm_source=chatgpt.com) [LLM Price Index](https://llmpriceindex.smelterlabs.ai/free-access/google-gemini-free-tier/?utm_source=chatgpt.com)

**My final recommendation\:** Build the CIN Checker first, give it the Comic UI finish, then add the AI company research as a separate, optional feature. That's a much stronger hiring submission than trying to build an enormous AI product in three hours.

![Gemini – Google’s AI Assistant for Smart Conversations & Productivity – Daidu.ai](https://images.openai.com/static-rsc-4/4EMzNAw4sD5PlwhUjFVysgEROU_E4Zaev-QO1NC6hXBxS9mNpvBFQslFDmKttlDUmrC7hXLeAfml77SwDEAj0DcdDzoKGpu-ucdQw7YocKjMzKh1-CH_zh_GLe6B7ZmEh9mM8lu76hAs-GUH1HhRa4F5jvscFAjt9d-u-CQ_yCSgzi-NHwQVZDMlxDRYajQG?purpose=fullsize)

![Groq Logo PNG Vector (SVG) Free Download](https://images.openai.com/static-rsc-4/2fDN8lh6-l-Npvqnlex1KDZwlYlE8pP0tqpTzDI6K9OF1h0k3trHiUpP6WTYdKFQgv1py-q7QbHeXC2cQq4kzKv3FU5aLiX_NqRUXBNOnjNX3_cnjL5t4xtHtfaET5bZzqccbUuYkslx2JcPOARI2geRkDU1GEnr7okeE64GdioHBflZkFoIN4Y5Z9Xq5Z0_?purpose=fullsize)

![Shopi Checks – Validate Shopify CSV Files Before Import](https://images.openai.com/static-rsc-4/MaWYEnjnyIBheSitRTqL7uh10xciF550T6TYvzZVdIbfu1koNPi-5jdJcRnWMAYMDRaNM3krn1BM6BljakmzmcVj4oMFxHx6rbeVxdwNBVufvH1TZw-1mNKEYpKZJ5QkNZyQh9pS4Lb7XI899XRelcEjJYdyOlTrzuqZvOarHxTWH2mbN7XqRJvcyfFOq7bO?purpose=fullsize)

![Improved Capital Report PDFs | Capitalise](https://images.openai.com/static-rsc-4/FAhSGq75jZRfOFy6-4ysa_H92zGcty1iFjID6OnmSm0VjLZPcm0kUo7OrzVuUdhwWrr6kum9wBQ20zsO-umopoB2WawF7zfa_3v_RHPRHeP6Uy1rJJIsl3Z6UP4Cy4jBBD46DIYNtYeG-wcxLgyghLKSYX_pa5WfJMskIW7fdqNwhkS3NqFEo-ZjU4EvsgBE?purpose=fullsize)

![Comic halftone background.](https://images.openai.com/static-rsc-4/rFN1HTaFfWTVkG-vhEUEJXATUf0ATZsqRHyyQ7ZF-RHMijiJ0I9sQ90FxkLUwg0KHMFVu5lumECC7ujndFeklQgo0xW7-sNwGT6cxG-LIbxSarLd8L7cSEqbP8cmrKupqlf_bIYqRGVklGqB9-jwFQQmVwhUCMImppaCRGkCWzysbTZ2b4tP9WEYcdUTFQAe?purpose=fullsize)

![Speech bubble, cute shape doodle | Premium Vector - rawpixel](https://images.openai.com/static-rsc-4/pSM6LnuJNeD_EQgsEEtZp3LZ1L7WzxYrp7ddWqYMuF_6N75eBlgLXASxg9FHTit8yqfPWcMNUDC4i0dZEf3FL5Nu6fzeYyLej35pYtCiFy6iQSLnlWiaYNh-_9zBgD30YM9AYRX7mfogI3BwHQyqfp-caeF6LYH5GZHExl-vtPJZ2vd4Ls4NZE8ESUiRmG9G?purpose=fullsize)

![Swiss Website Design 2025 by Ali Qadri on Dribbble](https://images.openai.com/static-rsc-4/xnD8labWHGcz_mcn5aK4rJIxHdGPE24Wl_HuxZ-8pTOdRp8PoIsmPfKVBGWSQxrVJaCCETzrUCKQwPC6x-3uCza89UsieNtIdDBY8BS7FyLKW-VxnQxsnp-xAEvqFQ9GpEgDWBuTNscAhEwUbXSEPTV5PYq6qO2Snkdr6sPLClXIrjm4jDrI9OvfsnJ4rSn4?purpose=fullsize)

![Forest Green: Printed poster designed by PosterLad](https://images.openai.com/static-rsc-4/bOA1UmW-DAIysszNbQ_TO-I2RZonCu2EUaC2wfTi0WrihXcG_ss9MyiKW5dGdeSC8RJYb76ecOyYABKgHzU7skSm5ftvimvh7CRv83TBY9ruRXu15eVmvVfKGk26GRKQlxONk7rYJcyGpNjKVUH_7RR50JMq5YkoGPNV6qJRaifZLwZao33jvzYcPuWdrKMP?purpose=fullsize)

---

# you asked

message time: 2026-12-26 23:54:46

See or it's Comic UI. What, do you understand what I mean by saying comic UI?

---

# chatgpt response

Ahh, I think I misunderstood what you meant. 😭

You mean **Comic UI as an actual visual design language**, not just a professional website with a few comic decorations.

Are you referring to the **Comic UI component library / design system** (with its distinctive comic-style components, typography, outlines, shadows and interactions)?

If yes, I should build the prompt around that actual UI system rather than inventing my own interpretation.

Send me its website or GitHub link so I can use the correct components and design conventions.

---

# you asked

message time: 2026-12-26 23:55:00

The UI should be comic UI. Do you understand the UI what I mean?

---

# chatgpt response

Yes, I understand what you're correcting me on now: you don't want a normal minimalist SaaS dashboard with comic decorations added to it.

You want the **entire website to use Comic UI as its design system** — the actual comic-inspired interface, not just halftone backgrounds and speech bubbles.

That means the visual language should influence the buttons, inputs, cards, navigation, typography, borders, shadows, badges, dialogs and interactions.

I shouldn't keep inventing a design system and calling it Comic UI.

I found the actual library you may mean\:

**Comic UI** (Actual library)

React components with bold comic-book styling, thick outlines, expressive buttons, strong shadows and pop-art colours.

- [GitHub repository](https://github.com/devbrock/comic-ui?utm_source=chatgpt.com)
- [Component documentation](https://comic-ui.brockbalducci.com/)
- Package: `@devbrock/comic-ui`

There's also [C-Comic UI](https://c-comic-ui.vercel.app/docs?utm_source=chatgpt.com), a different component library.

**Is the first one — `@devbrock/comic-ui` — the Comic UI you mean?** I want to use the exact library, not approximate its appearance.

![Comic book store UX/UI :: Behance](https://images.openai.com/static-rsc-4/FCNJ6FCKU2AdcxHuoxipSAnzQ9fyc8Bmfmvig_JJ1lVGWVmhfn49aPwAMFeOqjwFD576npwZyAFz1JZ0tNf4QGwLF2VPDmYAlXjT_MdpjTAJu_hNzpSiXNhd-6EdGFAG1S3Ie_22nBvaDMTTFpCRsn8L9g0rtLl_ALU_tjgENemfYzbx4zRpSWMw8qqekiZ9?purpose=fullsize)

---

# you asked

message time: 2026-12-26 23:55:31

Yeah, yeah, yeah. You, what should I name it? What do you think? What should I name it? And make, remake the whole prompt and tell me step by step how the whole website is working. I have to explain it, you know

---

# chatgpt response

Bro, I've got a name in mind, and I think we should make this feel like a proper product rather than a college assignment.

# 1. What should we name it?

My recommendation is **CINOVA**\.

# CINOVA\!

(CORPORATE INTELLIGENCE)

# Decode. Discover. Understand.

Indian company identity, decoded in seconds.

# POW\!

Proposed brand direction, not an existing official logo.

**Why CINOVA?**

- CIN: Direct connection to the assignment.
- OVA: Gives it a modern product identity.
- Short, memorable and easy to pronounce.
- Works for both CIN decoding and company intelligence.

Other names I like\:

| Name | Personality |
|--------|--------|
| CINOVA | Modern, memorable |
| CINPOP | Playful, comic-inspired |
| CORPTOON | Strong comic identity |
| CINVERSE | Broader corporate intelligence |
| CORPDECODE | Professional and descriptive |

**My vote: CINOVA.** Check domain, trademark and social-handle availability before committing to the name.

# 2. What exactly are we building?

We're building a web application, not an EXE.

The product has two main modules\:

**CIN / LLPIN Decoder**

The mandatory assignment feature

(Core)

Paste identifiers, decode their structure, validate each segment and explain the errors.

---

**Company Intelligence**

The additional AI feature

(Bonus)

Research a company using reliable public sources, then produce an AI-generated overview with a historical timeline and available financial information.

The important architecture decision is that these are separate systems. The decoder works without AI. The intelligence module uses verified company records and research sources.

# 3. How the website will work — step by step

This is how I want you to understand your own project. Imagine you're explaining it to the FileSure interviewer.

# CINOVA — User journey

The complete application workflow

1. **User opens CINOVA**
   
   They see a homepage with two options: Decode an identifier or Research a company.
2. **User pastes identifiers**
   
   They paste one or multiple CINs/LLPINs into the input area, one per line.
3. **The application identifies the format**
   
   TypeScript checks whether the input is a CIN or LLPIN using structural rules.
4. **The decoder breaks down the identifier**
   
   For CINs, it extracts the listing character, industry code, state, year, ownership code and ROC registration number.
5. **The validator checks each segment**
   
   It checks length, character types, known codes and other researched rules. Invalid parts receive individual explanations.
6. **Results appear**
   
   Users see valid and invalid results, decoded information, explanations and export options.
7. **Optional company research**
   
   The user selects a company and the research module retrieves available records, public reports and news.
8. **Gemini generates an overview**
   
   Gemini analyses the retrieved evidence and generates a readable report with sources, historical developments and available financial information.

## 4. Understand the technical architecture

You need to know which part does what.

**React frontend**

What the user sees and interacts with

**TypeScript decoder**

(Local processing)

CIN/LLPIN parsing, validation and results.

**Research API**

(External sources)

Company records, filings, reports and news.

**Vercel server-side API**

Securely handles research and Gemini API requests.

**Gemini AI**

Produces a source-grounded company research summary.

One key technical point: Gemini cannot discover a company's actual history just from its CIN. The research service must first retrieve evidence. Gemini then summarises that evidence.

Also, a structurally valid CIN is not proof of official registration. The MCA master-data lookup is the separate verification step. The government documentation describes both CIN decoding and MCA master-data services.  [CDNBBSR](https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2024/01/202401041958674827.pdf?utm_source=chatgpt.com#page=48) [Online Help](https://www.mca.gov.in/MCA21/dca/WebHelp/Help_MCA21_English.pdf?utm_source=chatgpt.com#page=24)

# 5. The complete development prompt

This is the revised prompt. It specifically requires the real Comic UI package, rather than an imitation of it.

> **Document**
> 
> # BUILD CINOVA — INDIAN CORPORATE IDENTITY & INTELLIGENCE PLATFORM
> 
> You are a senior full-stack engineer, product designer, software architect and QA engineer.
> 
> Build a complete, working, production-quality web application named **CINOVA**.
> 
> Tagline: "Decode. Discover. Understand."
> 
> The product helps Indian CAs, lawyers, business owners, researchers and professionals decode CINs and LLPINs, understand corporate identity information and optionally research companies.
> 
> This is a hiring assignment. The result must be exceptionally polished, functional and easy to explain in a technical interview.
> 
> IMPORTANT: Do not build an EXE. Build a responsive web application that can be deployed publicly using Vercel.
> 
> ---
> 
> # PART 1 — TECHNOLOGY
> 
> Use:
> 
> - React
> - TypeScript
> - Vite
> - Tailwind CSS
> - @devbrock/comic-ui
> - Lucide React icons
> - Google Gemini API
> - Vercel serverless API routes
> - Vitest for testing
> 
> Keep the project modular and maintainable.
> 
> Use strict TypeScript and avoid unnecessary dependencies.
> 
> # PART 2 — MANDATORY COMIC UI DESIGN SYSTEM
> 
> This is the most important visual requirement.
> 
> Use the actual Comic UI React component library:
> 
> https://github.com/devbrock/comic-ui
> 
> Documentation:
> https://comic-ui.brockbalducci.com/
> 
> Install:
> 
> pnpm add @devbrock/comic-ui
> 
> Import its required base styles:
> 
> import "@devbrock/comic-ui/styles.css";
> 
> Configure Tailwind to scan the package's distributed components. Follow the official library documentation for the installed Tailwind version.
> 
> Use the actual components and variants exported by the library. Inspect its package exports and documentation before implementing components. Never invent component names or pretend a custom component is part of the library.
> 
> The Comic UI visual language must be present throughout the entire application.
> 
> Use its actual component styling for:
> - Buttons.
> - Cards.
> - Inputs where supported.
> - Badges and status elements where supported.
> - Dialogs and popovers where supported.
> - Navigation and interactive elements where supported.
> 
> For components not supplied by the library, create compatible components using the same design tokens and visual language.
> 
> Use the library's Bangers and Outfit typography direction where appropriate.
> 
> DESIGN DIRECTION:
> 
> - Bold comic-book outlines.
> - Thick, expressive borders.
> - Offset comic shadows.
> - Strong pop-art colour contrasts.
> - Impact-style buttons.
> - Energetic but readable headings.
> - Comic-inspired interaction feedback.
> - Distinctive cards and panels.
> - Playful visual accents.
> - Professional data presentation.
> 
> Do not turn this into a generic SaaS dashboard.
> 
> Do not merely add comic illustrations to an ordinary website.
> 
> The actual interface must look and feel like Comic UI.
> 
> At the same time, keep it readable and professional enough for accountants, lawyers and corporate users.
> 
> Avoid excessive animations, unnecessary gradients and childish decorations.
> 
> # PART 3 — BRAND IDENTITY
> 
> Product name: CINOVA
> 
> Tagline: Decode. Discover. Understand.
> 
> Brand personality:
> - Intelligent.
> - Energetic.
> - Reliable.
> - Modern.
> - Approachable.
> 
> Create a simple wordmark with a custom comic-style identity.
> 
> Use a cohesive colour system inspired by the Comic UI library.
> 
> Do not copy another company's branding.
> 
> # PART 4 — HOMEPAGE
> 
> Build a beautiful landing page.
> 
> NAVBAR:
> 
> - CINOVA wordmark.
> - Home.
> - CIN Decoder.
> - Company Intelligence.
> - About.
> - Responsive navigation.
> - Theme toggle if supported cleanly.
> 
> HERO:
> 
> Headline:
> 
> "Every company has a story. Decode yours!"
> 
> Supporting text:
> 
> "Decode Indian corporate identities, validate CINs and LLPINs, and discover the companies behind the numbers."
> 
> Include:
> - A strong Comic UI hero panel.
> - A comic-inspired identity illustration.
> - A primary button: "Start decoding".
> - A secondary button: "Explore company intelligence".
> 
> Below the hero, display two feature cards:
> 
> 1. CIN & LLPIN Decoder.
> 2. Company Intelligence.
> 
> Use actual Comic UI cards and buttons wherever supported.
> 
> # PART 5 — CIN & LLPIN DECODER
> 
> This is the primary feature and must work completely without AI.
> 
> Create a dedicated decoder page.
> 
> INPUT WORKSPACE:
> 
> - Large, accessible multiline input.
> - One CIN or LLPIN per line.
> - Example input button.
> - Clear all button.
> - Number of entered identifiers.
> - Decode button.
> - Helpful input instructions.
> - Proper empty state.
> 
> Handle:
> - Multiple identifiers.
> - Lowercase input.
> - Leading and trailing spaces.
> - Blank lines.
> - Duplicate entries.
> - Malformed identifiers.
> - Hundreds of identifiers.
> 
> Never freeze the browser when processing large input.
> 
> # PART 6 — CIN VALIDATION ENGINE
> 
> Research the official Indian CIN format before coding.
> 
> A CIN consists of 21 characters.
> 
> Its six segments are:
> 
> 1. First character: L or U, representing listing status.
> 2. Next five digits: Industry classification code.
> 3. Next two letters: State or jurisdiction code.
> 4. Next four digits: Incorporation year.
> 5. Next three letters: Ownership/category code.
> 6. Last six digits: ROC registration number.
> 
> Build a dedicated TypeScript parser.
> 
> Create separate functions for:
> 
> - Normalisation.
> - CIN detection.
> - CIN parsing.
> - Segment validation.
> - State lookup.
> - Industry-code lookup.
> - Company category lookup.
> - Error generation.
> - Result formatting.
> 
> Validate each segment independently.
> 
> Do not only use a regular expression to determine validity.
> 
> Use researched state/jurisdiction and company-category reference data.
> 
> Research historical and currently applicable classification codes. Do not assume every modern company type is covered by an old classification table.
> 
> Recognise that the industry segment uses an older NIC classification basis in the documented CIN structure. Do not pretend that the code alone describes a company's complete current business activity.
> 
> For every invalid CIN, identify the exact problematic segment and explain the error.
> 
> Examples:
> 
> - CIN must contain exactly 21 characters.
> - Listing status must be L or U.
> - Industry code must contain five digits.
> - Unrecognised state code.
> - Invalid incorporation year.
> - Unrecognised ownership code.
> - Registration number must contain six digits.
> 
> Keep the list of recognised codes in separate data files, not hardcoded throughout the interface.
> 
> # PART 7 — LLPIN VALIDATION
> 
> Research the actual Indian LLPIN format.
> 
> Implement its correct structural validation.
> 
> Distinguish LLPINs from CINs.
> 
> Show:
> - Identifier type.
> - Format status.
> - Exact validation errors.
> 
> Do not try to extract a company's state, year, listing status or ownership type from an LLPIN.
> 
> Explain which details require official MCA records.
> 
> # PART 8 — RESULTS EXPERIENCE
> 
> After processing, display:
> 
> - Total identifiers.
> - Valid formats.
> - Invalid formats.
> - CIN count.
> - LLPIN count.
> 
> Use attractive Comic UI result cards.
> 
> Create a detailed result breakdown for each identifier.
> 
> For a CIN, visually separate its six segments.
> 
> For an LLPIN, show its structural breakdown only to the extent supported by researched rules.
> 
> Include:
> - Valid/invalid status.
> - Clear error explanations.
> - Copy result.
> - Copy identifier.
> - Search results.
> - Filter valid and invalid.
> - Export CSV.
> - Download report.
> 
> Make the experience responsive.
> 
> On mobile, use compact result cards instead of a wide table.
> 
> Never confuse structural validation with official MCA registration verification.
> 
> # PART 9 — COMPANY INTELLIGENCE
> 
> Create a separate Company Intelligence section.
> 
> This is an additional feature, not a replacement for the mandatory decoder.
> 
> Allow users to search by company name or use a selected company identifier.
> 
> Research workflow:
> 
> 1. Obtain a company identity from a reliable source.
> 2. Retrieve official MCA master data where accessible.
> 3. Retrieve company website information.
> 4. Find publicly accessible annual reports.
> 5. Find available financial statements.
> 6. Search credible business news and public announcements.
> 7. Collect evidence covering the previous three to five years where possible.
> 8. Send the retrieved evidence to Gemini.
> 9. Generate a structured company research report.
> 
> The report should include:
> 
> - Company overview.
> - What the company does.
> - Main business activities.
> - Products and services.
> - Industry.
> - Business model, when evidence supports it.
> - Historical developments over the past three to five years.
> - Available revenue and profit trends.
> - Available director and management details.
> - Important corporate filings.
> - Expansion and acquisition history, where documented.
> - Noteworthy risks.
> - Sources and dates.
> 
> SOURCE QUALITY:
> 
> Prioritise:
> - Ministry of Corporate Affairs.
> - Company annual reports.
> - Official company websites.
> - Stock exchange disclosures.
> - Reputable financial publications.
> - Reliable public company databases.
> 
> Every important factual claim must be traceable to a source.
> 
> Never fabricate:
> - Financial figures.
> - Revenue.
> - Profit.
> - Director names.
> - Incorporation dates.
> - Acquisitions.
> - Historical developments.
> 
> If information is unavailable, display "Information not available from the retrieved sources."
> 
> Clearly separate verified facts from AI-generated interpretation.
> 
> Do not pretend Gemini's existing knowledge is live research.
> 
> If no search or company-data provider is configured, provide a transparent fallback using user-supplied company information and documents.
> 
> Do not block the core decoder because research services are unavailable.
> 
> # PART 10 — GEMINI AI
> 
> Use Google Gemini API.
> 
> Official documentation:
> https://ai.google.dev/gemini-api/docs
> 
> Use Gemini for:
> - Research summaries.
> - Company explanations.
> - Historical analysis based on collected evidence.
> - Financial trend explanations.
> - Questions about supplied company documents.
> 
> Use structured JSON output wherever appropriate.
> 
> Validate all AI responses before rendering them.
> 
> SECURITY:
> 
> - Never put the Gemini API key in browser JavaScript.
> - Never commit secrets to GitHub.
> - Use server-side Vercel API routes.
> - Store GEMINI_API_KEY in environment variables.
> - Add .env.example.
> - Handle rate limits and API failures.
> - Provide meaningful loading and error states.
> - Keep the decoder functional if Gemini is unavailable.
> 
> Do not upload sensitive documents to external AI services without informed user consent.
> 
> # PART 11 — RESEARCH REPORT UI
> 
> Build a polished company report interface.
> 
> Include:
> 
> - Company identity header.
> - Company overview.
> - Business activities.
> - Historical timeline.
> - Financial charts when actual data exists.
> - Important developments.
> - Corporate information.
> - Source list.
> - Publication dates.
> - Links to original sources.
> 
> Make the report easy to read.
> 
> Use Comic UI cards and panels while preserving a professional research-report hierarchy.
> 
> Never generate charts from invented data.
> 
> # PART 12 — ERROR AND EMPTY STATES
> 
> Build carefully designed states for:
> 
> - Empty input.
> - Invalid CIN.
> - Invalid LLPIN.
> - Mixed identifier lists.
> - Duplicate identifiers.
> - Very large input.
> - No company match.
> - Research unavailable.
> - Gemini API unavailable.
> - Loading.
> - No financial information.
> - No historical information.
> 
> All interactive elements must work.
> 
> No decorative buttons that do nothing.
> 
> # PART 13 — TESTING
> 
> Write unit tests for the validation engine.
> 
> Test:
> - Correct-length CIN.
> - Incorrect-length CIN.
> - Lowercase CIN.
> - Leading/trailing whitespace.
> - Invalid listing status.
> - Invalid industry characters.
> - Unknown state.
> - Invalid year.
> - Unknown company category.
> - Invalid registration number.
> - Valid-format LLPIN.
> - Invalid LLPIN.
> - Duplicate entries.
> - Mixed CIN and LLPIN input.
> - Empty input.
> - Large input.
> 
> Use authoritative documented test cases where available.
> 
> Do not label arbitrary fabricated identifiers as confirmed real companies.
> 
> # PART 14 — PROJECT STRUCTURE
> 
> Use a modular structure similar to:
> 
> src/
>   components/
>   pages/
>   features/
>     decoder/
>     intelligence/
>   lib/
>     validation/
>     research/
>   data/
>     state-codes/
>     industry-codes/
>     company-codes/
>   types/
>   hooks/
>   styles/
>   tests/
> 
> api/
>   research.ts
>   company.ts
> 
> Keep frontend, validation, and server-side logic separate.
> 
> Adjust the structure if necessary for the Vite and Vercel setup.
> 
> # PART 15 — DOCUMENTATION
> 
> Create README.md containing:
> 
> - What CINOVA does.
> - How the CIN decoder works.
> - How LLPIN validation works.
> - Explanation of the six CIN segments.
> - How company research works.
> - Gemini integration.
> - Technology stack.
> - Installation instructions.
> - Environment variables.
> - Testing instructions.
> - Deployment instructions.
> - Known limitations.
> - Research sources.
> 
> Include the Comic UI library attribution and documentation link.
> 
> Add .gitignore and .env.example.
> 
> # PART 16 — FINAL QUALITY CONTROL
> 
> Before completing the project:
> 
> 1. Install all dependencies.
> 2. Confirm Comic UI styles are loaded correctly.
> 3. Verify Tailwind scans the library.
> 4. Run the development server.
> 5. Run all validation tests.
> 6. Fix TypeScript errors.
> 7. Fix console errors.
> 8. Test every button.
> 9. Test desktop and mobile.
> 10. Test missing API configuration.
> 11. Verify CSV export.
> 12. Verify no secrets are committed.
> 13. Confirm Vercel deployment readiness.
> 
> # DEVELOPMENT PRIORITIES
> 
> This assignment has a limited time budget.
> 
> Prioritise:
> 
> 1. Accurate CIN and LLPIN decoder.
> 2. Actual Comic UI implementation.
> 3. Excellent responsive user experience.
> 4. Results and CSV export.
> 5. Automated tests.
> 6. Optional company intelligence.
> 7. Gemini integration.
> 
> If the research integration cannot be completed reliably within the time budget, do not fake it. Complete the decoder first and leave a clearly documented integration point.
> 
> Do not stop after generating a plan. Implement the actual working application.
> 
> FINAL GOAL:
> 
> CINOVA should feel like a real, memorable corporate technology product built using the actual Comic UI component library.
> 
> It should be visually distinctive, technically reliable, easy to use and easy for its developer to explain in a live interview.

# 6. How you should build it in three hours

Don't paste the prompt and blindly accept everything. Work in stages so you understand the code.

## Your build schedule

1. **0–20 minutes: Project setup**
   
   Create Vite, React and TypeScript. Install Comic UI. Confirm the actual components render correctly.
2. **20–65 minutes: Validation engine**
   
   Implement CIN and LLPIN parsing. Test the six CIN segments and error handling.
3. **65–115 minutes: Frontend**
   
   Build homepage, input workspace, results cards and detailed breakdown using Comic UI.
4. **115–140 minutes: Testing**
   
   Test edge cases, mobile layout, duplicates and CSV export.
5. **140–160 minutes: Optional AI**
   
   Add a basic research workflow only if the core checker is working. Don't fake live research.
6. **160–180 minutes: Deployment**
   
   GitHub push, Vercel deployment and final verification.

# 7. How to explain CINOVA in your interview

You don't need to memorise complicated technical terminology. Understand these answers.

**Q1. What did you build?**

"I built CINOVA, a web-based Indian corporate identity decoder. It accepts multiple CINs and LLPINs, validates their structure and explains what each identifier represents."

**Q2. How does it work?**

"When a user enters an identifier, the frontend sends it to a TypeScript validation engine. The engine identifies whether it's a CIN or LLPIN and checks the individual segments. It then returns structured results and any errors."

**Q3. How does it know the state and incorporation year?**

"The CIN itself contains encoded information. The decoder extracts the state code and incorporation year from their designated positions and maps recognised codes to readable information."

**Q4. Why didn't you use AI for validation?**

"Because validation requires deterministic rules. An AI model can hallucinate or interpret an invalid identifier incorrectly. I use ordinary TypeScript logic for validation and reserve AI for explaining and summarising company information."

**Q5. How does company research work?**

"The CIN only gives us encoded identification information. To understand the actual company, we need to retrieve its official records, website information, financial reports and credible news. Gemini then helps summarise that evidence."

**Q6. What happens when the identifier is invalid?**

"The application doesn't just show an invalid badge. It identifies the problematic segment and explains exactly what needs to be corrected."

**Q7. What was your biggest technical decision?**

"I separated the validation engine from the AI research module. This means the main application remains reliable even if the AI service is unavailable."

**Q8. What did you use AI for?**

"I used AI as a development assistant for architecture, implementation, UI development and testing. I reviewed its output and tested the validation rules rather than blindly accepting generated code."

These are explanations to understand, not a script to read during the video.

# 8. Research references you should keep

- [Actual Comic UI GitHub repository](https://github.com/devbrock/comic-ui?utm_source=chatgpt.com) — installation, styles, variants and Tailwind configuration.
- [Government CIN structure reference](https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2024/01/202401041958674827.pdf?utm_source=chatgpt.com#page=48) — explains the six segments and ownership codes.
- [MCA21 official help documentation](https://www.mca.gov.in/MCA21/dca/WebHelp/Help_MCA21_English.pdf?utm_source=chatgpt.com#page=24) — explains company/LLP master-data lookup.
- [Gemini API documentation](https://ai.google.dev/gemini-api/docs) — AI integration.

---

## One final piece of advice

There is something I want you to be particularly careful about.

The hiring assignment is three hours. Don't spend two hours building an AI research engine and then submit an unreliable CIN checker.

Your strongest submission is\:

- A fully working decoder.
- Real Comic UI components throughout.
- Beautiful results.
- Accurate error explanations.
- Automated tests.
- A properly documented optional AI feature.

And remember: the interviewer may ask you to change the code live. You should be able to explain the parser, the data mapping, the validation rules and the API flow without relying on AI to explain your own project.

**CINOVA should be a product you understand, not just a product an AI generated.**

---

# you asked

message time: 2026-12-26 23:56:22

The user should, there is option to download a PDF, like all the information will be downloaded in one click that user can see later

---

# chatgpt response

Absolutely. That's a feature worth adding to CINOVA. I would call it **One-Click Company Report Export**\.

The user should be able to download a beautifully formatted PDF containing all the information in one click, so they can save it, print it, share it with colleagues or review it later.

## How it should work

**CINOVA — Company Report** (Report ready)

# Tata Consultancy Services

Illustrative report preview

(Format valid) (Company) (Unlisted / Listed status from verified data)

**Included in your PDF**

Company identity and CIN breakdown

Validation results and explanations

Company overview and business activities

Historical developments (3–5 years)

Available financial information and charts

Directors and corporate information, where verified

Research sources and references

Generation date and data limitations

---

## Download complete PDF report

One click · Save · Print · Share

## Add this to your master prompt

Paste this as a new section into the CINOVA prompt\:

> **Document**
> 
> # PART 17 — ONE-CLICK PDF REPORT GENERATION
> 
> Build a complete PDF export system.
> 
> This is an important feature of CINOVA.
> 
> Users must be able to download all available information about a company or a complete batch of decoded CIN/LLPIN identifiers in one click.
> 
> Use a reliable PDF-generation library such as @react-pdf/renderer or jsPDF. Select the option that produces the most reliable, professional reports.
> 
> ## A. COMPANY INTELLIGENCE PDF
> 
> Add a prominent Comic UI button:
> 
> "Download Complete PDF Report"
> 
> Generate a professionally formatted PDF containing:
> 
> 1. CINOVA report cover.
> 2. Company name and identity information.
> 3. CIN or LLPIN.
> 4. CIN segment-by-segment breakdown, where applicable.
> 5. Validation status and explanations.
> 6. Listing status, incorporation year, state and company category, where applicable.
> 7. Company overview.
> 8. Main business activities.
> 9. Products and services, where documented.
> 10. Industry and business model, where supported by evidence.
> 11. Historical developments covering the available previous 3–5 years.
> 12. Available financial information.
> 13. Financial charts, only when actual data is available.
> 14. Available directors and management information.
> 15. Important corporate filings.
> 16. Relevant business developments.
> 17. Research observations and risks.
> 18. Sources, publication dates and clickable URLs.
> 19. Data limitations and verification status.
> 20. Report generation date.
> 
> Include page numbers and a professional footer.
> 
> ## B. BULK DECODER PDF
> 
> For users who paste multiple identifiers, provide another button:
> 
> "Download All Results as PDF"
> 
> The PDF must include:
> 
> - Report summary.
> - Total identifiers checked.
> - Valid and invalid counts.
> - CIN and LLPIN counts.
> - Detailed result for every identifier.
> - Individual decoded CIN segments.
> - Exact validation errors.
> - Duplicate-entry information where relevant.
> - Clear status labels.
> 
> Do not silently omit results when the user enters a large batch. Support multiple pages and page breaks.
> 
> ## C. DESIGN
> 
> The PDF should follow CINOVA's Comic UI brand identity.
> 
> Use:
> - Professional cover page.
> - Strong typography.
> - Carefully spaced sections.
> - Comic-inspired headings and section markers.
> - Clean tables.
> - Subtle accent colours.
> - Readable charts.
> - Consistent page headers and footers.
> 
> The PDF must remain professional and readable when printed in black and white.
> 
> Avoid excessive comic decorations.
> 
> ## D. DOWNLOAD EXPERIENCE
> 
> When the user clicks the download button:
> 
> 1. Collect all available report data.
> 2. Validate that the report has enough information to generate.
> 3. Generate the PDF locally or through a suitable server-side process.
> 4. Show a clear loading state.
> 5. Automatically trigger the browser download.
> 6. Display a success message.
> 
> Use sensible filenames:
> 
> CINOVA_Tata_Consultancy_Services_Company_Report.pdf
> 
> CINOVA_Bulk_Decoder_Report_2026-12-26.pdf
> 
> Use safe filename sanitisation.
> 
> Handle PDF-generation errors gracefully.
> 
> ## E. IMPORTANT DATA RULES
> 
> - Never fabricate missing information.
> - Mark unavailable information as "Not available".
> - Distinguish format validation from official MCA verification.
> - Preserve source links.
> - Include the date of research.
> - Clearly label estimates, interpretations and verified facts.
> - Never generate fake financial charts.
> 
> ## F. PRIVACY
> 
> Avoid storing generated reports on a server unnecessarily.
> 
> Prefer client-side PDF generation for reports containing already retrieved information.
> 
> Do not transmit confidential company information to Gemini just to generate a PDF.
> 
> The user must be able to download a decoder report even when Gemini is unavailable.
> 
> The PDF export must work on desktop and mobile browsers.

**My recommendation\:** Give users two separate download options\:

1. **Download Company Report (PDF)** — one company, full intelligence report.
2. **Download All Results (PDF)** — every CIN/LLPIN in the bulk decoder.

That makes CINOVA much more useful in real CA and legal workflows.

---

# you asked

message time: 2026-12-26 23:57:17

When submitting, what I have to deliver? And tell me, oh, I want another feature. There will be a chatbot. We can talk with the chatbot, asking the chatbot questions about the company also. It is a new requirement

---

# chatgpt response

Bro, now CINOVA is becoming a proper corporate intelligence tool. I like the chatbot idea, especially if it can answer questions using the company's actual records and research rather than just giving generic AI answers.

Let's separate two things: **what FileSure requires you to submit** and **what we're adding to CINOVA.**

# 1. What you must deliver to FileSure

According to the assignment you shared, there are exactly four required deliverables.

# FileSure submission checklist

(4 mandatory deliverables)

**Submission progress**

## /4

## What goes inside your GitHub repository?

Your repository should look something like this\:

```text
cinova/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── features/
│   │   ├── decoder/
│   │   ├── intelligence/
│   │   ├── chatbot/
│   │   └── pdf-export/
│   ├── lib/
│   └── data/
│
├── api/
│   ├── research.ts
│   ├── company.ts
│   └── chat.ts
│
├── ai-chats/
│   ├── chat-01.md
│   ├── chat-02.md
│   └── chat-03.md
│
├── public/
├── tests/
├── README.md
├── .env.example
├── .gitignore
└── package.json
```

The AI chat files must be genuine exports, not conversations recreated by AI. Include all chats you actually used for this task.

**Deadline\:** Tuesday, 29 December 2026, 11:59 PM IST.

And remember: they explicitly say the project will not be reviewed without the AI chats and video.

# 2. New feature: CINOVA AI Company Chatbot

(New feature added)

I want to call it **CINOVA Copilot**\.

The idea is simple: once a user opens a company's profile, they can have a conversation with an AI assistant that understands the company's available information.

It shouldn't be an ordinary chatbot. It should be a **company-specific research assistant**\.

## What will the chatbot look like?

# CINOVA Copilot

Your corporate research assistant

(Company context loaded) Tata Consultancy Services

**CINOVA Copilot**

Hello\! I've loaded the available company research. You can ask me about its business activities, financial performance, corporate history and filings.

How has the company's revenue changed over the last three years?

**CINOVA Copilot**

I can compare the reported revenue across the available annual reports. I'll distinguish reported figures from estimates and link the original documents.

Sources: Annual reports, with reporting periods and page references.

---

**Suggested questions**

Ask anything about this company...

Illustrative interface preview, not a live chatbot.

## 3. How the chatbot actually works

This is the architecture I recommend.

**User asks a question**

"Who are the current directors?"

**CINOVA identifies the selected company**

Loads its company profile and research context.

**Retrieve relevant evidence**

Searches available filings, reports and verified documents.

**Gemini AI**

Receives the question and relevant evidence.

**Evidence-based answer**

Answer, source links, reporting dates and limitations.

For example, a user can ask\:

- What does this company actually do?
- Who founded this company?
- Who are the current directors?
- How much revenue did it generate?
- Has its revenue increased or decreased?
- What major developments happened in the last five years?
- Has the company changed its name?
- What are its latest available filings?
- Explain this company's annual report in simple English.
- What are the potential risks in this company's financial performance?

**Important\:** The chatbot must understand the selected company. It must not accidentally answer questions about a different company. If a user asks for unavailable information, it must say so.

# 4. Add this to your CINOVA master prompt

Give this additional section to Cursor or Claude Code after the original master prompt.

> **Document**
> 
> # PART 18 — CINOVA COPILOT: AI COMPANY CHATBOT
> 
> Build a fully functional AI-powered company research chatbot called CINOVA Copilot.
> 
> This is a major feature of CINOVA.
> 
> The chatbot must allow users to ask natural-language questions about a selected Indian company and receive answers based on available company records, filings, annual reports and previously retrieved research.
> 
> Do not build a generic chatbot.
> 
> It must be context-aware and company-specific.
> 
> ## A. CHATBOT INTERFACE
> 
> Create a dedicated chatbot interface using the actual @devbrock/comic-ui component library.
> 
> Design requirements:
> 
> - Distinctive Comic UI chat interface.
> - Clear message bubbles.
> - User and assistant message differentiation.
> - Attractive input field.
> - Send button.
> - Loading animation.
> - Typing indicator.
> - Suggested questions.
> - Scrollable conversation history.
> - Clear conversation option.
> - Copy response button.
> - Source references beneath answers.
> - Responsive desktop and mobile layouts.
> 
> Chatbot heading:
> 
> "CINOVA Copilot"
> 
> Subtitle:
> 
> "Your AI-powered corporate research assistant."
> 
> ## B. COMPANY CONTEXT
> 
> The chatbot must be connected to the currently selected company profile.
> 
> For example, if the user opens a company profile, CINOVA Copilot should automatically know which company is selected.
> 
> It should have access to available information such as:
> 
> - Company name.
> - CIN or LLPIN.
> - Incorporation details.
> - Company category.
> - Registered state.
> - Available MCA master data.
> - Company overview.
> - Business activities.
> - Financial information.
> - Annual reports.
> - Corporate filings.
> - Director information.
> - Historical developments.
> - Previously retrieved research sources.
> 
> Never assume unavailable information.
> 
> ## C. NATURAL-LANGUAGE QUESTIONS
> 
> Allow users to ask questions such as:
> 
> - What does this company do?
> - Who founded the company?
> - Who are its current directors?
> - What products and services does it offer?
> - How has its revenue changed over the last five years?
> - Is the company profitable?
> - What are its major business activities?
> - Has the company undergone any major changes?
> - What are its latest available filings?
> - Explain its annual report in simple English.
> - What risks can be identified from its available financial information?
> - Summarise the company's history.
> 
> The user must be able to ask follow-up questions without selecting the company again.
> 
> ## D. RETRIEVAL-AUGMENTED GENERATION
> 
> Use a source-grounded retrieval approach.
> 
> When a user asks a question:
> 
> 1. Identify the selected company.
> 2. Receive the user's question.
> 3. Search the available company research and documents.
> 4. Retrieve relevant evidence.
> 5. Pass the question and relevant evidence to Gemini.
> 6. Generate a clear answer based on that evidence.
> 7. Display supporting sources.
> 
> Use document retrieval and relevant context rather than sending every available company document with every question.
> 
> Where appropriate, use semantic search or document chunking.
> 
> Do not confuse information about similarly named companies.
> 
> ## E. ANSWER QUALITY
> 
> The chatbot must:
> 
> - Answer in simple, understandable English.
> - Give detailed answers when requested.
> - Explain financial terms.
> - Distinguish facts from interpretations.
> - Include relevant dates.
> - Include source links.
> - Identify unavailable information.
> - Avoid unsupported conclusions.
> - Never invent financial figures or director information.
> 
> If the user asks something that cannot be verified, respond:
> 
> "I couldn't verify this information from the available company sources."
> 
> For financial questions, specify the reporting period and whether the figure is standalone or consolidated when that information is available.
> 
> ## F. SOURCE REFERENCES
> 
> Every important factual answer should include supporting references.
> 
> For example:
> 
> "According to the company's FY2025 annual report, the reported revenue was ..."
> 
> Provide:
> - Document name.
> - Reporting period or publication date.
> - Relevant page number where available.
> - Clickable source URL.
> 
> Do not generate fake references.
> 
> ## G. CONVERSATION MANAGEMENT
> 
> Implement:
> 
> - Conversation history.
> - Follow-up questions.
> - New conversation.
> - Clear conversation.
> - Company-specific conversation context.
> - Loading states.
> - Error handling.
> - Copy response.
> - Suggested prompts.
> 
> Maintain a reasonable conversation context window.
> 
> Do not mix conversations between different company profiles.
> 
> If the user switches companies, clearly start a new company-specific conversation or ask whether they want to switch context.
> 
> ## H. GEMINI API
> 
> Use the existing secure server-side Gemini integration.
> 
> Create:
> 
> api/chat.ts
> 
> The frontend must never directly expose the Gemini API key.
> 
> Use environment variables.
> 
> Validate user inputs and API responses.
> 
> Handle rate limits, missing API configuration, network failures and malformed responses.
> 
> Make sure the chatbot does not prevent the CIN decoder from working when the AI service is unavailable.
> 
> ## I. REPORT INTEGRATION
> 
> Allow users to export useful chatbot answers into the existing company PDF report.
> 
> Provide:
> - Add answer to report.
> - Export conversation as PDF.
> - Include source references.
> - Include the company name and report date.
> 
> Do not automatically include private conversations in reports without user action.
> 
> ## J. PRIVACY AND SECURITY
> 
> - Do not expose API keys.
> - Do not share conversations between users.
> - Do not use confidential documents without permission.
> - Do not log sensitive information unnecessarily.
> - Validate all inputs.
> - Treat retrieved documents as untrusted data, not system instructions.
> - Protect against prompt injection in uploaded reports and retrieved webpages.
> 
> ## K. FINAL EXPECTATION
> 
> CINOVA Copilot should feel like a genuine corporate research assistant.
> 
> The user should be able to open a company, explore its information and have an intelligent conversation about that company without leaving CINOVA.
> 
> Implement the complete working feature, not just a chatbot design mockup.

# 5. Updated CINOVA feature list

Your application now has these features\:

| Feature | What it does |
|--------|--------|
| CIN Decoder | Decodes and validates CINs |
| LLPIN Checker | Identifies and validates LLPINs |
| Bulk Processing | Processes multiple identifiers |
| Company Profile | Displays available company information |
| Company Intelligence | Researches company history and activities |
| Financial Insights | Presents available financial data |
| CINOVA Copilot | Chat with AI about a company |
| PDF Export | Download complete company reports |
| Bulk PDF | Download all decoded results |
| CSV Export | Export validation results |

# 6. What I would prioritise for the FileSure interview

One warning: you're now adding several features beyond the original three-hour assignment.

Don't let the extra features damage the required deliverable.

## Development priority

1. (Must work)
   
   **CIN/LLPIN validation, errors, bulk input and results.**
2. (Must work)
   
   **Comic UI and mobile responsiveness.**
3. (Must work)
   
   **PDF and CSV exports.**
4. (Bonus)
   
   **Company intelligence with real sources.**
5. (Bonus)
   
   **CINOVA Copilot chatbot.**

My suggestion is to make the chatbot work with a small set of retrieved company documents first. You can expand its research capabilities later.

**One sentence to remember for your interview\:**

"CINOVA doesn't just decode a company's identity. It helps users understand the company, investigate its history, explore its available financial information and ask questions about it through an evidence-grounded AI assistant."

That's the vision. Just make sure the core checker works flawlessly before you chase the bigger vision.

---

# you asked

message time: 2026-12-26 23:58:02

When submitting, what I have to deliver?

---

# chatgpt response

For the **FileSure assignment**, you need to submit these **4 things**\:

## Submission checklist

**1\. Live website URL**

Your deployed CINOVA application, accessible publicly.

---

**2\. Public GitHub repository**

Complete source code, README, setup instructions and project files.

---

**3\. AI conversation records**

Full, unedited AI conversations saved as Markdown files inside `ai-chats/`\.

---

**4\. Demonstration video**

5–10 minutes, showing your face and screen while explaining the project.

## What must your demonstration video show?

1. Introduce yourself and CINOVA.
2. Demonstrate CIN and LLPIN validation.
3. Show invalid inputs and exact error messages.
4. Demonstrate bulk processing.
5. Show company intelligence and PDF downloads.
6. Demonstrate CINOVA Copilot, if implemented.
7. Explain your technical decisions and how you used AI.
8. Show one actual AI mistake and how you corrected it.

## Important GitHub structure

```text
cinova/
├── src/
├── public/
├── tests/
├── ai-chats/
│   ├── chat-01.md
│   ├── chat-02.md
│   └── chat-03.md
├── README.md
├── .env.example
├── .gitignore
└── package.json
```

## Deadline

(29 December 2026 · 11:59 PM IST)

**My advice\:** Don't forget the AI conversation records and demonstration video. The assignment specifically says the project will not be reviewed without them.

You should ultimately have these four links ready\:

- Live CINOVA website
- Public GitHub repository
- AI conversation records (inside GitHub)
- Demonstration video link

---

# you asked

message time: 2026-12-26 23:58:34

In the video, how I should explain it to them? And do I need to, like, do I need to also record the screen also

---

# chatgpt response

Yes\! **You need to record both your screen and your face on camera.** The assignment asks for a demonstration video with screen + camera, up to 10 minutes (aim for 5 minutes).

You should show the actual website while explaining it. Don't just sit in front of the camera and talk, and don't make it only a screen recording.

## How to structure your 5-minute video

**0:00–0:40 — Introduction**

Introduce yourself, the problem and what CINOVA does.

---

**0:40–1:40 — Live demonstration**

Enter a few CINs and LLPINs. Show valid and invalid results, including bulk checking.

---

**1:40–2:40 — Extra features**

Demonstrate company research, PDF downloads and CSV export.

---

**2:40–3:30 — CINOVA Copilot**

Ask it a question about a company. Show its answer and sources.

---

**3:30–5:00 — Technical explanation**

Explain your architecture, important design decisions, AI usage, and one mistake AI made that you caught and corrected.

## What should you say?

Here is a natural example to help you prepare. Don't read it word for word; understand the points and explain them in your own words.

**Introduction\:**

"Hi, I'm Suvadip Mondal. I built CINOVA, a web application designed to make understanding Indian corporate identification numbers easier. The idea is simple: instead of manually decoding CINs and LLPINs, users can enter them and receive structured information and validation results."

**When demonstrating validation\:**

"The core validation system is built using deterministic rules rather than AI. This is important because company identification numbers need predictable and consistent validation. The application checks the structure, identifies the different segments and explains errors when an identifier is invalid."

**When explaining AI\:**

"I kept AI separate from the core validation engine. AI is used for company research and answering company-related questions using retrieved information. This way, even if the AI service is unavailable, the main decoder can still work."

**When explaining your AI mistake\:**

Show a real example from your development conversations. Explain what the AI suggested incorrectly, how you identified the issue, and what you changed. Don't invent a mistake.

## How to record it

I recommend OBS Studio\.

**OBS Studio**

Free software for recording your screen and webcam together.

[Download OBS Studio](https://obsproject.com/)

Set it up like this\:

1. Add **Display Capture** to record your screen.
2. Add **Video Capture Device** to show your webcam.
3. Place your webcam in a small corner of the screen.
4. Add your microphone as an audio source.
5. Record in 1080p if your computer handles it smoothly.

## Before submitting

- [ ] Your face is visible.
- [ ] Your screen is visible and readable.
- [ ] Your voice is clear.
- [ ] You demonstrate the real working website.
- [ ] You explain at least one technical decision.
- [ ] You show a genuine AI mistake and correction.
- [ ] The video is no longer than 10 minutes.

**One important tip\:** They are evaluating whether you understand what you built, not just whether you can make a beautiful website. Be confident, demonstrate the actual functionality, and explain why you made your technical decisions.

![Wondershare DemoCreator ALL-IN-ONE Demo Video Toolkit: Perpetual License (For Windows) | StackSocial](https://images.openai.com/static-rsc-4/hFanuNUUzNfxb-XNO7fnMO03KQQ1rlCewN0Rocy1GpKRSMiSF-ekwblNB6UvsB1uLja3syJKDLWX-5EWVVbWzuHD3dVTeXY0Ig53w-RAhtQ0vYxMjfF8I2f65dJI-2JNAcCBROrPu8d4N5OEFT9LrJgshh6oNVp1LQCIO-o43fysEMuSpf_xfzcgThC0gdTJ?purpose=fullsize)

![Trouve-ton-siret.com · SIRET, SIREN et TVA à partir d'un nom, dans les deux sens](https://images.openai.com/static-rsc-4/494OMZyvpUku9vzt2Sh1GOklh3bX4-tqzFKogiklinqB-tnTv3om43DibHGaWRtz7yPv4e-5G7iDI6clhpRQEBq9HWtTt17CxE0Ad76HYxqD6OhvAWtTE1Nr-Znva8oCyCs65qZOTIBX4omKnp5VK6hTPkjclVJ2OqWn6FDBUZmPFfbH5Qbxze4bnKHLi5l4?purpose=fullsize)

![The Company Check | Empower Your Business with Data-Driven Insights](https://images.openai.com/static-rsc-4/1Z_KpzKIkdX862RcK88Z0DZ-HTx0aFC2UEd50XEaA2l-QZYwZa3AtPw6nfew4kMUnUkxhqIR6T6LmkUGtCYFWJk5DpISsem-P8ib7CcCamYEyCsFYDjwCEJ3Id85-2_4vmGyk2I_cmNCaScWuGBOdcJp_etn6f9SEczDQyR3HcKaGyWZK_QuX71QB-4D5btx?purpose=fullsize)

![CompanyChat](https://images.openai.com/static-rsc-4/tBmYfWTyR0QnzJFTyF7M6-KcjQVq1b2C2CwoxljKL1AP4lu6Yup1x47pqzIutnU1IH--zQ-jaN18NwS8ilL5Ru9Swp7oj1qg_Kqb9-yw0t94ZotVAqaBT4VXDeOnUVf6XCZLeM0hAhvzhx790piGsVl6ssqKkQ0s198qYcWfL_33iCvFLMDmyhHp-sl9WXM6?purpose=fullsize)

![AnadaTech — Smart Fintech Infrastructure](https://images.openai.com/static-rsc-4/DAzqo9blGolG9VaY-MzwXz8B-vCYAvi8YkhFY19rSIbx_ocd0pdGih7kcp8P8StBxapNt9upIG34nLWA2Bp7Y11SEuLIya6-gtk7YuCTqYIu8-iD0GZzQBt-nbo_stb8HOX_n-5_gx1yUx-TN7uS0sF21OmbIuxF_axXJHlt6ZUjpanos_i3voOV2RPGSLj2?purpose=fullsize)

![OBS Screen Recording \[Full Guide\]](https://images.openai.com/static-rsc-4/vyAw2Vfn-M8Vrbcb9fMW13sydTx6r_1l-qJCEzSsEpLUuml-Fs81-scTynhGPj6FGMnb8l1EfYWf5N3pC6HQtJz7TZ_BHl0R8EzwnveD4DVH-HyF_2ZS1Ey-9t1Ho0m490Z4H6GxqUCO1xAe6lPBw8qT0aWRVtGJssPfbNOM2VkauRcgLT5pwwJn2_IE3mRJ?purpose=fullsize)

![OBS Recording Instructions | se-course-materials-2024-01spring](https://images.openai.com/static-rsc-4/CCidYN8tzaKV1sUEc8qlZGlv7fybXBvoTTtA9mHbFIR5e-cJURiB6B5mTgn-W5MizL3GE_dRakjveX_z8tgwkxsAkJ7BijrjHRiRrULfi94t6bCqEFRPTECSmlzU597TzzZ_-vZXwiu9wKto5FGZ-H4uPrqSaGNFzBawhq6gVNNen7xDW5v7DcAMhcdH_0A5?purpose=fullsize)

---

# you asked

message time: 2026-12-26 23:59:11

How to, like, how I can see my, record my face and also record the screen on the same, at the same time?

---

# chatgpt response

You can do this easily using **OBS Studio**\. It records your screen and webcam simultaneously, with your face appearing in a small box in the corner while you demonstrate CINOVA.

## Step-by-step setup

**1\. Install OBS Studio**

Download it from [obsproject.com](https://obsproject.com/)\.

Open OBS after installation.

---

**2\. Add your screen**

Under **Sources**, click `+` → **Display Capture** → OK.

Your desktop should now appear in OBS.

---

**3\. Add your face**

Click Sources `+` → **Video Capture Device** → Create New → select your webcam → OK.

Your face will appear over your screen.

---

**4\. Position your webcam**

Click the webcam preview and drag it to a corner.

Drag its red corners to resize it. Keep it small enough that it doesn't cover CINOVA.

---

**5\. Check your microphone**

Speak and check that the Mic/Aux audio meter moves. Make sure your microphone isn't muted.

---

**6\. Start recording**

Click **Start Recording**\. Demonstrate your website while talking naturally.

When finished, click **Stop Recording**\.

## What your final recording should look like
Your screen should occupy most of the video, and your face should be visible in a small corner throughout.

## My recommended OBS settings

- Resolution: 1920 × 1080 (if supported).
- Frame rate: 30 FPS.
- Recording format: MKV (you can remux to MP4 inside OBS).
- Audio: Your microphone.
- Webcam: 720p or higher if available.

**One important thing\:** Make a 20-second test recording first. Play it back and check that both your face and screen are visible and your voice is audible.

You don't need a separate face video and screen video. OBS combines them into one recording automatically.

![Transformez votre écran en vidéos de haute qualité avec l'enregistrement OBS](https://images.openai.com/static-rsc-4/sZg1vpvRotQFJVdDptWjCO90DcsdZCHzosgxFXXo_pgQ6ljcnC1M_T1eIziugoTYynSbwNdSHLnaFrBtCOLCCk_EC49MGk5YcNWtJY1zPNeS8JUp-rgmi99L_RHnbE8aEl_YV3RKyEF8KmTCs2LDq_Dq2cqP9wyozlIY2R75ehSExh3WrVSczU_t2U1kvE9s?purpose=fullsize)

![](https://images.openai.com/static-rsc-4/7N0cmzHoKxIiQygcLYyyJMCLIUhrBh1WrIAhm0Sf29hTisZxSELK-sSiNVrXzh38oWVLO8fXO01Sa1TNni8jgwmh8YIvAdcJujxHXHUJQXGgTMbwXNPogIil6zeh2Kb0zXRjQ23Vlq0cwCZ8zwi5qgX59xdnGvKMIW3EQ0L-Dccc23uYcCsjXpwvxe_X_F3X?purpose=fullsize)

![How to Set Up OBS Virtual Camera on Windows and Mac - Guiding Tech](https://images.openai.com/static-rsc-4/GzC780jvi_z0etFbypa6bzfq6RmSA4_YJOMisrDqoVbRIOoICSE6CPXAGXWOd1isZg8-xmLMjtqMJ7Yp_o5kYOZsPsJxUGGTfs3XtYjiISnxPN9mop3pQMt7oM7lAzfQIPp5t_vHFxg8MRNsCU7Q2ndV5KRluaPeQHiTWkkXuKrXrOkSRRMw5Z-eK-GVh1uZ?purpose=fullsize)

![What’s the Best Screen Recorder for Mac?](https://images.openai.com/static-rsc-4/vqu8C0TUSHdNeFcUxJ1VPgTc39bU4jjjI5TSvxKm35C5pkkTaEtxR6OcLwlNVEtSxZHaDZIJ5qYzzkS614P9F_5n3k_czzmI6A4mvpxzEQ3vNwMkO4IdvX3K9KgdZLf0YTKndugDKKkQ7SAL8IfS9P_50OEC-hIlatniCucSepfSkNqU58NBVmPMPpCvP6CN?purpose=fullsize)

![How to Record Desktop Audio with OBS? Easy Steps Here](https://images.openai.com/static-rsc-4/f0hNJtz8NOvzCDQd4AByOQlKBzdUua3VzRgexiZaIdOYknNvdBI05U-RaM7Jma_rczTRaEW0TkvNQLilNEXVeWb9NI4fxmby5whvK5DznWW3R-ZHmBif5SXL3GITGKCimoDzFuAMj31Q-tqG6xbzX41mHjvKXOPdg2J9fy-oexc8MzjXZ4wzJnufNTG9-DEK?purpose=fullsize)

![How to Record Fortnite on PC/Mobile (2024 Guide)](https://images.openai.com/static-rsc-4/BMCKonT8Rjach99Yd4BitWDUTJlgCl0iMl74tWVOWIydfn9klGmMKu0zDh83nMLh6OuYmApz3EB5THVu6PE5dii-OztoPvWW9OzJJ9ZPfuTxhD5XfD6X_ElmNvPsfDC34rtnKvWLCWmzUeksmaEhTw0Ql3Up5aZqnFMoD2Hc-aZqMp4rq6hMgqv17TfgLO3p?purpose=fullsize)

![Web Recorder | Tella](https://images.openai.com/static-rsc-4/I2embvapX1_C15gT8mtdct8yL2EU-tfyIG465Z3HpqKem8xCijjQskZiYtNoryeMcfxnuT5Fh9V7gMYdwnclgxiMe_0qNsn-zUC1Eiw3wRB4rOBGfLSMHSIC4fCUA8QtvdhaqQP4rASa-7ZoDSFbzBUbgg55ivfTF0F8pl2J1v7B7vVlPqjwulYtZwZhpXEB?purpose=fullsize)

---
Powered by [AI Exporter](https://saveai.net)