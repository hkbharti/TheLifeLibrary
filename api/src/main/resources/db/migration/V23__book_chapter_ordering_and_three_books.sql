-- V23:
-- 1. Add deterministic chapter_order column to book_chapter and backfill existing chapters
--    so all Chapter/Part/Night summaries always render strictly in sequence (1, 2, 3...).
-- 2. Add 3 completed books with complete structured overviews (sequential chapters,
--    important quotes, life implementation playbooks, and key words & meanings):
--    - Surrounded by Idiots (Thomas Erikson)
--    - The Courage to Be Disliked (Ichiro Kishimi & Fumitake Koga)
--    - Power of Ignored Skills (Manoj Tripathi)

ALTER TABLE book_chapter
    ADD COLUMN IF NOT EXISTS chapter_order integer NOT NULL DEFAULT 0;

-- Backfill sequential chapter_order for all existing chapters (including V22 books)
UPDATE book_chapter
SET chapter_order = CASE
    WHEN title ~ '^(Ch\.|Chapter|Part|Night|Item)\s*[0-9]+' THEN
        (regexp_match(title, '^(?:Ch\.|Chapter|Part|Night|Item)\s*([0-9]+)'))[1]::integer
    ELSE id::integer
END
WHERE chapter_order = 0;

CREATE INDEX IF NOT EXISTS book_chapter_book_order_idx
    ON book_chapter (book_id, chapter_order ASC, id ASC);

