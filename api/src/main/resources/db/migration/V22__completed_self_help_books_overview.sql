-- V22: Complete structured overviews for 4 completed self-help & personal mastery books:
-- 1. Eat That Frog! (Brian Tracy)
-- 2. The Miracle Morning (Hal Elrod)
-- 3. The Millionaire Fastlane (MJ DeMarco)
-- 4. Atomic Habits (James Clear)
-- Adds structured JSON text columns for Important Quotes, Life Implementation Playbook,
-- and Important Words & Meanings alongside complete chapter-by-chapter summaries.

ALTER TABLE book_item
    ADD COLUMN IF NOT EXISTS important_quotes text NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS life_implementation text NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS key_vocabulary text NOT NULL DEFAULT '[]';

-- ============================================================================
-- 1. EAT THAT FROG! — Brian Tracy
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'eat-that-frog',
    'Eat That Frog!: 21 Great Ways to Stop Procrastinating and Get More Done in Less Time',
    'Brian Tracy',
    'Productivity & Self-Help',
    'Completed',
    144,
    144,
    5,
    '#10B981',
    'Identify your single biggest, most important task every morning (your "frog") and execute it first with single-minded focus before touching low-value work.',
    'If it''s your job to eat a frog, it''s best to do it first thing in the morning. And if it''s your job to eat two frogs, it''s best to eat the biggest one first.',
    CURRENT_DATE,
    $json$[
      {"quote":"If it's your job to eat a frog, it's best to do it first thing in the morning. And if it's your job to eat two frogs, it's best to eat the biggest one first.","context":"Opening principle — tackle your highest-leverage, most daunting task before distractions hijack your day."},
      {"quote":"There is never enough time to do everything, but there is always enough time to do the most important thing.","context":"The Law of Forced Efficiency — accept that you cannot finish everything and ruthlessly prioritize what truly moves the needle."},
      {"quote":"Every minute you spend in planning saves as many as ten minutes in execution.","context":"Rule 2 — writing down tomorrow's plan the night before gives a 1,000% return on energy."},
      {"quote":"Resist the temptation to clear up small things first.","context":"The 80/20 Rule — knocking out easy emails feels productive but delays the 20% of tasks driving 80% of outcomes."},
      {"quote":"One of the very worst uses of time is to do something very well that need not be done at all.","context":"Creative Procrastination — intentionally postpone low-value tasks so high-value work gets your best hours."},
      {"quote":"Thinking on paper is the foundation of personal clarity and decisive action.","context":"Rule 1 — vague goals trigger procrastination; written, deadline-backed plans create momentum."},
      {"quote":"Continuous learning is the minimum requirement for success in any field.","context":"Rule 10 — upgrading your weakest key skill removes the bottleneck slowing down every frog."},
      {"quote":"Single handling — starting your most important task and staying with it until it is 100% complete — cuts total completion time by up to 50%.","context":"Rule 21 — eliminate context switching and protect uninterrupted deep-work blocks."}
    ]$json$,
    $json$[
      {"step":"01","title":"Night-Before List & Frog Selection","action":"Every night before bed, write tomorrow's task list on paper, label every item A/B/C/D/E, and circle your single A-1 task (the ugliest, highest-impact frog).","cadence":"Daily (Evening)"},
      {"step":"02","title":"Clear the Desk Before Starting","action":"Set up your workspace the evening before with only the materials needed for your A-1 task so you can begin immediately without friction.","cadence":"Daily (Evening)"},
      {"step":"03","title":"90-Minute Frog Sprint First Thing","action":"Start your morning with a 60–90 minute phone-free, email-free block dedicated strictly to your A-1 task until it is finished or hits a major milestone.","cadence":"Daily (Morning)"},
      {"step":"04","title":"Practice Creative Procrastination","action":"Intentionally defer or eliminate D (Delegate) and E (Eliminate) tasks—never touch B tasks while an A task remains unfinished.","cadence":"Daily"},
      {"step":"05","title":"Slice Giant Frogs Into Bite-Sized Pieces","action":"When a project feels overwhelming, either list every step and do just one slice (Salami Slice) or commit to punching a 10-minute hole in it (Swiss Cheese).","cadence":"When Stuck"},
      {"step":"06","title":"Identify Your #1 Bottleneck Weekly","action":"Ask every Sunday: 'What is the single internal skill or external constraint that limits the speed at which I achieve my biggest goal?' and work to relieve it.","cadence":"Weekly"},
      {"step":"07","title":"Audit Technology & Notification Traps","action":"Batch email and messages into two fixed windows per day and turn off non-human notifications so technology stays a servant, not a master.","cadence":"Daily"},
      {"step":"08","title":"Review Key Result Areas (KRAs) Monthly","action":"List the 5–7 core results you are actually paid or measured on, grade yourself 1–10 in each, and spend 30 minutes daily upgrading your weakest KRA.","cadence":"Monthly"}
    ]$json$,
    $json$[
      {"term":"Eat That Frog","meaning":"Tackling your biggest, hardest, highest-impact task first thing in the morning before doing anything else.","example":"Writing the core architecture spec at 8:30 AM instead of answering 20 Slack messages."},
      {"term":"80/20 Rule (Pareto Principle)","meaning":"20% of your activities account for 80% of your real value and results; the remaining 80% produce only 20%.","example":"Out of 10 tasks on your list, 2 tasks will matter more than the other 8 combined."},
      {"term":"ABCDE Method","meaning":"A priority framework: A = Must do (serious consequences), B = Should do (mild consequences), C = Nice to do, D = Delegate, E = Eliminate.","example":"Labeling your top task A-1 and refusing to touch any B task until A-1 is done."},
      {"term":"Law of Forced Efficiency","meaning":"There is never enough time to do everything, but there is always enough time to do the most important thing.","example":"Cutting 4 low-impact meetings so you can ship the critical production release on time."},
      {"term":"Creative Procrastination","meaning":"Deliberately choosing to procrastinate on low-value tasks (C/D/E) so you protect time for high-value A tasks.","example":"Ignoring non-urgent inbox newsletters until Friday afternoon."},
      {"term":"Key Result Areas (KRAs)","meaning":"The 5 to 7 essential areas of responsibility that determine your overall success in your role or life.","example":"For a software engineer: system design, code reliability, debugging speed, communication, and delivery."},
      {"term":"Salami Slice Method","meaning":"Breaking a large, intimidating project into tiny sequential steps and completing just one slice at a time.","example":"Writing just the database schema today, the controller tomorrow, and the UI the day after."},
      {"term":"Swiss Cheese Method","meaning":"Punching a quick 5-to-10-minute hole into a dreaded task to break inertia and build psychological momentum.","example":"Opening the blank document and typing a rough 5-bullet outline in 10 minutes."},
      {"term":"Single Handling","meaning":"Starting a high-priority task and staying with it without interruption or multitasking until it is 100% complete.","example":"Closing all browser tabs and finishing one complete pull request before switching contexts."},
      {"term":"Three D's of Habit Formation","meaning":"Decision, Discipline, and Determination—the three traits required to make frog-eating an automatic daily habit.","example":"Deciding to start at 8 AM, disciplining yourself to repeat it daily, and staying determined until it sticks."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

-- Chapters for Eat That Frog! (All 21 Principles + Synthesis)
INSERT INTO book_chapter (book_id, title, summary)
SELECT b.id, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    ('Ch. 1 — Set the Table', 'Clarity is the #1 antidote to procrastination. Write down your exact goals on paper, set deadlines, list every action required, organize the list into a plan, and take immediate action every single day.'),
    ('Ch. 2 — Plan Every Day in Advance', 'Thinking on paper gives a 10x return: every 1 minute of planning saves 10 minutes of execution. Use Master, Monthly, Weekly, and Daily lists—always drafting tomorrow''s list the night before so your subconscious works on it overnight.'),
    ('Ch. 3 — Apply the 80/20 Rule to Everything', '20% of your tasks create 80% of your results. Before starting work, always ask whether a task belongs in the vital top 20% or the trivial bottom 80%, and resist the urge to clear small easy items first.'),
    ('Ch. 4 — Consider the Consequences', 'Long-term perspective improves short-term decisions. Evaluate tasks by their future impact: high-value tasks have major positive consequences if done and major negative consequences if ignored. Apply the Law of Forced Efficiency.'),
    ('Ch. 5 — Practice Creative Procrastination', 'You cannot do everything, so you must procrastinate on something. Choose deliberately to postpone low-value activities and say no to anything that does not serve your top goals.'),
    ('Ch. 6 — Use the ABCDE Method Continually', 'Rank every task before starting: A (must do—major consequences), B (should do—mild consequences), C (nice to do—no consequences), D (delegate), E (eliminate). Never do a B task while an A task is still open.'),
    ('Ch. 7 — Focus on Key Result Areas (KRAs)', 'Identify the 5–7 core deliverables you are truly responsible for. Your weakest KRA sets the ceiling on your career and effectiveness—ask "What one skill, if developed to excellence, would have the greatest positive impact?"'),
    ('Ch. 8 — Apply the Law of Three', 'Three core tasks account for 90% of the value you contribute. Identify your Big Three at work and in life, and devote the majority of your energy to doing those three things faster and better.'),
    ('Ch. 9 — Prepare Thoroughly Before You Begin', 'Eliminate startup friction by clearing your desk and laying out every document, tool, and file before you start—like a chef prepping ingredients before cooking. Starting becomes effortless when everything is ready.'),
    ('Ch. 10 — Take It One Oil Barrel at a Time', 'Just as travelers crossed the Sahara by aiming only for the next oil barrel on the horizon, you can conquer huge goals by focusing strictly on the very next visible step in front of you.'),
    ('Ch. 11 — Upgrade Your Key Skills', 'Procrastination often hides a fear of inadequacy. Commit to lifelong learning: read 30–60 minutes daily in your field, take courses, and practice core skills so tasks that once felt hard become fast and automatic.'),
    ('Ch. 12 — Identify Your Key Constraints', 'In every goal there is one limiting bottleneck (80% internal—your own skills/habits; 20% external). Pinpoint the single biggest constraint holding back your progress and focus relentlessly on removing it.'),
    ('Ch. 13 — Put the Pressure on Yourself', 'Do not wait for someone else to force deadlines. Act as if you are leaving town for a month tomorrow—create tight self-imposed deadlines and hold yourself to higher standards than anyone else expects.'),
    ('Ch. 14 — Motivate Yourself Into Action', 'Be your own cheerleader. Control your inner dialogue with optimism: look for the good in every situation, extract the lesson from every setback, and stay focused on solutions rather than blame.'),
    ('Ch. 15 — Technology Is a Terrible Master', 'Constant alerts and inbox checking fragment attention and trigger dopamine addiction. Create daily zones of silence, turn off notifications, and batch digital communication into scheduled windows.'),
    ('Ch. 16 — Technology Is a Wonderful Servant', 'Use digital tools intentionally—shared calendars, automated checklists, and focused reminders—to protect your time and amplify output rather than letting apps dictate your schedule.'),
    ('Ch. 17 — Focus Your Attention', 'Attention is your scarcest resource. Guard your mornings from shallow interruptions, batch similar errands together, and stay locked onto one priority at a time until real progress is made.'),
    ('Ch. 18 — Slice and Dice the Task', 'Overcome inertia on huge projects using the Salami Slice method (complete one small sequential step) or the Swiss Cheese method (commit to just 5–10 minutes to punch a hole in the task and trigger momentum).'),
    ('Ch. 19 — Create Large Chunks of Time', 'Deep, meaningful work requires uninterrupted blocks of 60–90+ minutes. Schedule appointments with yourself on your calendar as strictly as client meetings, and use time planners to guard them.'),
    ('Ch. 20 — Develop a Sense of Urgency', 'High performers cultivate a bias for action and enter "flow" through rapid, rhythmic execution. Repeat the mantra "Do it now!" whenever you feel hesitation, building unstoppable forward momentum.'),
    ('Ch. 21 — Single Handle Every Task', 'Once you begin your most important task, keep going with zero diversion until it is 100% complete. Stopping and restarting wastes up to 5x the time; finishing a frog releases endorphins and fuels self-discipline.')
) AS v(title, summary)
WHERE b.slug = 'eat-that-frog'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  );

