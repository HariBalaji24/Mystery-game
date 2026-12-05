import type { CaseInput } from "@/schemas/case";

const finalCurtain: CaseInput = {
  id: "final-curtain",
  version: 1,
  title: "Murder Behind the Final Curtain",
  subtitle: "Closing night, a cue sheet and fourteen missing minutes",
  hook: "The impresario always napped through Act 3. On closing night, he never woke.",
  description:
    "Greatcoats, greasepaint and forty-seven cues. Somebody slipped away from the stage for exactly as long as it took.",
  location: "The Lyric Theatre, London",
  setting: "A West End playhouse on closing night, 1949",
  cover: "stage",
  difficulty: "advanced",
  minutes: 15,
  mood: "suspenseful",
  categories: ["arts", "classic"],
  themes: ["timing", "costumes", "alibis"],
  contentNotes: ["A death by gas, described without detail"],
  addedAt: "2026-12-05",
  featured: false,
  briefing: {
    time: "Closing night, 22:20",
    place: "The impresario's office, the Lyric Theatre",
    scenes: [
      "The final curtain falls on closing night at the Lyric to thunderous applause.",
      "Upstairs, the impresario's office door stands closed. Behind it, a gas fire hisses — unlit.",
      "Maximilian Ward sits in his armchair as if dozing through one more performance.",
    ],
    victim: {
      name: "Maximilian Ward",
      description: "Fifty-eight, impresario of the Lyric for thirty years. Shrewd, sentimental and famously fond of an Act 3 nap.",
    },
    incident:
      "The stage manager found Ward at 22:20 when he went up with the takings. The gas tap was open, the fire unlit, the vent above the door stuffed shut. No accident did that.",
  },
  roles: {
    p1: "You hold the people: phone calls, the stage-door keeper, the costume plot and what each actor claims. Describe them — your partner holds the theatre's paperwork and the physical traces.",
    p2: "You hold the theatre: the gas meter, the lock, the cue sheet and what was left at the scene. Describe it exactly — your partner knows who was who.",
  },
  suspects: [
    {
      id: "s1", name: "Celeste Fontaine", occupation: "Leading lady",
      relation: "Star of the play; quarrelled with Ward over top billing.",
      bio: "Dazzling, dramatic and never far from a mirror.",
      alibi: "On stage for Act 3, apart from a quick costume change.",
      motive: "Ward meant to give top billing to a newcomer.",
    },
    {
      id: "s2", name: "Harry Lomax", occupation: "Stage manager",
      relation: "Runs every performance from the prompt corner.",
      bio: "Calm, meticulous, a stopwatch on a string round his neck.",
      alibi: "Calling cues from the prompt corner all evening.",
      motive: "Ward cut his wages last month.",
    },
    {
      id: "s3", name: "Rosa Kemp", occupation: "Wardrobe mistress",
      relation: "Keeps the only spare key to Ward's office.",
      bio: "Sharp-eyed, pins in her mouth, knows every stitch in the building.",
      alibi: "Fitting hems in wardrobe with two dressers during Act 3.",
      motive: "Ward accused her of overspending the costume budget.",
    },
    {
      id: "s4", name: "Desmond Price", occupation: "Leading man",
      relation: "Ward's star for ten seasons and friend for thirty years.",
      bio: "Silver-haired, beloved by audiences, generous with autographs.",
      alibi: "On stage for the whole of Act 3.",
      motive: "None known — he and Ward were old friends.",
    },
  ],
  evidence: [
    {
      id: "e1", round: 1, visibility: "shared", kind: "photo",
      title: "Ward's office", location: "Top of the iron stair",
      summary: "An unlit gas fire, a sealed window and a blocked vent.",
      detail: "Ward in his armchair, a blanket over his knees. The gas tap is fully open but the fire was never lit. The window is painted shut, and the vent above the door is stuffed with a rolled-up programme.",
    },
    {
      id: "e2", round: 1, visibility: "p2", kind: "object", essential: true,
      title: "Gas coin meter", location: "Under the office window",
      summary: "The meter had just run dry when Ward was found.",
      detail: "The meter's card reads: “One shilling — approximately 35 minutes of gas.” It had just run dry when Ward was found at 22:20, and only one coin had been fed in tonight.",
    },
    {
      id: "e3", round: 1, visibility: "p1", kind: "transcript", essential: true,
      title: "The lawyer's call", location: "Telephone, by statement",
      summary: "Ward was alive and chatting until 21:38.",
      detail: "Ward's lawyer: “I spoke with Max until 21:38. Tired but cheerful. He said he'd nap through Act 3 as always — he'd seen the play forty times.”",
    },
    {
      id: "e4", round: 1, visibility: "p2", kind: "report",
      title: "Office door", location: "Office door and lock",
      summary: "Closed, not locked. Nothing forced.",
      detail: "The lock shows no scratches or forcing. The door was simply pulled shut — never locked. Rosa Kemp's spare key is still on her ring, coated in the same dust as the others.",
    },
    {
      id: "e5", round: 2, visibility: "p2", kind: "report", essential: true,
      title: "Act 3 cue sheet", location: "Prompt corner",
      summary: "Every entrance and exit of Act 3, by character.",
      detail: "Cue 41, 21:42 — Captain Marlow exits for the offstage duel. Cue 47, 21:56 — Captain Marlow re-enters. Lady Ashcombe on stage throughout, except a quick change 22:02–22:05. Six Soldiers on stage 21:30–22:10. Every cue called by the prompter.",
    },
    {
      id: "e6", round: 2, visibility: "p1", kind: "transcript", essential: true,
      title: "Stage-door keeper", location: "Stage-door window",
      summary: "Someone in a greatcoat hurried up the iron stair.",
      detail: "“About quarter to ten someone in an army greatcoat hurried up the iron stair to the offices, collar up. Couldn't say who — Act 3 is all greatcoats.”",
    },
    {
      id: "e7", round: 2, visibility: "p1", kind: "letter", essential: true,
      title: "Hollywood telegram", location: "Ward's desk",
      summary: "A film star will lead the company next season.",
      detail: "“DELIGHTED CONFIRM GRANT ELLISON WILL LEAD YOUR COMPANY NEXT SEASON STOP CONTRACT FOLLOWS.” In Ward's pencil underneath: “Tell D. gently — after the show.”",
    },
    {
      id: "e8", round: 3, visibility: "p2", kind: "object", essential: true,
      title: "Brass button", location: "Floor beneath the gas tap",
      summary: "A brass button stamped with a crown, thread still attached.",
      detail: "A brass button stamped with a small crown, torn off with its thread. It was lying directly beneath the open gas tap.",
    },
    {
      id: "e9", round: 3, visibility: "p1", kind: "report", essential: true,
      title: "Costume plot", location: "Wardrobe noticeboard",
      summary: "Who wears which coat in Act 3.",
      detail: "Captain Marlow — Desmond Price: officer's greatcoat, crowned brass buttons. Lady Ashcombe — Celeste Fontaine: grey travelling gown. Soldiers — six extras: greatcoats, plain brass buttons.",
    },
    {
      id: "e10", round: 2, visibility: "discussion", kind: "map",
      title: "Routes and times", location: "Both halves, compared",
      summary: "Only one character could reach the office and return unseen.",
      detail: "The iron stair takes two minutes each way. Only Captain Marlow was off stage long enough — fourteen minutes, 21:42 to 21:56 — to climb up, spend several minutes in the office and return.",
    },
  ],
  interviews: [
    {
      id: "i1", suspectId: "s1", round: 1, visibility: "shared",
      lines: [
        { who: "a", text: "Max and I fought at the interval about billing. I told him he'd regret it — theatre talk, darling!", time: "21:15" },
        { who: "q", text: "And during Act 3?" },
        { who: "a", text: "On stage from half past nine until curtain, except my quick change. Ask the audience." },
      ],
    },
    {
      id: "i2", suspectId: "s2", round: 1, visibility: "p1",
      lines: [
        { who: "a", text: "I call every cue from the prompt corner. Forty-seven in Act 3 alone — I'd have been missed in seconds." },
        { who: "q", text: "Did Ward usually stay in his office?" },
        { who: "a", text: "Every night. Napped through Act 3. Everyone in the company knew." },
      ],
    },
    {
      id: "i3", suspectId: "s4", round: 2, visibility: "p1",
      lines: [
        { who: "q", text: "Where were you during Act 3?" },
        { who: "a", text: "On stage for the entire third act, Inspector. Twelve hundred people will vouch for me.", flag: true },
        { who: "q", text: "And you and Mr Ward?" },
        { who: "a", text: "Thirty years of friendship. He made me." },
      ],
    },
    {
      id: "i4", suspectId: "s3", round: 2, visibility: "shared",
      lines: [
        { who: "a", text: "Yes, I've the spare key. But from half past nine I was pinning hems in wardrobe with two dressers.", time: "21:30" },
        { who: "a", text: "Max said I'd overspent on costumes. He wasn't wrong, either." },
      ],
    },
    {
      id: "i5", suspectId: "s1", round: 3, visibility: "p1",
      lines: [
        { who: "q", text: "Did anyone go into Ward's office at the interval?" },
        { who: "a", text: "Desmond. I saw him read a telegram on Max's desk. He went white as a sheet.", time: "21:20" },
      ],
    },
    {
      id: "i6", suspectId: "s4", round: 3, visibility: "shared",
      lines: [
        { who: "q", text: "Did you know Mr Ward was replacing you next season?" },
        { who: "a", text: "Replacing me? Nonsense. I've heard nothing of the kind.", flag: true },
        { who: "q", text: "Your costume is missing a button." },
        { who: "a", text: "The duel. Buttons fly off every night." },
      ],
    },
  ],
  timeline: [
    { id: "t1", round: 1, visibility: "shared", at: "21:15", text: "Interval: Celeste and Ward argue about billing.", kind: "confirmed" },
    { id: "t2", round: 3, visibility: "p1", at: "21:20", text: "Desmond reads a telegram on Ward's desk.", kind: "claim" },
    { id: "t3", round: 1, visibility: "shared", at: "21:30", text: "Act 3 begins.", kind: "confirmed" },
    { id: "t4", round: 1, visibility: "p1", at: "21:38", text: "Ward's call with his lawyer ends.", kind: "confirmed" },
    { id: "t5", round: 2, visibility: "p2", at: "21:42", text: "Cue 41: Captain Marlow exits for the offstage duel.", kind: "confirmed" },
    { id: "t6", round: 2, visibility: "p1", at: "21:45", showTime: false, text: "Someone in a greatcoat hurries up the iron stair.", kind: "estimate", pair: "m1" },
    { id: "t7", round: 2, visibility: "p2", at: "21:45", text: "The night's only shilling goes into Ward's gas meter.", kind: "estimate", pair: "m1" },
    { id: "t8", round: 2, visibility: "p2", at: "21:56", text: "Cue 47: Captain Marlow re-enters.", kind: "confirmed" },
    { id: "t9", round: 2, visibility: "p2", at: "22:02", text: "Lady Ashcombe's quick change offstage.", kind: "confirmed" },
    { id: "t10", round: 1, visibility: "shared", at: "22:10", text: "Final curtain.", kind: "confirmed" },
    { id: "t11", round: 1, visibility: "shared", at: "22:20", text: "Harry finds Ward in his office.", kind: "confirmed" },
  ],
  merges: [{ pair: "m1", text: "A figure in a greatcoat climbs to the office as the gas meter's only shilling goes in.", kind: "estimate" }],
  contradictions: [
    { interviewId: "i3", evidenceIds: ["e5", "e9"], explanation: "Desmond says he never left the stage, but his role, Captain Marlow, was off from 21:42 to 21:56." },
    { interviewId: "i6", evidenceIds: ["e7"], explanation: "Desmond denies knowing about his replacement, yet Celeste saw him read the telegram at the interval." },
  ],
  redHerrings: [
    { target: "s1", why: "Celeste threatened Ward at the interval, but she was on stage throughout Act 3 except a three-minute change at 22:02 — after the gas was already on." },
    { target: "s3", why: "Rosa holds the only spare key, but the door was never locked, her key is undisturbed, and two dressers were with her in wardrobe." },
    { target: "s2", why: "Harry's wages were cut, but he called every one of forty-seven cues from the prompt corner." },
  ],
  challenges: [
    {
      type: "explain", round: 1, explainer: "p2", evidenceId: "e2",
      question: "Your partner described the gas meter. When was the gas turned on?",
      options: [
        { id: "a1", text: "Before the interval, around 21:00" },
        { id: "a2", text: "Around 21:45, during Act 3" },
        { id: "a3", text: "After the final curtain" },
        { id: "a4", text: "There's no way to tell" },
      ],
      answer: "a2",
      explanation: "One shilling lasts about 35 minutes and ran out at 22:20 — so it went in around 21:45, just after Ward's call ended at 21:38.",
    },
    { type: "secret-pick", round: 1, prompt: "Secretly choose the person you find most suspicious so far." },
    {
      type: "split-puzzle", round: 2, title: "The stair and the stage",
      prompt: "One of you knows the building, the other knows the running order. Read your half aloud.",
      p1Text: "The iron stair from the stage-left wing to the offices takes two minutes up and two down. From the prompt corner, the only way up passes the stage-door window.",
      p2Text: "Captain Marlow off 21:42–21:56. Lady Ashcombe off 22:02–22:05. Six Soldiers on stage 21:30–22:10. The prompter never leaves.",
      question: "Which character could reach the office around 21:45, stay several minutes and return unseen?",
      options: [
        { id: "o1", text: "Captain Marlow" },
        { id: "o2", text: "Lady Ashcombe" },
        { id: "o3", text: "The prompter" },
        { id: "o4", text: "One of the Soldiers" },
      ],
      answer: "o1",
      explanation: "Only Captain Marlow had a long enough exit — fourteen minutes — that also covered 21:45. Now: who plays the Captain?",
      unlocks: ["e10"],
    },
    { type: "defend", round: 3, p1Defends: "s1", p2Defends: "s3", seconds: 30 },
  ],
  hints: [
    "Work out when the gas was turned on, then ask who was free at that exact moment.",
    "The cue sheet lists characters, not actors. Match each character to the person who plays them.",
    "A crowned brass button lay under the gas tap. Which costume has crowned buttons — and which character was off stage from 21:42 to 21:56?",
  ],
  accusation: {
    motives: [
      { id: "m1", text: "Fury over losing top billing" },
      { id: "m2", text: "Being secretly replaced by a film star next season" },
      { id: "m3", text: "Revenge for cut wages" },
      { id: "m4", text: "Fear of being blamed for the costume budget" },
    ],
    methods: [
      { id: "x1", text: "Opened the unlit gas fire and blocked the vent while he napped" },
      { id: "x2", text: "Poison in his brandy decanter" },
      { id: "x3", text: "A stage weight dropped from the flies" },
      { id: "x4", text: "Locked him in a freezing storeroom" },
    ],
    evidence: ["e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9"],
  },
  solution: { culprit: "s4", motive: "m2", method: "x1", evidence: "e8", alsoAccept: ["e5", "e9"] },
  reveal: {
    culprit: "Desmond Price, Ward's leading man for ten seasons.",
    motive: "At the interval Desmond read the Hollywood telegram on Ward's desk: a film star would lead the company next season. Thirty years of friendship ended in one line.",
    method: "During his fourteen-minute offstage duel, Desmond climbed the iron stair in his captain's greatcoat, found Ward napping as he did every Act 3, fed the meter, opened the unlit gas tap and stuffed a programme into the vent. He was back on stage for cue 47 — minus one crowned button.",
    contradiction: "Desmond insisted he was on stage for the entire third act, but the cue sheet shows his role, Captain Marlow, off stage from 21:42 to 21:56 — exactly when the night's only shilling went into the meter.",
    clues: [
      { evidenceId: "e8", text: "The crowned button beneath the gas tap comes only from the captain's greatcoat." },
      { evidenceId: "e9", text: "The costume plot ties Captain Marlow and his crowned buttons to Desmond." },
      { evidenceId: "e5", text: "The cue sheet gives Captain Marlow fourteen free minutes." },
      { evidenceId: "e2", text: "The meter puts the gas on at about 21:45." },
      { evidenceId: "e7", text: "The telegram gave Desmond his motive." },
      { evidenceId: "e6", text: "The stage-door keeper saw a greatcoat on the stair at about 21:45." },
    ],
  },
  corrective: "A dresser remembers the Captain coming off for the duel at 21:42 — and not being seen in the wings again until his re-entrance cue.",
};

export default finalCurtain;