-- ============================================================================
-- 1. SURROUNDED BY IDIOTS — Thomas Erikson
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'surrounded-by-idiots',
    'Surrounded by Idiots: The Four Types of Human Behavior and How to Effectively Communicate with Each in Business (and in Life)',
    'Thomas Erikson',
    'Self-Help & Psychology',
    'Completed',
    304,
    304,
    5,
    '#EC4899',
    'People who seem irrational are rarely idiots—they simply operate from a different behavioral color (Red, Yellow, Green, or Blue); adapting your communication style to their language eliminates conflict and unlocks influence.',
    'Communication happens on the listener''s terms. Everything you say to a person is filtered through their frame of reference, biases, and preconceptions.',
    CURRENT_DATE,
    $json$[
      {"quote":"Communication happens on the listener's terms. Everything you say to a person is filtered through their frame of reference, biases, and preconceptions.","context":"Core thesis — it does not matter how clear you think you were; what matters is how the other person received it."},
      {"quote":"The people you think are idiots are usually just people who behave, decide, and communicate differently than you do.","context":"Opening reframing — replacing judgment with behavioral curiosity instantly improves leadership and relationships."},
      {"quote":"Reds want results fast, Yellows want inspiration and connection, Greens want stability and harmony, and Blues want accuracy and proof.","context":"The DISA four-color shorthand — tailor your opening 30 seconds to what the listener values most."},
      {"quote":"You cannot change someone else's core personality, but you can always adapt your own behavior to bring out the best in them.","context":"Behavioral flexibility — the person with the highest adaptability holds the most influence in any room."},
      {"quote":"Most people are not a single pure color—roughly 80% of us are a blend of two colors, and context determines which traits surface.","context":"Avoiding stereotypes — use the four colors as a compass for empathy, never as a rigid box."},
      {"quote":"When delivering tough feedback, Reds need direct facts, Yellows need warmth plus clear boundaries, Greens need reassurance of the relationship, and Blues need specific data.","context":"Tailored feedback — one-size-fits-all criticism backfires on three out of four personality types."},
      {"quote":"Under extreme stress, every color's greatest strength turns into its blind spot: Reds turn controlling, Yellows turn chaotic, Greens turn passive-aggressive, and Blues turn paralyzed.","context":"Stress dynamics — recognizing stress triggers lets you de-escalate before relationships fracture."},
      {"quote":"A high-performing team needs all four colors: Reds to drive decisions, Yellows to spark creativity, Greens to sustain teamwork, and Blues to guarantee quality.","context":"Team design — diversity of behavioral styles beats a room full of clones."}
    ]$json$,
    $json$[
      {"step":"01","title":"Identify Your Own Default Color Blend","action":"Map which 1–2 colors dominate your natural work and stress habits (Red = Driver, Yellow = Inspirer, Green = Supporter, Blue = Analyst) so you recognize your own blind spots first.","cadence":"One-Time Audit"},
      {"step":"02","title":"Pitch to Reds With Bottom-Line First","action":"When speaking with a Red colleague or manager, skip long backstories—lead with the goal, options, speed, and measurable outcome in bullet points.","cadence":"At Work / Meetings"},
      {"step":"03","title":"Engage Yellows With Energy, Then Capture Next Steps","action":"Give Yellows room to brainstorm and feel heard, then gently summarize the concrete action items, owners, and deadlines in writing so ideas actually ship.","cadence":"Collaboration"},
      {"step":"04","title":"Give Greens Safety, Clarity, and Time to Process","action":"Never ambush a Green with sudden radical change; explain the 'why', ask for their input in a safe 1-on-1 setting, and give them time before expecting a firm decision.","cadence":"1-on-1s & Family"},
      {"step":"05","title":"Win Over Blues With Data, Structure, and Preparation","action":"Before meeting a Blue, double-check your numbers, send an agenda in advance, avoid hype or exaggeration, and answer questions with verified facts.","cadence":"Reviews & Proposals"},
      {"step":"06","title":"Adapt Your Feedback Style to the Receiver","action":"Before giving constructive feedback, pause 30 seconds and ask: 'What color am I speaking to?' Match directness, warmth, and detail level to their style—not yours.","cadence":"Before Feedback"},
      {"step":"07","title":"Spot Stress Shifts Early","action":"Notice when someone becomes unusually curt (Red), scattered (Yellow), silently withdrawn (Green), or hyper-critical (Blue)—treat it as a stress signal rather than a personal attack.","cadence":"During Conflict"},
      {"step":"08","title":"Balance Team Roles Deliberately","action":"When forming a project group, ensure someone owns speed (Red), vision/morale (Yellow), execution steadiness (Green), and quality/edge cases (Blue).","cadence":"Per Project"}
    ]$json$,
    $json$[
      {"term":"DISA / DISC Four-Color Model","meaning":"A behavioral communication framework grouping observable tendencies into four colors: Red (Dominance), Yellow (Influence), Green (Steadiness), and Blue (Compliance/Analytical).","example":"Recognizing that a blunt teammate is a high-Red focused on speed, not trying to be rude."},
      {"term":"Red Behavior (Dominant / Driver)","meaning":"Fast-paced, decisive, competitive, ambitious, and results-oriented; dislikes slowness, vagueness, and micromanagement.","example":"A founder who asks 'What's the bottom line and when can we ship?' two minutes into a meeting."},
      {"term":"Yellow Behavior (Inspiring / Social)","meaning":"Optimistic, enthusiastic, persuasive, creative, and people-focused; thrives on energy and recognition, but can struggle with details and follow-through.","example":"A designer who sparks ten brilliant ideas in a workshop and needs a structured checklist to finish."},
      {"term":"Green Behavior (Stable / Supporter)","meaning":"Calm, loyal, empathetic, patient, and team-oriented; values harmony and predictability, and dislikes sudden conflict or abrupt change.","example":"A reliable senior engineer who keeps the team cohesive and prefers thoughtful, low-drama rollouts."},
      {"term":"Blue Behavior (Analytical / Compliant)","meaning":"Detail-oriented, systematic, logical, cautious, and quality-driven; values accuracy, rules, and evidence over gut feelings.","example":"An architect who reads the full RFC and catches every edge case before approving a migration."},
      {"term":"Listener's Terms","meaning":"The principle that communication succeeds only when framed in the receiver's preferred pace, tone, and level of detail.","example":"Sending a 3-bullet executive summary to a Red VP and attaching the full metrics sheet for a Blue lead."},
      {"term":"Behavioral Adaptation","meaning":"Temporarily flexing your pace, tone, and structure to match another person's style without losing your authenticity.","example":"Slowing down and showing empathy when a Green teammate feels overwhelmed by a re-org."},
      {"term":"Body Language Clues","meaning":"Observable physical signals of each color—Red: firm handshake & direct eye contact; Yellow: expressive gestures; Green: relaxed posture; Blue: composed & measured.","example":"Reading a Blue colleague's quiet stillness as deep concentration rather than disinterest."},
      {"term":"Stress Overdrive","meaning":"The predictable way each color exaggerates its traits under pressure (Red = aggressive, Yellow = disorganized, Green = stubbornly silent, Blue = overly pessimistic).","example":"Giving a stressed Blue clear facts and space instead of pushing them with emotional urgency."},
      {"term":"Color Combination (Blend)","meaning":"The reality that most individuals combine two neighboring colors (e.g., Red-Yellow entrepreneur or Blue-Green systems specialist) rather than one pure extreme.","example":"A Red-Blue engineering manager who demands both fast delivery and rock-solid test coverage."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO book_chapter (book_id, chapter_order, title, summary)
SELECT b.id, v.chapter_order, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    (1,  'Ch. 1 — Communication Happens on the Listener''s Terms', 'Introduces the core insight through the story of Sture: when everyone around you seems like an idiot, the real gap is mismatched behavioral styles. Communication is judged by what the listener understands, not what the speaker intended.'),
    (2,  'Ch. 2 — Why Are We the Way We Are?', 'Explains the origins of the four-color DISA/DISC behavioral framework (rooted in William Moulton Marston''s work) and shows how heredity, upbringing, and core values combine into observable behavior.'),
    (3,  'Ch. 3 — An Introduction to the System', 'Maps the four colors across two axes—task-focused vs. people-focused, and fast-paced/extroverted vs. measured/introverted—showing that ~80% of people are two-color blends and no color is superior.'),
    (4,  'Ch. 4 — Red Behavior: How to Recognize a Real Alpha', 'Profiles Red personalities: driven, decisive, competitive, direct, and results-obsessed. Highlights their strengths (speed, leadership, courage) and blind spots (impatience, bluntness, dominating conversations).'),
    (5,  'Ch. 5 — Yellow Behavior: How to Recognize Someone Whose Head Is in the Clouds', 'Profiles Yellow personalities: charismatic, optimistic, creative, verbal, and socially energized. Explores their gifts (inspiration, networking, big ideas) and pitfalls (poor listening, overpromising, missing details).'),
    (6,  'Ch. 6 — Green Behavior: Why Change Is So Difficult', 'Profiles Green personalities (the largest group in society): calm, loyal, considerate, patient, and team-first. Explains their strengths (stability, listening, empathy) and challenges (avoiding conflict, resisting abrupt change).'),
    (7,  'Ch. 7 — Blue Behavior: In Pursuit of Perfection', 'Profiles Blue personalities: analytical, systematic, precise, quality-focused, and risk-aware. Covers their superpowers (accuracy, deep thinking, reliability) and traps (analysis paralysis, perfectionism, seeming aloof).'),
    (8,  'Ch. 8 — No One Is Completely Perfect: Strengths and Weaknesses', 'Demonstrates how every color''s greatest virtue becomes a flaw when dialed up too high—for instance, Red decisiveness turning into arrogance, or Blue thoroughness turning into slow indecision.'),
    (9,  'Ch. 9 — Learning New Things: How to Adapt to Every Color', 'Provides concrete communication scripts for each color: be brief and results-focused with Reds, upbeat and collaborative with Yellows, warm and structured with Greens, and prepared and factual with Blues.'),
    (10, 'Ch. 10 — Body Language: Why How You Move Matters', 'Decodes posture, eye contact, voice tempo, and personal space across all four colors so you can spot someone''s preferred communication style within minutes of meeting them.'),
    (11, 'Ch. 11 — A Real-Life Example: Putting the Colors Into Action', 'Walks through a full workplace scenario showing how the exact same project briefing succeeds or fails depending on whether you tailor it to Red, Yellow, Green, and Blue listeners.'),
    (12, 'Ch. 12 — Adaptation: How to Deal With Idiots (Written & Spoken)', 'Shows how to write emails, run meetings, and deliver tough feedback to each color—turning friction into trust by adapting your delivery without compromising your standards.'),
    (13, 'Ch. 13 — How the Colors Fit Together: Teams & Stress', 'Explains natural allies (e.g., Red-Yellow, Green-Blue), natural friction pairs (Red-Green, Yellow-Blue), how stress distorts each color, and how balanced multi-color teams outperform homogeneous ones.')
) AS v(chapter_order, title, summary)
WHERE b.slug = 'surrounded-by-idiots'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  )
ORDER BY v.chapter_order ASC;