-- ============================================================================
-- 2. THE MIRACLE MORNING — Hal Elrod
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'the-miracle-morning',
    'The Miracle Morning: The Not-So-Obvious Secret Guaranteed to Transform Your Life (Before 8AM)',
    'Hal Elrod',
    'Personal Development',
    'Completed',
    172,
    172,
    5,
    '#F59E0B',
    'How you wake up and spend your first hour sets the trajectory for your entire life; dedicating focused morning time to the Life S.A.V.E.R.S. upgrades your inner world so your outer results follow.',
    'Your level of success will seldom exceed your level of personal development, because success is something you attract by the person you become.',
    CURRENT_DATE,
    $json$[
      {"quote":"Your level of success will seldom exceed your level of personal development, because success is something you attract by the person you become.","context":"Core thesis (quoting Jim Rohn) — to reach a Level 10 life, you must first dedicate daily time to becoming a Level 10 person."},
      {"quote":"How you wake up each day and your morning routine dramatically affects your levels of success in every single area of your life.","context":"Why mornings matter — winning the first hour creates energy, clarity, and discipline before the world makes demands on you."},
      {"quote":"Remember that the moment you accept total responsibility for everything in your life is the moment you claim the power to change anything in your life.","context":"Breaking free from mediocrity — blame steals power; ownership restores it immediately."},
      {"quote":"Where you are is a result of who you were, but where you go depends entirely on who you choose to be from this moment on.","context":"Overcoming Rearview Mirror Syndrome — stop letting past limitations dictate your future identity."},
      {"quote":"You snooze, you lose — hitting the snooze button programs your subconscious that you don't have enough self-discipline to even get out of bed.","context":"Wake-Up Motivation Level — starting the day with hesitation primes you for lethargy."},
      {"quote":"Love the life you have while you create the life of your dreams. Don't think you have to choose one over the other.","context":"Gratitude + Ambition — appreciate today while deliberately leveling up every morning."},
      {"quote":"Every time you choose to do the easy thing instead of the right thing, you are shaping your identity and becoming the type of person who does what's easy rather than what's right.","context":"Isolated Incidents myth — every small choice reinforces who you are becoming."},
      {"quote":"Give yourself the gift of a 30-day Miracle Morning challenge: Days 1–10 are Unbearable, Days 11–20 are Uncomfortable, and Days 21–30 become Unstoppable.","context":"The 30-Day Habit Transformation timeline — knowing the phases prevents quitting during week one."}
    ]$json$,
    $json$[
      {"step":"01","title":"Set Tomorrow's Wake-Up Intention Tonight","action":"Before sleeping, affirm out loud: 'I am getting enough sleep tonight and will wake up energized and excited at 6:00 AM'—your last thought before bed becomes your first energy on waking.","cadence":"Daily (Night)"},
      {"step":"02","title":"Execute the 5-Step Snooze-Proof Protocol","action":"1) Set intentions before bed, 2) Move your alarm across the room, 3) Brush your teeth immediately, 4) Drink a full glass of water, 5) Put on workout clothes or jump in the shower.","cadence":"Daily (Wake-Up)"},
      {"step":"03","title":"Practice S — Silence (5–10 mins)","action":"Begin in purposeful calm: sit quietly for meditation, deep box breathing, prayer, or gratitude reflection to lower cortisol and clear mental noise.","cadence":"Daily (Morning)"},
      {"step":"04","title":"Practice A — Affirmations (5 mins)","action":"Read written, action-oriented affirmations stating what you are committed to, why it matters, and the exact actions you will take today—no vague wishful thinking.","cadence":"Daily (Morning)"},
      {"step":"05","title":"Practice V — Visualization (5 mins)","action":"Close your eyes and vividly rehearse yourself executing today's toughest tasks with calm focus, energy, and enjoyment—visualize the process, not just the trophy.","cadence":"Daily (Morning)"},
      {"step":"06","title":"Practice E — Exercise (10–20 mins)","action":"Elevate your heart rate immediately with jumping jacks, yoga, push-ups, or a brisk run to flood your brain with oxygen, BDNF, and sustained focus.","cadence":"Daily (Morning)"},
      {"step":"07","title":"Practice R & S — Reading & Scribing (20 mins)","action":"Read at least 10 pages of a high-impact nonfiction book, then spend 5–10 minutes journaling gratitude, wins, lessons learned, and your top 3 priorities for today.","cadence":"Daily (Morning)"},
      {"step":"08","title":"Use the 6-Minute Version on Crazy Days","action":"Never break the chain: on travel or crunch days, run 1 minute each of Silence, Affirmations, Visualization, Exercise, Reading, and Scribing to keep the habit alive.","cadence":"Emergency / Travel"}
    ]$json$,
    $json$[
      {"term":"Life S.A.V.E.R.S.","meaning":"The 6-part daily personal development routine: Silence, Affirmations, Visualization, Exercise, Reading, and Scribing (journaling).","example":"Spending 60 minutes from 6:00–7:00 AM rotating through all six practices before checking your phone."},
      {"term":"95% Reality Check","meaning":"The statistic that roughly 95% of people settle for far less than their potential—financially, physically, and emotionally—by drifting on autopilot.","example":"Choosing intentional daily growth so you actively join the top 5% who design their lives."},
      {"term":"Rearview Mirror Syndrome (RMS)","meaning":"The unconscious habit of driving into your future while staring at your past mistakes, limiting beliefs, and old identity.","example":"Assuming 'I am not a morning person' solely because you struggled to wake up early years ago."},
      {"term":"Wake-Up Motivation Level (WUML)","meaning":"Your 1-to-10 level of excitement and energy the moment your alarm rings; intentionally raised using the 5-step snooze-proof strategy.","example":"Placing your alarm across the room and drinking water immediately to jump from WUML 2 to 8."},
      {"term":"Scribing","meaning":"Hal Elrod's term for purposeful morning journaling—capturing clarity, gratitude, breakthroughs, and daily commitments on paper.","example":"Writing 3 things you are grateful for and your #1 non-negotiable goal each morning."},
      {"term":"Level 10 Life","meaning":"Striving for peak fulfillment across every dimension (health, finances, relationships, career, mindset) rather than settling for Level 5–7 mediocrity.","example":"Auditing your life areas quarterly and dedicating morning growth to your lowest-scoring area."},
      {"term":"Isolated Incidents Fallacy","meaning":"The false belief that skipping a workout or hitting snooze 'just this once' has no lasting effect—when in truth every choice wires your identity.","example":"Recognizing that skipping your routine once makes quitting tomorrow twice as likely."},
      {"term":"6-Minute Miracle Morning","meaning":"A compressed 1-minute-per-practice version of S.A.V.E.R.S. designed for ultra-busy mornings so momentum never breaks.","example":"Doing 1 min breathing, 1 min affirmations, 1 min visualizing, 1 min push-ups, 1 min reading, 1 min journaling before a 5 AM flight."},
      {"term":"Unbearable–Uncomfortable–Unstoppable","meaning":"The three 10-day stages of installing any new 30-day habit: Days 1–10 feel unbearable, Days 11–20 uncomfortable, Days 21–30 unstoppable.","example":"Pushing through Day 7 fatigue knowing that Day 21+ will feel automatic and energizing."},
      {"term":"Circle of Influence","meaning":"The people you spend the most time with, whose standards, habits, and mindset quietly become your own.","example":"Finding an accountability partner to check in with during your 30-Day Miracle Morning Challenge."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

-- Chapters for The Miracle Morning
INSERT INTO book_chapter (book_id, title, summary)
SELECT b.id, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    ('Ch. 1 — It''s Time to Wake Up to Your Full Potential', 'Hal Elrod shares his near-fatal car crash, financial collapse in 2008, and the breakthrough realization that transforming his mornings transformed his entire life—proving anyone can reclaim their trajectory regardless of starting point.'),
    ('Ch. 2 — The Miracle Morning Origin: Born Out of Desperation', 'Facing depression and debt, Hal asked: "What are the world''s most successful people doing every morning?" Combining six timeless practices into one morning hour created rapid clarity, energy, and income recovery.'),
    ('Ch. 3 — The 95% Reality Check', 'Examines why 95% of people settle for mediocrity: Rearview Mirror Syndrome, lack of purpose, treating choices as isolated incidents, lack of accountability, mediocre circle of influence, lack of personal development, and lack of urgency.'),
    ('Ch. 4 — Why Did YOU Wake Up This Morning?', 'Explores the psychology of waking up. Hitting snooze sends a subconscious signal of resistance and self-sabotage. You do not need more hours of sleep as much as you need a compelling reason to get out of bed.'),
    ('Ch. 5 — The 5-Step Snooze-Proof Wake-Up Strategy', 'A practical morning launch sequence: (1) Set positive intentions before bed, (2) Move your alarm clock across the room, (3) Brush your teeth right away, (4) Drink a full glass of water to rehydrate, and (5) Put on workout clothes or shower.'),
    ('Ch. 6 — The Life S.A.V.E.R.S.: Six Practices to Save You From Mediocrity', 'Deep dive into the six core daily habits: Silence (meditation/breathing/gratitude), Affirmations (written commitments & actions), Visualization (mental rehearsal of execution), Exercise (oxygen & energy), Reading (10+ pages daily), and Scribing (journaling).'),
    ('Ch. 7 — The 6-Minute Miracle (For Your Busiest Days)', 'Shows how to compress all six S.A.V.E.R.S. into 6 focused minutes (1 minute each) so travel, deadlines, or emergencies never break your consistency or identity as a morning person.'),
    ('Ch. 8 — Customizing Your Miracle Morning to Fit Your Lifestyle', 'Explains how to tailor the routine to night-shift workers, parents, students, and weekend schedules—adjusting order, duration (6 to 60+ minutes), and focus areas while keeping the core pillars intact.'),
    ('Ch. 9 — From Unbearable to Unstoppable: Mastering Habits in 30 Days', 'Breaks down the 30-day habit installation curve: Days 1–10 (Unbearable—fight resistance), Days 11–20 (Uncomfortable—build rhythm), Days 21–30 (Unstoppable—identity shifts and the habit becomes automatic).'),
    ('Ch. 10 — The Miracle Morning 30-Day Life Transformation Challenge', 'Provides the step-by-step launch checklist, accountability partner framework, and daily tracking mindset to commit for 30 straight days and turn morning personal development into a lifelong cornerstone.')
) AS v(title, summary)
WHERE b.slug = 'the-miracle-morning'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  );

