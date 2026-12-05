import type { CaseInput } from "@/schemas/case";

const belladonnaManor: CaseInput = {
  id: "belladonna-manor",
  version: 1,
  title: "The Last Toast at Belladonna Manor",
  subtitle: "A midsummer engagement party and one silver goblet",
  hook: "The host raises his silver goblet to the happy couple — and never rises again.",
  description:
    "Lanterns, a string quartet and lily of the valley on every table. Somebody at Sir Reginald's party knows far more than they should.",
  location: "Belladonna Manor, Wiltshire",
  setting: "A country-house garden party, midsummer 1954",
  cover: "velvet",
  difficulty: "intermediate",
  minutes: 13,
  mood: "glamorous",
  categories: ["party", "classic"],
  themes: ["guilty knowledge", "photographs", "business betrayal"],
  contentNotes: ["A death by poisoning, described without detail"],
  addedAt: "2026-12-05",
  featured: true,
  briefing: {
    time: "Midsummer's Eve 1954, 20:05",
    place: "The terrace, Belladonna Manor",
    scenes: [
      "Lanterns glow along the terrace of Belladonna Manor as a string quartet tunes up.",
      "Sir Reginald Ashby rises with his silver goblet to toast his daughter's engagement.",
      "He drinks, smiles, sits — and does not rise again.",
    ],
    victim: {
      name: "Sir Reginald Ashby",
      description: "Sixty-four, founder of Ashby & Vale Instruments. A generous host and an exacting businessman.",
    },
    incident:
      "The family doctor recognised a plant poison and telephoned the inspector. The gates are closed. Four people close to Sir Reginald had reason — and one of them had the chance.",
  },
  roles: {
    p1: "You hold the testimony: the inspector's notes, telephone messages and what each guest says. Describe it all — your partner holds the photographs and laboratory work that test every word.",
    p2: "You hold the forensic file: laboratory results, objects from the garden and the photographer's film roll. Describe what you see — your partner holds the statements it can confirm or break.",
  },
  suspects: [
    {
      id: "s1", name: "Margot Ashby", occupation: "Hostess and keen gardener",
      relation: "Sir Reginald's wife of twenty years.",
      bio: "Gracious, green-fingered and fiercely proud of her lily-of-the-valley beds.",
      alibi: "Greeting guests on the terrace from half past seven.",
      motive: "She inherits the manor.",
    },
    {
      id: "s2", name: "Julian Ashby", occupation: "Pianist",
      relation: "Sir Reginald's nephew and heir to the title.",
      bio: "Charming, talented and permanently short of money.",
      alibi: "Playing the piano in the drawing room from half past seven until after the toast.",
      motive: "Deep gambling debts that his uncle refused to pay.",
    },
    {
      id: "s3", name: "Agnes Pell", occupation: "Housekeeper",
      relation: "Has kept house at Belladonna for twenty-two years.",
      bio: "Brisk, devoted and nursing a bandaged wrist after a fall on Tuesday.",
      alibi: "In the pantry and kitchen preparing the toast and the cake.",
      motive: "Told last week that she would be retired.",
    },
    {
      id: "s4", name: "Rupert Vale", occupation: "Business partner",
      relation: "Co-owner of Ashby & Vale Instruments for fifteen years.",
      bio: "Polished, affable, the life of every party.",
      alibi: "On the terrace with the guests all evening; says he never went inside.",
      motive: "None known — the firm had just had a record year.",
    },
  ],
  evidence: [
    {
      id: "e1", round: 1, visibility: "shared", kind: "photo",
      title: "The terrace table", location: "Head of the terrace table",
      summary: "Sir Reginald's chair, his silver goblet and twenty champagne flutes.",
      detail: "The silver toasting goblet stands at Sir Reginald's place, a little champagne left in it. Twenty flutes are scattered down the table. A vase of lily of the valley sits at every setting — within anyone's reach.",
    },
    {
      id: "e2", round: 1, visibility: "p2", kind: "report", essential: true,
      title: "Laboratory report", location: "County laboratory",
      summary: "Lily-of-the-valley extract — in one vessel only.",
      detail: "Lily-of-the-valley extract was found in the silver goblet. The champagne bottle and all twenty flutes are clean. The extract was added to the goblet itself, not the wine.",
    },
    {
      id: "e3", round: 1, visibility: "p1", kind: "transcript",
      title: "Inspector's first notes", location: "Pantry",
      summary: "Agnes set the goblet on the toast tray at 19:40.",
      detail: "“Housekeeper polished the silver goblet and placed it on the toast tray at 19:40. Right wrist bandaged — cannot lift the loaded tray. Tray reached the terrace shortly before 20:00. Carrier not yet identified.”",
    },
    {
      id: "e4", round: 1, visibility: "p2", kind: "object",
      title: "Gardening gloves", location: "Potting shed",
      summary: "Margot's gloves, stained green, lily leaves inside.",
      detail: "A pair of gauntlet gloves embroidered “M.A.”, stained green at the fingertips. Three crushed lily-of-the-valley leaves are caught inside the left cuff.",
    },
    {
      id: "e5", round: 2, visibility: "p2", kind: "photo", essential: true,
      title: "Photograph, frame 14", location: "Party photographer's roll",
      summary: "A guest carries the toast tray out through the French windows.",
      detail: "Frame 14, stamped 19:56: Rupert Vale steps out of the French windows from the pantry corridor, carrying the toast tray. The silver goblet is clearly visible on it.",
    },
    {
      id: "e6", round: 2, visibility: "p1", kind: "transcript", essential: true,
      title: "Telephone message", location: "Hall telephone pad",
      summary: "A message for Sir Reginald from Hallam & Co.",
      detail: "Taken by Agnes, 18:30: “Hallam & Co. confirm their purchase of patent 4471 from Ashby & Vale on 12 March, and assume both partners approved. Please call Monday.”",
    },
    {
      id: "e7", round: 2, visibility: "p2", kind: "ticket",
      title: "Pawnbroker's ticket", location: "Julian's coat pocket",
      summary: "Julian pawned his gold watch on Monday.",
      detail: "“One gold pocket watch, engraved J.A. — £30 lent — redeem within 30 days.” Dated Monday.",
    },
    {
      id: "e8", round: 2, visibility: "discussion", kind: "letter",
      title: "The rejoined ledger page", location: "Both halves, pieced together",
      summary: "Patent 4471 was sold by one partner alone.",
      detail: "“Patent 4471, precision barometer — sold to Hallam & Co., 12 March, £4,000. Signed for the firm: R. Vale. Partner R. Ashby not consulted. Funds to private account.”",
    },
    {
      id: "e9", round: 3, visibility: "p2", kind: "report", essential: true,
      title: "Inspector's memo", location: "Inspector's case file",
      summary: "What the guests were — and weren't — told.",
      detail: "“Which vessel held the poison has NOT been disclosed to any guest. Officers have told guests only that ‘something in his drink’ was involved.”",
    },
    {
      id: "e10", round: 3, visibility: "p1", kind: "letter",
      title: "Agnes's retirement letter", location: "Sir Reginald's desk",
      summary: "Agnes was to retire on full pay.",
      detail: "“Dear Agnes — after twenty-two years, you shall retire at Michaelmas on your full salary, with the gatehouse cottage for life. With my deepest thanks, R.A.”",
    },
  ],
  interviews: [
    {
      id: "i1", suspectId: "s1", round: 1, visibility: "shared",
      lines: [
        { who: "a", text: "I cut the lily of the valley for the tables at five. Reginald adored them. I wore my gloves — they're poisonous, you know.", time: "17:00" },
        { who: "q", text: "And after that?" },
        { who: "a", text: "On the terrace greeting guests from half past seven. The photographer took my picture by the fountain twice." },
      ],
    },
    {
      id: "i2", suspectId: "s3", round: 1, visibility: "p1",
      lines: [
        { who: "a", text: "I polished the goblet and set it on the tray at twenty to eight. Nobody drinks from it but Sir Reginald.", time: "19:40" },
        { who: "q", text: "Who carried the tray out?" },
        { who: "a", text: "Not me, with this wrist. I left it on the pantry table at ten to eight and went for the cake. When I came back it had gone out — one of the gentlemen, I suppose.", time: "19:50" },
      ],
    },
    {
      id: "i3", suspectId: "s2", round: 2, visibility: "shared",
      lines: [
        { who: "a", text: "Uncle and I argued about money in the library at seven. He refused me — again.", time: "19:00" },
        { who: "q", text: "Where were you at the toast?" },
        { who: "a", text: "At the piano, from half past seven until well after. Forty people heard me murder Chopin." },
      ],
    },
    {
      id: "i4", suspectId: "s4", round: 2, visibility: "p1",
      lines: [
        { who: "a", text: "I was on the terrace from half past seven. Never set foot in the house all evening.", time: "19:30", flag: true },
        { who: "q", text: "How was business between you?" },
        { who: "a", text: "Splendid. Our best year yet. Reggie was like a brother." },
      ],
    },
    {
      id: "i5", suspectId: "s4", round: 3, visibility: "p1",
      lines: [
        { who: "q", text: "Any idea how this could have happened?" },
        { who: "a", text: "Whoever put the stuff in his silver goblet knew he always drank from it. Monstrous.", flag: true },
        { who: "q", text: "Did you hear about any patent sale?" },
        { who: "a", text: "Patents? Reggie handled the paperwork. I only shake hands." },
      ],
    },
    {
      id: "i6", suspectId: "s1", round: 3, visibility: "shared",
      lines: [
        { who: "q", text: "What have the police told the guests?" },
        { who: "a", text: "Only that it was something in his drink. The inspector wouldn't say a word more." },
      ],
    },
  ],
  timeline: [
    { id: "t1", round: 1, visibility: "shared", at: "17:00", text: "Margot cuts lily of the valley for the terrace tables.", kind: "claim" },
    { id: "t2", round: 2, visibility: "p1", at: "18:30", text: "Agnes takes a telephone message from Hallam & Co.", kind: "confirmed" },
    { id: "t3", round: 2, visibility: "shared", at: "19:00", text: "Julian and Sir Reginald argue about money.", kind: "claim" },
    { id: "t4", round: 2, visibility: "p2", at: "19:20", text: "Frame 9: Sir Reginald and Rupert talk tensely by the fountain.", kind: "confirmed" },
    { id: "t5", round: 2, visibility: "p1", at: "19:30", text: "Rupert says he joins the terrace and never goes inside.", kind: "claim" },
    { id: "t6", round: 1, visibility: "p1", at: "19:40", text: "Agnes sets the polished goblet on the toast tray.", kind: "confirmed" },
    { id: "t7", round: 2, visibility: "p1", at: "19:56", showTime: false, text: "The toast tray goes out to the terrace, carried by “one of the gentlemen”.", kind: "estimate", pair: "m1" },
    { id: "t8", round: 2, visibility: "p2", at: "19:56", text: "Frame 14: a guest carries the toast tray through the French windows.", kind: "confirmed", pair: "m1" },
    { id: "t9", round: 1, visibility: "shared", at: "20:00", text: "The toast: Sir Reginald drinks from his silver goblet.", kind: "confirmed" },
    { id: "t10", round: 1, visibility: "shared", at: "20:05", text: "Sir Reginald slumps quietly in his chair.", kind: "confirmed" },
  ],
  merges: [{ pair: "m1", text: "Rupert Vale carries the toast tray — silver goblet and all — out of the pantry corridor.", kind: "confirmed" }],
  contradictions: [
    { interviewId: "i4", evidenceIds: ["e5"], explanation: "Rupert swore he never went inside, but frame 14 shows him carrying the tray out of the pantry corridor at 19:56." },
    { interviewId: "i5", evidenceIds: ["e2", "e9"], explanation: "Rupert named the silver goblet, though guests were told only “something in his drink”." },
  ],
  redHerrings: [
    { target: "s1", why: "Margot's gloves hold lily leaves because she cut the flowers at five — and the vases sat on every table. The poison was added to the goblet on the tray, and she was photographed by the fountain all the while." },
    { target: "s2", why: "Julian's debts and pawn ticket give him a motive, but forty guests heard him at the piano from 19:30 until after the toast." },
    { target: "s3", why: "Agnes held the goblet first, but she was to retire on full pay with a cottage — and her wrist kept her from carrying the tray." },
  ],
  challenges: [
    {
      type: "explain", round: 1, explainer: "p2", evidenceId: "e2",
      question: "Your partner described the laboratory report. What does it tell you?",
      options: [
        { id: "a1", text: "The whole party's champagne was poisoned" },
        { id: "a2", text: "The poison went into his goblet itself, after the wine was poured" },
        { id: "a3", text: "He was poisoned at dinner, hours earlier" },
        { id: "a4", text: "It was a natural heart attack" },
      ],
      answer: "a2",
      explanation: "Only the goblet held the extract. Whoever did it had to reach that goblet between the pantry and the toast.",
    },
    { type: "secret-pick", round: 1, prompt: "Secretly choose the person you find most suspicious so far." },
    {
      type: "split-puzzle", round: 2, title: "The torn ledger page",
      prompt: "A page torn from the firm's ledger was found in two places. Each of you holds one half — read it aloud exactly.",
      p1Text: "PATENT NO. 4471 — PRECISION BAROMETER — SOLD TO HALLAM & CO. — 12 MARCH — £4,000",
      p2Text: "SIGNED FOR THE FIRM: R. VALE — PARTNER R. ASHBY NOT CONSULTED — FUNDS TO PRIVATE ACCOUNT",
      question: "What does the rejoined page reveal?",
      options: [
        { id: "o1", text: "Sir Reginald sold the patent behind his partner's back" },
        { id: "o2", text: "Rupert secretly sold the firm's patent and kept the money" },
        { id: "o3", text: "Julian forged a sale to pay his debts" },
        { id: "o4", text: "The firm was going bankrupt" },
      ],
      answer: "o2",
      explanation: "Rupert signed alone and paid the money into a private account. Hallam's telephone call meant Sir Reginald was about to find out.",
      unlocks: ["e8"],
    },
    { type: "defend", round: 3, p1Defends: "s1", p2Defends: "s2", seconds: 30 },
  ],
  hints: [
    "Ask who could reach the goblet between the pantry and the terrace — then test every alibi against the party photographs.",
    "The laboratory found poison only in the goblet. Did anyone mention the goblet before the police told the guests anything?",
    "Frame 14 shows who carried the tray. That same person spoke about the silver goblet, though guests heard only “something in his drink”.",
  ],
  accusation: {
    motives: [
      { id: "m1", text: "To inherit the manor" },
      { id: "m2", text: "To hide his secret sale of the firm's patent" },
      { id: "m3", text: "To escape gambling debts" },
      { id: "m4", text: "Bitterness at being retired" },
    ],
    methods: [
      { id: "x1", text: "Lily-of-the-valley extract in the silver goblet, while carrying the toast tray" },
      { id: "x2", text: "Poison in the champagne bottle" },
      { id: "x3", text: "A poisoned dish at dinner" },
      { id: "x4", text: "His heart pills swapped for something else" },
    ],
    evidence: ["e1", "e2", "e4", "e5", "e6", "e7", "e8", "e9"],
  },
  solution: { culprit: "s4", motive: "m2", method: "x1", evidence: "e5", alsoAccept: ["e9"] },
  reveal: {
    culprit: "Rupert Vale, Sir Reginald's business partner and “brother”.",
    motive: "Rupert had secretly sold the firm's barometer patent to Hallam & Co. and pocketed £4,000. Hallam's 18:30 telephone message meant Sir Reginald would know everything by Monday.",
    method: "When Agnes left the toast tray in the pantry at 19:50, Rupert slipped in through the French windows, stirred lily-of-the-valley extract into the goblet only Sir Reginald used, and carried the tray out himself — straight into frame 14.",
    contradiction: "Rupert swore he never set foot in the house, yet frame 14 shows him carrying the tray out at 19:56 — and he knew the poison was in the silver goblet when guests had only been told “something in his drink”.",
    clues: [
      { evidenceId: "e5", text: "Frame 14 puts Rupert inside the house with the tray at 19:56." },
      { evidenceId: "e2", text: "Only the goblet held poison, so it was added between pantry and toast." },
      { evidenceId: "e9", text: "No guest was told which vessel held the poison — Rupert's remark was guilty knowledge." },
      { evidenceId: "e6", text: "Hallam's message was about to expose the patent sale." },
      { evidenceId: "e8", text: "The ledger page shows Rupert signed the sale alone." },
      { evidenceId: "e3", text: "Agnes could not carry the tray, so someone else took it out." },
    ],
  },
  corrective: "The photographer's assistant recalls one guest stepping out of the French windows with the toast tray just before eight — and it wasn't anyone from the family.",
};

export default belladonnaManor;