-- ============================================================================
-- 2. THE COURAGE TO BE DISLIKED — Ichiro Kishimi & Fumitake Koga
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'the-courage-to-be-disliked',
    'The Courage to Be Disliked: How to Free Yourself, Change Your Life, and Achieve Real Happiness',
    'Ichiro Kishimi & Fumitake Koga',
    'Self-Help & Philosophy',
    'Completed',
    288,
    288,
    5,
    '#06B6D4',
    'True freedom comes from Adlerian psychology: your past does not determine your future, all problems are interpersonal relationship problems, and real happiness starts when you separate your tasks from others'' and accept the courage to be disliked.',
    'Freedom is being disliked by other people. It is proof that you are exercising your freedom and living in accordance with your own principles.',
    CURRENT_DATE,
    $json$[
      {"quote":"Freedom is being disliked by other people. It is proof that you are exercising your freedom and living in accordance with your own principles.","context":"Third Night — seeking universal approval traps you in living other people's expectations."},
      {"quote":"No experience is in itself a cause of our success or failure. We do not suffer from the shock of our experiences—we make out of them whatever suits our purposes.","context":"First Night (Adlerian Teleology) — you are not defined by what happened to you, but by the meaning you assign to it."},
      {"quote":"All problems are interpersonal relationship problems.","context":"Second Night — feelings of inferiority, comparison, and loneliness all stem from how we relate to others."},
      {"quote":"You are not living to satisfy other people's expectations, and others are not living to satisfy yours.","context":"Separation of Tasks — stop carrying the burden of how others judge your choices."},
      {"quote":"Do not praise and do not rebuke. Build horizontal relationships based on encouragement and gratitude instead of vertical hierarchy.","context":"Fourth Night — praise implies superiority ('good job' from above), whereas 'thank you' affirms equal worth."},
      {"quote":"Life is not a line leading to a destination; it is a series of dots—a series of moments called 'now'. Dance earnestly in the present.","context":"Fifth Night — stop deferring happiness to some future milestone; live fully in the here and now."},
      {"quote":"It takes courage to be normal. You do not need to be 'special' to have worth; simply existing and contributing gives you value.","context":"Fifth Night — letting go of superiority complexes frees you from constant performance anxiety."},
      {"quote":"Contribution to others does not mean self-sacrifice; it means feeling 'I am of use to someone' while remaining true to yourself.","context":"Community Feeling — genuine happiness is the sense of belonging and usefulness within a community."}
    ]$json$,
    $json$[
      {"step":"01","title":"Replace 'Because of My Past' With 'What Is My Goal Now?'","action":"Whenever you catch yourself blaming past trauma, upbringing, or bad luck for inaction, ask Adler's teleological question: 'What hidden goal (like staying safe from rejection) is this excuse serving right now?'","cadence":"When Making Excuses"},
      {"step":"02","title":"Practice Separation of Tasks Daily","action":"Before stressing over someone's reaction, ask: 'Who ultimately bears the consequence of this choice?' Do your own task with integrity and calmly release others' opinions—that is their task.","cadence":"Daily"},
      {"step":"03","title":"Quit the Approval-Seeking Game","action":"Make one honest decision each week based purely on your values—even if someone disagrees or feels mildly disappointed—and notice that you survive being disliked.","cadence":"Weekly"},
      {"step":"04","title":"Shift From Vertical to Horizontal Relationships","action":"Stop judging people as 'above' or 'below' you; replace top-down praise/criticism with equal-footing gratitude ('Thank you, that really helped me') and genuine encouragement.","cadence":"Daily Conversations"},
      {"step":"05","title":"Use Healthy Inferiority as Fuel, Not an Excuse","action":"Treat any gap between who you are and who you want to be as a motivating springboard for growth—never as a permanent label ('I'm just not smart/confident enough').","cadence":"When Feeling Stuck"},
      {"step":"06","title":"Adopt the Three Pillars of Community Feeling","action":"Practice (1) Self-acceptance (accept your current 60% self honestly and work toward 100%), (2) Confidence in others (trust without conditions), and (3) Contribution to others.","cadence":"Weekly Reflection"},
      {"step":"07","title":"Shine the Spotlight Strictly on 'Here and Now'","action":"Stop treating today as a mere rehearsal for a distant goal; focus intensely on doing today's work, conversation, or study session as if this moment itself is the dance.","cadence":"Daily"},
      {"step":"08","title":"Embrace the Courage to Be Normal","action":"Release the need to prove superiority or win every comparison; measure your day by quiet usefulness and personal integrity rather than applause.","cadence":"Daily"}
    ]$json$,
    $json$[
      {"term":"Teleology (vs. Etiology)","meaning":"Adler's view that human behavior is driven by present purposes/goals (teleology) rather than mechanically caused by past trauma (Freudian etiology).","example":"Realizing shyness isn't just a past scar—it's a present strategy to avoid the risk of being rejected."},
      {"term":"Life-Lie","meaning":"Using external circumstances, anger, or past misfortune as an excuse to avoid taking responsibility for your life tasks today.","example":"Saying 'I can't build my project because I didn't go to a top university' to avoid risking failure."},
      {"term":"Inferiority Feeling vs. Inferiority Complex","meaning":"A healthy feeling of inferiority motivates growth; an inferiority complex turns that feeling into an excuse ('Because of A, I cannot do B').","example":"Feeling behind in system design and studying daily (healthy) vs. quitting interviews altogether (complex)."},
      {"term":"Superiority Complex","meaning":"Boasting, name-dropping, or bragging about misfortune to appear 'special'—actually a disguised form of deep insecurity.","example":"Constantly bragging about working 16 hours a day to demand sympathy and status."},
      {"term":"Separation of Tasks","meaning":"Drawing a clear boundary between your own responsibilities and other people's responsibilities by asking who receives the final outcome.","example":"Studying hard is your task; whether a specific interviewer likes you is their task."},
      {"term":"Horizontal Relationships","meaning":"Treating every person—bosses, juniors, children, peers—as 'different, yet equal' rather than ranking people vertically as superior or inferior.","example":"Saying 'Thank you for catching that bug' instead of patronizingly saying 'Good job, kid.'"},
      {"term":"Encouragement (vs. Praise)","meaning":"Offering support and gratitude that helps someone gain the courage to face their own tasks, rather than manipulating them with top-down praise or punishment.","example":"Acknowledging a teammate's effort and trusting them to own the fix."},
      {"term":"Community Feeling (Gemeinschaftsgefühl)","meaning":"Viewing others as comrades rather than rivals and feeling that you have a place where you belong and contribute—the Adlerian key to happiness.","example":"Sharing open-source knowledge or mentoring juniors because you see peers as teammates, not competitors."},
      {"term":"Self-Acceptance (vs. Self-Affirmation)","meaning":"Honestly accepting your imperfect self as you are right now (without lying to yourself) while having the courage to change what you can change.","example":"Admitting 'I scored 60% today—I accept that reality and will work toward 100%.'"},
      {"term":"Kinetic Life (Here and Now)","meaning":"Living life as a dance where every present moment is complete in itself, rather than an endless race toward an unreachable future destination.","example":"Fully enjoying tonight's coding session or walk instead of thinking 'I'll only be happy once I get promoted.'"}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO book_chapter (book_id, chapter_order, title, summary)
SELECT b.id, v.chapter_order, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    (1, 'Night 1 — Deny Trauma (Teleology Over Etiology)', 'Through a Socratic dialogue between a skeptical Youth and a Philosopher, introduces Alfred Adler''s radical claim: past trauma does not dictate your present. We invent emotions like anger or fear to serve current goals, and anyone can change their "lifestyle" (worldview) starting today.'),
    (2, 'Night 2 — All Problems Are Interpersonal Relationship Problems', 'Unpacks how inferiority feelings, inferiority complexes, superiority complexes, and life-lies arise from comparing ourselves to others. Explains that life is not a competition—when you stop seeing people as enemies and start seeing them as comrades, anxiety dissolves.'),
    (3, 'Night 3 — Discard Other People''s Tasks (Separation of Tasks)', 'Introduces the book''s most liberating tool: Separation of Tasks. You must not seek recognition from others or intrude on their responsibilities. Recognizing that whether others like you is *their* task gives you the "courage to be disliked"—which is the price of true freedom.'),
    (4, 'Night 4 — Where the Center of the World Is (Community Feeling)', 'Shifts from self-centeredness to Community Feeling (Gemeinschaftsgefühl): seeing yourself as part of a larger whole, replacing vertical hierarchy (praise/rebuke) with horizontal relationships ("different, yet equal"), and using encouragement and gratitude to build deep trust.'),
    (5, 'Night 5 — To Live in Earnest in the Here and Now', 'Synthesizes the path to genuine happiness: Self-Acceptance, Confidence in Others, and Contribution to Others. Rejects workaholic "life-lies", embraces the "courage to be normal", and teaches that life is a series of present moments ("dots")—shine the brightest light on the here and now.')
) AS v(chapter_order, title, summary)
WHERE b.slug = 'the-courage-to-be-disliked'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  )
ORDER BY v.chapter_order ASC;