-- ============================================================================
-- 3. THE MILLIONAIRE FASTLANE — MJ DeMarco
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'the-millionaire-fastlane',
    'The Millionaire Fastlane: Crack the Code to Wealth and Live Rich for a Lifetime',
    'MJ DeMarco',
    'Wealth & Entrepreneurship',
    'Completed',
    337,
    337,
    5,
    '#6366F1',
    'Stop trading time for money in the Slowlane; build scalable, controllable business systems that solve real problems for millions (Law of Effection) and pass the C.E.N.T.S. commandments.',
    'Wealth is not an event; it is a process. Stop chasing money and start chasing needs—impact millions and you will make millions.',
    CURRENT_DATE,
    $json$[
      {"quote":"Wealth is not an event; it is a process. The event everyone applauds is simply the final chapter of a long, disciplined process.","context":"Part 1 — overnight success is a myth; real wealth comes from relentless execution on a scalable system."},
      {"quote":"The Slowlane asks you to trade your vibrant youth today for the fragile promise of wealth in a wheelchair at 65.","context":"Critique of the traditional 'save 10% and wait 40 years' script when you rely solely on linear wages and stock market returns."},
      {"quote":"Impact millions and you will make millions. The more lives you affect in scale or magnitude, the richer you become.","context":"The Law of Effection — wealth follows value creation, not hours clocked or degrees collected."},
      {"quote":"Switch teams: stop acting primarily as a consumer and start thinking, building, and operating as a producer.","context":"Mindset pivot — every product you buy reveals a producer who built a system to solve a need."},
      {"quote":"If your business cannot run without your direct hourly presence, you don't own a business—you own a job.","context":"Commandment of Time — true Fastlane businesses detach revenue from your personal hours."},
      {"quote":"Ideas are worthless; execution is everything. The world pays for solved problems, not clever thoughts in a notebook.","context":"Part 8 — speed of iteration, customer feedback, and world-class execution separate winners from dreamers."},
      {"quote":"True wealth is defined by the 3 Fs: Family (relationships), Fitness (health), and Freedom (choice over your time).","context":"Redefining wealth — fancy cars without time freedom or health are just gilded poverty."},
      {"quote":"Time is your most precious, non-renewable asset; never trade it cheaply for linear returns when you can invest it into building an asset.","context":"Asset-building mindset — build 'money trees' (software, content, systems, real estate, distribution) that produce while you sleep."}
    ]$json$,
    $json$[
      {"step":"01","title":"Audit Your Current Financial Roadmap","action":"Honestly classify your daily habits as Sidewalk (spend all/no plan), Slowlane (trade time for salary + index funds only), or Fastlane (build controllable, scalable assets).","cadence":"One-Time Audit"},
      {"step":"02","title":"Flip From Consumer to Producer Lens","action":"Every day when you buy something or feel frustrated by a clunky product/service, write down the pain point in an 'Opportunity Journal'—problems are raw material for businesses.","cadence":"Daily"},
      {"step":"03","title":"Filter Every Business Idea Through C.E.N.T.S.","action":"Before building anything, score the idea 1–10 on Control, Entry (high barrier), Need (real market demand), Time (decouplable from your hours), and Scale (big impact).","cadence":"Before Any Project"},
      {"step":"04","title":"Choose One of the 5 Fastlane Seedlings","action":"Pick a money-tree model you can build with your skills: Software/SaaS, Content/Media systems, Distribution networks, Rental systems, or Automated e-commerce/licensing.","cadence":"Quarterly Strategy"},
      {"step":"05","title":"Solve Real Needs Instead of Chasing Passion","action":"Validate demand first: talk to real users, find painful inefficiencies, and build a minimum lovable solution people happily pay for rather than building in isolation.","cadence":"Weekly"},
      {"step":"06","title":"Build Systems That Decouple Income From Time","action":"Document repeatable workflows, automate onboarding/billing/delivery, and design your product so serving customer #1,000 costs near-zero extra personal hours.","cadence":"Monthly"},
      {"step":"07","title":"Reinvest Profits Into Compounding Assets","action":"Avoid lifestyle inflation (Sidewalk trap); funnel business cash flow into growth, product moat, and income-producing assets until passive cash flow covers your freedom number.","cadence":"Monthly"},
      {"step":"08","title":"Protect the 3 Fs Every Week","action":"Measure success weekly across Family, Fitness, and Freedom—not just net worth—so you never sacrifice health or loved ones while scaling.","cadence":"Weekly"}
    ]$json$,
    $json$[
      {"term":"The Sidewalk","meaning":"A financial roadmap of living paycheck-to-paycheck, prioritizing instant gratification, debt, and blaming luck or external circumstances.","example":"Upgrading to a luxury car lease the moment you get a raise with zero emergency savings."},
      {"term":"The Slowlane","meaning":"The conventional path of trading 40+ years of time for a salary, clipping coupons, and hoping compound interest makes you rich at retirement age.","example":"Relying solely on a 9–5 wage and 8% annual market returns while having no control over income ceiling."},
      {"term":"The Fastlane","meaning":"A disciplined wealth roadmap focused on controllable unlimited leverage—building scalable business systems that generate rapid wealth and time freedom.","example":"Building a B2B SaaS product that solves a costly workflow problem for 5,000 companies."},
      {"term":"C.E.N.T.S. Commandments","meaning":"The 5 non-negotiable filters for a Fastlane business: Control (you own the platform), Entry (not trivial to copy), Need (solves real pain), Time (runs without you), Scale (large reach).","example":"Rejecting a dropshipping store with zero barrier to entry in favor of proprietary software."},
      {"term":"Law of Effection","meaning":"The mathematical law of wealth: the more lives you positively impact—either in scale (volume) or magnitude (high-ticket value)—the wealthier you become.","example":"Creating an app used by 2 million people (scale) or solving a $100K enterprise problem for 50 clients (magnitude)."},
      {"term":"The Wealth Trinity (3 Fs)","meaning":"DeMarco's true definition of being rich: Family (deep relationships), Fitness (health & vitality), and Freedom (autonomy over how you spend your time).","example":"Choosing a flexible lifestyle with strong health and family time over a toxic high-salary job."},
      {"term":"Money Tree","meaning":"A self-sustaining business or asset system that generates cash flow independently of your daily labor once planted and nurtured.","example":"A SaaS platform, software library, rental portfolio, or evergreen digital product."},
      {"term":"Producer vs. Consumer Mindset","meaning":"Consumers buy products and chase discounts; Producers study how value is created, marketed, and delivered, and build systems that others buy from.","example":"Seeing a viral ad and analyzing its funnel and copywriting instead of mindlessly clicking buy."},
      {"term":"Intrinsic Value vs. Perceived Value","meaning":"Intrinsic value is what a business or asset can earn/sell for based on cash flow and multiples; Fastlaners build sellable equity, not just income.","example":"Growing a SaaS to $20K/month net profit that can be sold at a 5x annual valuation ($1.2M)."},
      {"term":"Asymmetric Leverage","meaning":"A setup where your downside is strictly capped while your upside is uncapped—typical of software, media, and scalable products.","example":"Investing 6 months of nights into building a SaaS where downside is time spent, upside is millions."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

-- Chapters / Parts for The Millionaire Fastlane
INSERT INTO book_chapter (book_id, title, summary)
SELECT b.id, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    ('Part 1 — Wealth in a Wheelchair (Get Rich Slow Is Get Rich Old)', 'Challenges the cultural script that wealth must take 50 years. Introduces the truth that wealth is a process (not an event) and defines true wealth through the 3 Fs: Family, Fitness, and Freedom.'),
    ('Part 2 — Wealth Is Not a Road, But a Road Trip', 'Introduces the three financial roadmaps—the Sidewalk, the Slowlane, and the Fastlane—explaining how your chosen roadmap, vehicle (yourself), and roads determine both your speed and destination.'),
    ('Part 3 — Poorness: The Sidewalk Roadmap', 'Dissects the Sidewalk mindset: instant gratification, debt as lifestyle, victim mentality, and chasing windfalls. Shows why even high earners can be Sidewalkers if their net worth is zero and lifestyle consumes every dollar.'),
    ('Part 4 — Mediocrity: The Slowlane Roadmap', 'Analyzes the math of the Slowlane: Wealth = Intrinsic Value (Wage × Hours) + Compound Interest. Because both time (24h/day) and market returns are uncontrollable, linear wage-trading cannot produce rapid freedom.'),
    ('Part 5 — Wealth: The Fastlane Roadmap', 'Unveils the Fastlane Wealth Equation: Wealth = Net Profit (Units Sold × Unit Profit) + Asset Value (Net Profit × Industry Multiplier). Explains how shifting from Consumer to Producer unlocks controllable, unlimited leverage.'),
    ('Part 6 — Your Vehicle to Wealth: You', 'Focuses on self-ownership: value your time above money, take 100% accountability, invest in high-leverage skills, avoid parasitic debt, and cultivate relentless execution discipline.'),
    ('Part 7 — The Roads to Wealth: The 5 Fastlane Commandments (C.E.N.T.S.)', 'Provides the five-part litmus test for any business: Control (own your entity/pricing), Entry (high barriers prevent saturation), Need (solve real pain, not selfish passions), Time (detach from personal hours), and Scale (Law of Effection).'),
    ('Part 8 — Your Speed: Accelerate Wealth Through Execution', 'Details how to turn ideas into real velocity: obsess over customer experience (turn complaints into gold), build a memorable brand, focus on one business until it thrives, use pricing and marketing strategically, and execute faster than competitors.')
) AS v(title, summary)
WHERE b.slug = 'the-millionaire-fastlane'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  );

-- ============================================================================
-- 4. ATOMIC HABITS — James Clear
-- ============================================================================
INSERT INTO book_item (
    slug, title, author, category, status,
    current_page, total_pages, rating, accent_color,
    public_takeaway, quote, completed_at,
    important_quotes, life_implementation, key_vocabulary
)
VALUES (
    'atomic-habits',
    'Atomic Habits: An Easy & Proven Way to Build Good Habits & Break Bad Ones',
    'James Clear',
    'Habits & Self-Help',
    'Completed',
    320,
    320,
    5,
    '#8B5CF6',
    'Tiny 1% daily improvements compound into remarkable results when you build identity-based systems using the 4 Laws of Behavior Change: Make It Obvious, Attractive, Easy, and Satisfying.',
    'You do not rise to the level of your goals. You fall to the level of your systems.',
    CURRENT_DATE,
    $json$[
      {"quote":"You do not rise to the level of your goals. You fall to the level of your systems.","context":"Core thesis — winners and losers share the same goals; systems and daily processes create the difference."},
      {"quote":"Every action you take is a vote for the type of person you wish to become.","context":"Identity-based habits — repetition builds proof of a new identity far faster than willpower alone."},
      {"quote":"Habits are the compound interest of self-improvement. Getting 1% better every day makes you 37x better in a year.","context":"Chapter 1 — tiny daily improvements look invisible at first, then explode past the Plateau of Latent Potential."},
      {"quote":"Environment is the invisible hand that shapes human behavior.","context":"1st Law — redesign your room, desk, and phone so good cues are obvious and bad cues are invisible."},
      {"quote":"Standardize before you optimize. You can't improve a habit that doesn't exist.","context":"3rd Law — focus on showing up consistently (2-Minute Rule) before worrying about intensity or perfection."},
      {"quote":"Never miss twice. If you miss one day, get back on track as quickly as possible.","context":"Recovery rule — missing once is an accident; missing twice is the start of a new bad habit."},
      {"quote":"What is immediately rewarded is repeated. What is immediately punished is avoided.","context":"Cardinal Rule of Behavior Change — attach immediate satisfaction to good habits and immediate friction to bad ones."},
      {"quote":"Professionals stick to the schedule; amateurs let life get in the way.","context":"Chapter 19 — mastery requires falling in love with boredom and showing up even when motivation vanishes."}
    ]$json$,
    $json$[
      {"step":"01","title":"Run a 1-Day Habits Scorecard","action":"List every automatic habit from waking to sleeping and mark each (+), (-), or (=) to bring unconscious routines into conscious awareness.","cadence":"One-Time / Quarterly"},
      {"step":"02","title":"Define Identity First, Then Cast Votes","action":"Pick the identity you want ('I am a disciplined engineer / runner / reader') and design one tiny daily action that casts an unmistakable vote for that identity.","cadence":"Daily"},
      {"step":"03","title":"Write Implementation Intentions & Habit Stacks","action":"Lock habits to time/place ('I will [BEHAVIOR] at [TIME] in [LOCATION]') or existing routines ('After I pour my morning coffee, I will read 5 pages').","cadence":"Daily Trigger"},
      {"step":"04","title":"Redesign Your Environment for Friction","action":"Make good habits 20 seconds easier (leave workout shoes and book out) and bad habits 20 seconds harder (log out of social apps, keep phone in another room).","cadence":"Weekly Reset"},
      {"step":"05","title":"Use Temptation Bundling","action":"Pair a habit you need to do with something you genuinely enjoy (e.g., only listen to your favorite podcast while walking or working out).","cadence":"Daily"},
      {"step":"06","title":"Shrink Every New Habit With the 2-Minute Rule","action":"Scale down intimidating habits into a 2-minute gateway ('Read 1 page', 'Put on running shoes', 'Open the IDE and write 1 test') until showing up is automatic.","cadence":"When Starting"},
      {"step":"07","title":"Track Visually & Obey 'Never Miss Twice'","action":"Mark an X on a habit tracker immediately after completing the habit for instant satisfaction; if life interrupts one day, bounce back the very next day.","cadence":"Daily"},
      {"step":"08","title":"Review & Adjust Using the Goldilocks Rule","action":"Every month, check whether your habit is too easy (boredom) or too hard (burnout) and calibrate it ~4% beyond your current skill to stay in flow.","cadence":"Monthly"}
    ]$json$,
    $json$[
      {"term":"Atomic Habit","meaning":"A regular practice or routine that is small and easy to do, yet serves as the fundamental building block of remarkable compounding power.","example":"Solving 1 DSA problem or reading 10 pages every single day without fail."},
      {"term":"Plateau of Latent Potential","meaning":"The frustrating Valley of Disappointment where daily effort appears to produce zero visible change until a critical threshold is crossed.","example":"Heating an ice cube from 25°F to 31°F shows no melting—then at 32°F it suddenly melts."},
      {"term":"Identity-Based Habits","meaning":"Building habits from the inside out—focusing on who you want to become rather than merely what outcome you want to achieve.","example":"Saying 'I am not a smoker' instead of 'I am trying to quit smoking.'"},
      {"term":"The 4-Step Habit Loop","meaning":"Cue (triggers brain) → Craving (motivation) → Response (the habit) → Reward (satisfies craving & teaches the brain to repeat).","example":"Phone buzzes (cue) → want to know message (craving) → grab phone (response) → curiosity satisfied (reward)."},
      {"term":"Implementation Intention","meaning":"A pre-decided plan specifying exact time and location: 'I will [BEHAVIOR] at [TIME] in [LOCATION].'","example":"'I will study System Design at 7:00 AM at my desk for 45 minutes.'"},
      {"term":"Habit Stacking","meaning":"Chaining a new habit directly onto a strong existing habit: 'After [CURRENT HABIT], I will [NEW HABIT].'","example":"'After I close my laptop at 6 PM, I will immediately change into gym clothes.'"},
      {"term":"Temptation Bundling","meaning":"Linking an action you want to do with an action you need to do to make good habits immediately more attractive.","example":"Only watching your favorite show while cycling on the stationary bike."},
      {"term":"Law of Least Effort","meaning":"Human nature naturally gravitates toward the option requiring the least energy; reduce friction for good habits and increase it for bad ones.","example":"Keeping a filled water bottle on your desk and uninstalling time-wasting apps from your phone."},
      {"term":"Two-Minute Rule","meaning":"When starting a new habit, scale it down so it takes less than two minutes to do—master the art of showing up first.","example":"'Run 5K' becomes 'Tie my running shoes and step outside.'"},
      {"term":"Commitment Device","meaning":"A choice you make in the present that locks in better behavior in the future and makes bad habits impossible or costly.","example":"Using a website blocker during deep-work hours or auto-transferring savings on payday."},
      {"term":"Never Miss Twice","meaning":"The recovery principle for sustaining streaks: one slip is normal life, two consecutive slips begin forming a new habit of quitting.","example":"Missing Wednesday's workout due to travel, then doing even a 10-minute session on Thursday."},
      {"term":"Goldilocks Rule","meaning":"Humans experience peak motivation when working on tasks right on the edge of their current abilities—roughly 4% beyond comfort.","example":"Practicing LeetCode Mediums that stretch your thinking rather than trivial Easies or impossible Hards."}
    ]$json$
)
ON CONFLICT (slug) DO NOTHING;