-- ============================================================================
-- 3. POWER OF IGNORED SKILLS — Manoj Tripathi
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'power-of-ignored-skills',
    'Power of Ignored Skills: Change the Way You Think and Decide',
    'Manoj Tripathi',
    'Self-Help & Decision Making',
    'Completed',
    240,
    240,
    5,
    '#10B981',
    'Academic degrees and technical skills get you in the door, but overlooked human meta-skills—unlearning, critical thinking, deep listening, emotional composure, and structured decision-making—determine how far you rise.',
    'The skills that schools never graded—how you think, listen, unlearn, and decide under uncertainty—quietly shape 90% of your career and life outcomes.',
    CURRENT_DATE,
    $json$[
      {"quote":"The skills that schools never graded—how you think, listen, unlearn, and decide under uncertainty—quietly shape 90% of your career and life outcomes.","context":"Core thesis — formal education teaches memorization, while real life rewards judgment, adaptability, and human understanding."},
      {"quote":"Unlearning outdated assumptions is harder—and far more valuable—than learning new facts.","context":"Mental agility — clinging to yesterday's playbook blinds you to today's opportunities."},
      {"quote":"Most people do not listen to understand; they wait for their turn to speak.","context":"Active listening — deep listening uncovers hidden information, builds rare trust, and prevents costly misunderstandings."},
      {"quote":"A decision made from clarity beats ten decisions made from urgency or ego.","context":"Decision hygiene — separating facts from assumptions and emotions dramatically improves life choices."},
      {"quote":"Asking a sharper question often solves half the problem before you even search for answers.","context":"Critical thinking — first-principles questioning cuts through noise and herd mentality."},
      {"quote":"Your reaction time between a trigger and your response is the true measure of emotional maturity.","context":"Self-regulation — pausing before reacting turns potential conflicts into constructive breakthroughs."},
      {"quote":"Consistency in small, unglamorous habits compounds faster than occasional bursts of brilliance.","context":"Execution discipline — ignored fundamentals like preparation, punctuality, and follow-through create an unfair advantage."},
      {"quote":"Networking is not collecting contacts when you need help; it is building genuine goodwill long before you ever ask for anything.","context":"Relationship capital — empathy and reliability compound into lifelong opportunities."}
    ]$json$,
    $json$[
      {"step":"01","title":"Run a Monthly 'Unlearning Audit'","action":"Write down 2 beliefs, workflows, or habits you inherited from college or past roles that may no longer serve you, and run a 1-week experiment replacing one of them.","cadence":"Monthly"},
      {"step":"02","title":"Apply the 5-Second Pause Before Reacting","action":"Whenever criticism, frustration, or an urgent request hits, take one slow breath and pause 5 seconds before replying so logic leads instead of ego.","cadence":"Daily Trigger"},
      {"step":"03","title":"Use a 1-Page Decision Matrix for Big Choices","action":"For any major career, financial, or project decision, write down: (1) Objective facts, (2) Hidden assumptions, (3) Best/worst-case second-order effects, and (4) Reversibility.","cadence":"Before Major Decisions"},
      {"step":"04","title":"Practice 80/20 Deep Listening in Conversations","action":"In your next 1-on-1 or meeting, listen 80% of the time without interrupting, paraphrase the other person's core point back to them, and ask one clarifying 'why' question.","cadence":"Daily"},
      {"step":"05","title":"Replace Vague Opinions With First-Principles Questions","action":"Before accepting conventional wisdom or a quick fix, ask 'What evidence supports this?', 'What are we assuming?', and 'What happens one step after this?'","cadence":"Weekly"},
      {"step":"06","title":"Close Every Loop (Micro-Reliability)","action":"Never let small promises slip—confirm action items in writing, deliver slightly ahead of deadline, and communicate early if a risk appears.","cadence":"Daily"},
      {"step":"07","title":"Schedule 15 Minutes of Distraction-Free Reflection","action":"At the end of each week, journal what went well, which decision backfired and why, and one ignored skill (listening, saying no, clarity) to sharpen next week.","cadence":"Weekly"},
      {"step":"08","title":"Invest in Goodwill Without Keeping Score","action":"Once a week, share a useful resource, introduction, or genuine appreciation with a peer or mentor with zero expectation of immediate return.","cadence":"Weekly"}
    ]$json$,
    $json$[
      {"term":"Ignored Skills (Meta-Skills)","meaning":"High-leverage life and thinking skills rarely taught in formal classrooms—such as unlearning, structured decision-making, active listening, and emotional composure.","example":"Negotiating clear scope and listening deeply to stakeholders before writing a single line of code."},
      {"term":"Unlearning","meaning":"The deliberate process of letting go of outdated mental models, biases, and habits so new, more effective ways of thinking can take root.","example":"Unlearning the urge to do everything solo when transitioning into a senior leadership role."},
      {"term":"Second-Order Thinking","meaning":"Looking beyond the immediate result of a decision to ask 'And then what?'—evaluating downstream consequences weeks or years later.","example":"Skipping tests saves 2 hours today (1st order) but causes a weekend production outage next month (2nd order)."},
      {"term":"Confirmation Bias","meaning":"The subconscious tendency to seek, interpret, and remember information that validates what you already believe while ignoring counter-evidence.","example":"Only reading reviews that praise a tool you already want to adopt instead of checking its failure modes."},
      {"term":"Active / Deep Listening","meaning":"Listening with full presence to understand both the words and underlying intent of the speaker, rather than formulating your rebuttal.","example":"Summarizing a teammate's concern accurately before proposing an alternative architecture."},
      {"term":"Emotional Composure (The Pause)","meaning":"Creating deliberate space between an external stimulus and your response so values and clarity govern your words instead of impulse.","example":"Waiting 10 minutes before replying to a tense email so your response stays calm and constructive."},
      {"term":"First-Principles Questioning","meaning":"Breaking a problem down to its verified fundamental truths instead of reasoning blindly by analogy or 'how it has always been done.'","example":"Asking why a manual approval step exists at all instead of merely speeding up the form."},
      {"term":"Decision Hygiene","meaning":"A repeatable checklist that strips out ego, sunk-cost fallacy, and noise before committing to important choices.","example":"Writing down your decision criteria before comparing two job offers so emotions don't hijack the choice."},
      {"term":"Sunk Cost Fallacy","meaning":"Continuing to invest time, money, or energy into a failing path solely because you have already invested heavily in it.","example":"Refusing to pivot away from a broken feature just because you spent three weeks building it."},
      {"term":"Compound Credibility","meaning":"The trust built over time by consistently honoring small commitments, communicating transparently, and owning mistakes without excuses.","example":"Being the engineer everyone trusts with critical launches because you never hide blockers."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO book_chapter (book_id, chapter_order, title, summary)
SELECT b.id, v.chapter_order, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    (1,  'Ch. 1 — Why Ignored Skills Beat Degrees in the Real World', 'Exposes the gap between classroom education (rote memorization and single right answers) and real-world success, which hinges on judgment, adaptability, communication, and self-awareness.'),
    (2,  'Ch. 2 — The Art of Learning, Unlearning, and Relearning', 'Explains why clinging to outdated knowledge creates blind spots. Teaches how to challenge inherited assumptions, stay intellectually humble, and treat unlearning as a core career skill.'),
    (3,  'Ch. 3 — Critical Thinking and Asking Better Questions', 'Breaks down how to separate verified facts from assumptions, spot herd mentality, and use first-principles questioning to diagnose the true root cause of complex problems.'),
    (4,  'Ch. 4 — Overcoming Cognitive Biases in Daily Decisions', 'Examines invisible traps like confirmation bias, sunk-cost fallacy, anchoring, and status-quo bias—and gives simple mental checklists to catch them before committing.'),
    (5,  'Ch. 5 — Structured Decision-Making Under Uncertainty', 'Provides a clear framework for high-stakes choices: define the real objective, evaluate second-order consequences, weigh reversibility vs. irreversibility, and avoid analysis paralysis.'),
    (6,  'Ch. 6 — Deep Listening and Persuasive Communication', 'Highlights why deep listening is one of the rarest high-value skills. Shows how listening to understand, structuring ideas simply, and framing benefits for the listener build immediate trust.'),
    (7,  'Ch. 7 — Emotional Composure and Handling Difficult Situations', 'Focuses on widening the gap between trigger and response: managing ego, receiving criticism without defensiveness, and staying calm when plans break under pressure.'),
    (8,  'Ch. 8 — Mastering Attention, Priorities, and Saying No', 'Explains why busyness is not productivity. Teaches how to guard deep focus, say no politely to low-leverage obligations, and align daily time with long-term goals.'),
    (9,  'Ch. 9 — Building Genuine Relationships and Compound Credibility', 'Reframes networking around value creation, reliability, and empathy—showing how keeping small promises and helping without keeping score builds lifelong personal capital.'),
    (10, 'Ch. 10 — Turning Ignored Skills Into Daily Systems', 'Brings all the overlooked meta-skills together into a practical weekly reflection and habit loop so better thinking and sharper decisions become your default operating system.')
) AS v(chapter_order, title, summary)
WHERE b.slug = 'power-of-ignored-skills'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  )
ORDER BY v.chapter_order ASC;