-- Chapters for Atomic Habits (All 20 Chapters + Core Framework)
INSERT INTO book_chapter (book_id, title, summary)
SELECT b.id, v.title, v.summary
FROM book_item b
CROSS JOIN (VALUES
    ('Ch. 1 — The Surprising Power of Atomic Habits', '1% daily improvements compound to 37x growth in a year, while 1% daily declines decay toward zero. Breakthroughs happen after crossing the Plateau of Latent Potential. Forget goals; focus on systems.'),
    ('Ch. 2 — How Your Habits Shape Your Identity (and Vice Versa)', 'Three layers of change: Outcomes, Processes, and Identity. Lasting change starts with Identity—decide who you want to be, then prove it to yourself with small daily wins (votes for your new identity).'),
    ('Ch. 3 — How to Build Better Habits in 4 Simple Steps', 'Introduces the neurological Habit Loop (Cue → Craving → Response → Reward) and maps it to the 4 Laws of Behavior Change: (1) Make it Obvious, (2) Make it Attractive, (3) Make it Easy, (4) Make it Satisfying (and their inversions to break bad habits).'),
    ('Ch. 4 — The Man Who Didn''t Look Right (1st Law: Make It Obvious)', 'Awareness precedes change. Use the Pointing-and-Calling technique and write a daily Habits Scorecard to expose automatic behaviors that are silently helping or hurting you.'),
    ('Ch. 5 — The Best Way to Start a New Habit', 'Replace vague motivation with Implementation Intentions ("I will [X] at [Time] in [Place]") and Habit Stacking ("After [Current Habit], I will [New Habit]") using the Diderot Effect.'),
    ('Ch. 6 — Motivation Is Overrated; Environment Often Matters More', 'Environment shapes behavior more than willpower. Design obvious visual cues for good habits and dedicate specific spaces to specific activities (one space, one use).'),
    ('Ch. 7 — The Secret to Self-Control (Inversion of 1st Law)', 'Disciplined people are not superhuman—they structure their lives to avoid temptation. Break bad habits by making their cues invisible and removing triggers from your environment.'),
    ('Ch. 8 — How to Make a Habit Irresistible (2nd Law: Make It Attractive)', 'Dopamine spikes in anticipation of reward, not just during it. Use Temptation Bundling—pair a habit you need to do with something you want to do—to hack craving.'),
    ('Ch. 9 — The Role of Family and Friends in Shaping Your Habits', 'We imitate three groups: the Close, the Many, and the Powerful. Join a culture where your desired behavior is the normal behavior and you already share something in common with the group.'),
    ('Ch. 10 — How to Find and Fix the Causes of Your Bad Habits (Inversion of 2nd Law)', 'Every craving is a surface-level manifestation of a deeper human motive. Reprogram your mindset by shifting from "I have to" to "I get to" and highlighting the true benefits of avoiding bad habits.'),
    ('Ch. 11 — Walk Slowly, but Never Backward (3rd Law: Make It Easy)', 'Distinguishes Motion (planning/strategizing) from Action (producing results). Habits form based on repetition frequency, not elapsed time—prioritize reps over perfection.'),
    ('Ch. 12 — The Law of Least Effort', 'Energy is precious, so humans default to the easiest path. Prime your environment to reduce friction for good habits and add friction (extra steps) to bad habits.'),
    ('Ch. 13 — How to Stop Procrastinating by Using the Two-Minute Rule', 'Decisive moments steer your whole day. Scale any new habit down to a 2-minute gateway version—standardize showing up first, then optimize duration and intensity later.'),
    ('Ch. 14 — How to Make Good Habits Inevitable and Bad Habits Impossible (Inversion of 3rd Law)', 'Use Commitment Devices and one-time automation choices (auto-savings, website blockers, unplugging the TV) to lock in future good behavior effortlessly.'),
    ('Ch. 15 — The Cardinal Rule of Behavior Change (4th Law: Make It Satisfying)', 'We repeat what is immediately rewarded and avoid what is immediately punished. Because good habits have delayed payoffs, attach small, immediate, identity-aligned rewards to reinforce them.'),
    ('Ch. 16 — How to Stick with Good Habits Every Day', 'Use visual Habit Tracking (paperclips, calendar Xs) to make progress obvious, attractive, and satisfying. Live by the golden recovery rule: Never Miss Twice.'),
    ('Ch. 17 — How an Accountability Partner Can Change Everything (Inversion of 4th Law)', 'Make bad habits immediately painful by creating a Habit Contract with a trusted accountability partner so breaking a promise carries real social or financial cost.'),
    ('Ch. 18 — The Truth About Talent (When Genes Matter and When They Don''t)', 'Genes don''t eliminate hard work—they clarify where to direct it. Pick the right arena where your natural strengths give you a tailwind, or combine skills to create your own game.'),
    ('Ch. 19 — The Goldilocks Rule: How to Stay Motivated in Life and Work', 'Peak motivation lives at the edge of your ability (~4% stretch). The real secret of top performers is not endless passion—it is handling boredom and sticking to the schedule anyway.'),
    ('Ch. 20 — The Downside of Creating Good Habits', 'Automaticity creates mastery, but complacency causes stagnation. Combine Habits + Deliberate Practice and run an Annual Review & Integrity Report to keep evolving.')
) AS v(title, summary)
WHERE b.slug = 'atomic-habits'
  AND NOT EXISTS (
      SELECT 1 FROM book_chapter c WHERE c.book_id = b.id AND c.title = v.title
  );
