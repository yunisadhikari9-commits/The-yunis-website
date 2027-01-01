import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  cmsBlogs,
  cmsChapters,
  cmsMedia,
  cmsNotes,
  cmsPages,
  cmsProjects,
  cmsSiteConfig,
  cmsSubjects,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const existingConfig = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cmsSiteConfig);

  if ((existingConfig[0]?.count ?? 0) > 0) {
    return;
  }

  await db.insert(cmsSiteConfig).values({
    brandName: 'The Yunis',
    ownerName: 'Yunis Adhikari',
    headline: 'Student | Entrepreneur | Aspiring Professional',
    location: 'Damak, Jhapa, Nepal',
    email: 'yunisadhikari9@gmail.com',
    heroTitle: 'Studying business, practicing discipline, and building ideas with patience.',
    heroSubtitle:
      'I am Yunis Adhikari — a BBS student from Damak, Jhapa, Nepal. This quiet corner of the web brings together my academic study notes, written reflections on finance and entrepreneurship, selected projects, and everyday photographs.',
    heroCtaText: 'Explore BBS Notes',
    profilePhotoUrl: '/src/assets/images/hero_yunis_portrait_1798808961099.jpg',
    aboutIntro:
      'I live and study in Damak, Jhapa, in eastern Nepal. My work and daily reading sit at the intersection of accounting, finance, entrepreneurship, and practical technology.\n\nRather than chasing loud claims or rushed shortcuts, I prefer steady fundamentals: keeping clear books, organizing what I learn so fellow students can use it, writing carefully in both English and Nepali, and turning small ideas into dependable habits.',
    aboutSkills: [
      'Financial Accounting',
      'Cost & Management Accounting',
      'Bookkeeping & Ledger Discipline',
      'Business Communication',
      'Spreadsheet Modeling',
      'Web Content Management',
      'Editorial Writing (English & Nepali)',
      'Research & Note Synthesis',
    ],
    aboutEducation: [
      {
        period: 'Current',
        degree: 'Bachelor of Business Studies (BBS)',
        institution: 'Tribhuvan University — Damak, Jhapa',
        notes: 'Focus areas include financial accounting, corporate finance, taxation, economics, and business management.',
      },
      {
        period: 'Completed',
        degree: '+2 Management',
        institution: 'Damak, Jhapa, Nepal',
        notes: 'Built foundational knowledge in principles of accounting, economics, and business studies.',
      },
    ],
    aboutExperience: [
      {
        period: 'Ongoing',
        role: 'Independent Learner & Study Note Curator',
        organization: 'The Yunis',
        summary: 'Organizing chapter-wise BBS notes, solved accounting outlines, and structured exam preparation sheets for personal review and peer learning.',
      },
      {
        period: 'Ongoing',
        role: 'Accounting & Entrepreneurship Exploration',
        organization: 'Independent Practice',
        summary: 'Studying practical bookkeeping workflows, cash-flow habits, and small-business operations relevant to local enterprises in eastern Nepal.',
      },
    ],
    aboutInterests:
      'Personal finance literacy, clear editorial design, practical software tools, long-form reading, quiet photography, and understanding how resilient small businesses operate in Nepal.',
    aboutAmbitions:
      'To grow into a trustworthy finance and business professional grounded in real accounting discipline, build useful digital resources for students and entrepreneurs, and keep learning in public with honesty.',
    journeyMilestones: [
      {
        year: 'Foundation',
        title: 'Discovering clarity through accounting',
        category: 'Education',
        description:
          'Studying +2 Management introduced me to the elegance of double-entry bookkeeping — the idea that every financial story stays honest when it balances.',
      },
      {
        year: 'Growth',
        title: 'Entering Bachelor of Business Studies',
        category: 'Academic',
        description:
          'Continuing higher education in Damak, Jhapa, deepening my focus on financial statements, economics, taxation, and organizational behavior.',
      },
      {
        year: 'Practice',
        title: 'Organizing knowledge for fellow students',
        category: 'Sharing',
        description:
          'Began structuring clean subject-wise and chapter-wise BBS notes so revision stays calm, readable on mobile screens, and easy to revisit before exams.',
      },
      {
        year: 'Present',
        title: 'Establishing The Yunis',
        category: 'Personal Brand',
        description:
          'Creating a dedicated, minimalist home for essays, approved projects, study notes, and photography — built to evolve slowly and authentically over time.',
      },
    ],
    socialLinks: [
      { platform: 'email', label: 'Email', url: 'mailto:yunisadhikari.tu@gmail.com' },
      { platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com' },
      { platform: 'facebook', label: 'Facebook', url: 'https://facebook.com' },
      { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com' },
    ],
    navItems: [
      { label: 'About', path: '/about', visible: true },
      { label: 'Projects', path: '/projects', visible: true },
      { label: 'BBS Notes', path: '/notes', visible: true },
      { label: 'Blogs', path: '/blogs', visible: true },
      { label: 'Gallery', path: '/gallery', visible: true },
    ],
    themeDefault: 'light',
    fontHeading: 'Playfair Display',
    fontBody: 'DM Sans',
    accentColor: '#1E3A5F',
    seoTitle: 'The Yunis — Yunis Adhikari | Student, Entrepreneur & Writer',
    seoDescription:
      'Personal brand website of Yunis Adhikari from Damak, Jhapa, Nepal. Explore accounting and BBS study notes, essays, projects, and photography.',
    seoOgImage: '/src/assets/images/blog_damak_morning_1798808961450.jpg',
    footerText: 'Yunis Adhikari · Damak, Jhapa, Nepal.',
    maintenanceMode: false,
    paymentInstructions:
      'For premium BBS study notes, please complete payment via eSewa or Khalti and share your transaction reference ID below. Access is unlocked once verified by Yunis Adhikari.',
  });

  await db.insert(cmsPages).values([
    {
      slug: 'home',
      title: 'The Yunis',
      subtitle: 'Student | Entrepreneur | Aspiring Professional',
      body: 'Damak, Jhapa, Nepal.',
      metaTitle: 'The Yunis — Yunis Adhikari',
      metaDescription: 'Official personal brand website of Yunis Adhikari.',
      isPublished: true,
    },
    {
      slug: 'about',
      title: 'About Me',
      subtitle: 'Background, education, skills, and what I am working toward.',
      body: '',
      metaTitle: 'About Yunis Adhikari — The Yunis',
      metaDescription: 'Learn about Yunis Adhikari, a BBS student and aspiring entrepreneur in Damak, Jhapa, Nepal.',
      isPublished: true,
    },
    {
      slug: 'journey',
      title: 'My Journey',
      subtitle: 'A quiet record of lessons, chapters, and steady steps forward.',
      body: '',
      metaTitle: 'My Journey — The Yunis',
      metaDescription: 'Timeline of education, entrepreneurship, and personal growth.',
      isPublished: true,
    },
  ]);

  // Seed authentic editorial gallery items using generated local assets
  await db.insert(cmsMedia).values([
    {
      filename: 'damak_morning_editorial.jpg',
      originalName: 'blog_damak_morning.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      externalUrl: '/src/assets/images/blog_damak_morning_1798808961450.jpg',
      dataBase64: '',
      isGallery: true,
      title: 'First Light Over Eastern Plains',
      description: 'Quiet morning atmosphere reminiscent of early walks around Jhapa before the day begins.',
      category: 'Damak & Nature',
      capturedDate: '2026-11-12',
      sortOrder: 1,
    },
    {
      filename: 'accounting_desk_still_life.jpg',
      originalName: 'project_editorial_ledger.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      externalUrl: '/src/assets/images/project_editorial_ledger_1798808960392.jpg',
      dataBase64: '',
      isGallery: true,
      title: 'Ledger, Pen & Morning Quiet',
      description: 'The tools of clear thinking — paper notebooks for structure and quiet focus before opening a screen.',
      category: 'Workspace',
      capturedDate: '2026-10-28',
      sortOrder: 2,
    },
    {
      filename: 'study_books_desk.jpg',
      originalName: 'project_bbs_study_desk.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      externalUrl: '/src/assets/images/project_bbs_study_desk_1798808962563.jpg',
      dataBase64: '',
      isGallery: true,
      title: 'Reading Desk',
      description: 'Hardcover economics and business books alongside handwritten chapter outlines.',
      category: 'Study',
      capturedDate: '2026-10-04',
      sortOrder: 3,
    },
    {
      filename: 'courtyard_light_geometry.jpg',
      originalName: 'gallery_minimal_architecture.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      externalUrl: '/src/assets/images/gallery_minimal_architecture_1798808963502.jpg',
      dataBase64: '',
      isGallery: true,
      title: 'Afternoon Geometry',
      description: 'A study in restraint, negative space, and quiet natural light.',
      category: 'Architecture',
      capturedDate: '2026-09-19',
      sortOrder: 4,
    },
  ]);

  // Seed BBS Subjects (Tribhuvan University structure)
  const insertedSubjects = await db
    .insert(cmsSubjects)
    .values([
      {
        year: '1st Year',
        name: 'Financial Accounting & Analysis',
        code: 'MGT 211',
        description: 'Core accounting cycle, trial balance, financial statements, depreciation, and ratio analysis.',
        sortOrder: 1,
        isPublished: true,
      },
      {
        year: '1st Year',
        name: 'Business Economics I (Micro)',
        code: 'MGT 203',
        description: 'Demand, supply, elasticity, consumer behavior, production theory, and market structures.',
        sortOrder: 2,
        isPublished: true,
      },
      {
        year: '2nd Year',
        name: 'Cost & Management Accounting',
        code: 'MGT 212',
        description: 'Cost classification, material and labor control, overhead allocation, and CVP analysis.',
        sortOrder: 3,
        isPublished: true,
      },
      {
        year: '2nd Year',
        name: 'Fundamentals of Financial Management',
        code: 'MGT 215',
        description: 'Time value of money, risk and return, bond and stock valuation, and capital budgeting.',
        sortOrder: 4,
        isPublished: true,
      },
      {
        year: '3rd Year',
        name: 'Taxation & Auditing',
        code: 'MGT 224',
        description: 'Income tax fundamentals in Nepal, employment and business income, VAT basics, and audit principles.',
        sortOrder: 5,
        isPublished: true,
      },
      {
        year: '4th Year',
        name: 'Entrepreneurship',
        code: 'MGT 225',
        description: 'Opportunity recognition, business planning, venture financing, and small business growth.',
        sortOrder: 6,
        isPublished: true,
      },
    ])
    .returning();

  const acct = insertedSubjects[0];
  const cost = insertedSubjects[2];
  const ent = insertedSubjects[5];

  const insertedChapters = await db
    .insert(cmsChapters)
    .values([
      {
        subjectId: acct.id,
        chapterNumber: 1,
        title: 'Conceptual Framework & Accounting Equation',
        description: 'Core principles, GAAP concepts, and how assets, liabilities, and equity balance.',
        sortOrder: 1,
      },
      {
        subjectId: acct.id,
        chapterNumber: 2,
        title: 'Financial Statements & Ratio Analysis',
        description: 'Reading income statements, balance sheets, and liquidity/solvency ratios cleanly.',
        sortOrder: 2,
      },
      {
        subjectId: cost.id,
        chapterNumber: 1,
        title: 'Cost-Volume-Profit (CVP) Analysis',
        description: 'Break-even point, contribution margin, and margin of safety formulas.',
        sortOrder: 1,
      },
      {
        subjectId: ent.id,
        chapterNumber: 1,
        title: 'Foundations of Entrepreneurship & Planning',
        description: 'Turning practical local problems into structured, sustainable business plans.',
        sortOrder: 1,
      },
    ])
    .returning();

  await db.insert(cmsNotes).values([
    {
      subjectId: acct.id,
      chapterId: insertedChapters[0].id,
      title: 'Accounting Equation & Key Principles Summary',
      description: 'A clean quick-revision note covering the accounting equation, accrual basis, and matching principle.',
      contentType: 'text',
      bodyText:
        '1. The Fundamental Equation\nAssets = Liabilities + Owners Equity\n\nEvery transaction affects at least two accounts so the equation remains balanced at all times. Before posting any journal entry, identify what enters or leaves the business and verify whether the claim belongs to creditors (liabilities) or owners (equity).\n\n2. Essential Accounting Principles\n- Business Entity Concept: Keep business records strictly separate from personal finances.\n- Going Concern: Prepare statements assuming operations will continue into the foreseeable future.\n- Accrual Basis: Record revenues when earned and expenses when incurred, not only when cash moves.\n- Matching Principle: Match expenses directly against the revenues they helped generate within the same period.\n- Prudence (Conservatism): Anticipate probable losses carefully while avoiding overstatement of income.\n\n3. Practical Study Habit\nInstead of memorizing journal entries mechanically, always ask: Which account category is changing (Asset, Liability, Equity, Income, or Expense)? Is it increasing or decreasing?',
      isPremium: false,
      priceNpr: 0,
      status: 'published',
    },
    {
      subjectId: cost.id,
      chapterId: insertedChapters[2].id,
      title: 'CVP & Break-Even Formula Sheet',
      description: 'Structured revision formulas for contribution margin ratio, break-even sales, and target profit.',
      contentType: 'text',
      bodyText:
        'Core Cost-Volume-Profit (CVP) Formulas\n\n- Contribution Margin (CM) = Selling Price per unit - Variable Cost per unit\n- CM Ratio (P/V Ratio) = (Sales - Variable Cost) / Sales\n- Break-Even Point (Units) = Fixed Cost / CM per unit\n- Break-Even Point (Amount) = Fixed Cost / CM Ratio\n- Sales for Desired Profit (Before Tax) = (Fixed Cost + Target Profit) / CM Ratio\n- Margin of Safety = Actual Sales - Break-Even Sales\n- Margin of Safety Ratio = (Margin of Safety / Actual Sales) x 100\n\nExam Reminder\nAlways check whether fixed costs are given on a monthly or annual basis, and ensure variable cost per unit is kept strictly separate from fixed period costs before computing P/V Ratio.',
      isPremium: false,
      priceNpr: 0,
      status: 'published',
    },
    {
      subjectId: acct.id,
      chapterId: insertedChapters[1].id,
      title: 'Complete Financial Ratio Workbook & Practice Notes',
      description: 'Detailed interpretation guide covering liquidity, leverage, activity, and profitability ratios for BBS exam prep.',
      contentType: 'text',
      bodyText:
        'Premium Workbook Preview\nThis comprehensive revision pack includes structured interpretations, common exam traps, and comparison templates across Current Ratio, Quick Ratio, Debt-to-Equity, Inventory Turnover, ROA, and ROE.\n\nTo unlock the full downloadable PDF pack once uploaded, submit your payment reference using the access request form.',
      isPremium: true,
      priceNpr: 199,
      paymentInstructions:
        'Send NPR 199 via eSewa or Khalti and enter your transaction reference ID below. Access is granted after verification.',
      status: 'published',
    },
  ]);

  // Seed authentic editorial blogs
  await db.insert(cmsBlogs).values([
    {
      slug: 'quiet-discipline-in-accounting-and-life',
      title: 'What Double-Entry Accounting Teaches About Honest Thinking',
      excerpt:
        'A short reflection on why keeping clean books builds clearer judgment — both in business studies and everyday personal decisions.',
      content:
        'Most students meet accounting as a wall of formats, debit columns, and trial balance errors that refuse to agree at midnight. Yet beneath the rules sits a remarkably calm philosophy: nothing appears out of thin air, and every choice carries a counterpart.\n\nWhen you sit down with a ledger, wishful thinking stops working quickly. Cash cannot be counted twice. An unpaid bill does not vanish simply because you look away from it. That discipline has shaped how I think far beyond examination halls.\n\n## Three Habits Worth Carrying Forward\n\nFirst, write things down plainly. Clarity rarely arrives while everything remains vague in your head. Putting numbers, commitments, and goals onto paper reveals what truly deserves attention.\n\nSecond, respect small discrepancies. In bookkeeping, a small difference left unchecked hides a larger misunderstanding underneath. In life and small business, ignoring minor leaks eventually creates heavy pressure.\n\n> "जति सानो हिसाब भए पनि स्पष्ट राख्दा मन हलुका हुन्छ।"\n\nThird, value steady verification over speed. A rushed statement that needs constant correction costs more than taking ten quiet minutes to verify the work the first time.\n\nWhether you are preparing for BBS exams or building a modest venture from scratch, balanced habits matter far more than dramatic shortcuts.',
      coverImage: '/src/assets/images/project_editorial_ledger_1798808960392.jpg',
      category: 'Accounting',
      tags: ['Accounting', 'Discipline', 'Learning'],
      readTimeMinutes: 4,
      language: 'mixed',
      status: 'published',
      publishedAt: new Date('2026-11-18T08:00:00Z'),
    },
    {
      slug: 'learning-slowly-in-damak',
      title: 'Notes on Building Ambition from a Smaller Town',
      excerpt:
        'Reflections from Damak, Jhapa on patience, reading widely, and using the internet as a quiet workshop rather than a megaphone.',
      content:
        'Growing up and studying outside the capital often comes with a subtle temptation to wait — to assume meaningful work only starts after moving somewhere louder, faster, or larger.\n\nOver the past few years, I have begun to see things differently. Damak offers something surprisingly rare: enough quiet space to read deeply, finish what you start, and practice skills without constant distraction.\n\n## Using Digital Tools Deliberately\n\nThe internet lets a student in Jhapa read primary economic reports, organize clean study archives, learn modern web tools, and write for anyone curious enough to listen. The barrier today is rarely access to information; it is the patience to ignore noise and finish thoughtful work.\n\nI do not want this website to perform success I have not earned. Instead, I want it to remain an honest record of learning — clear notes, thoughtful essays, and projects published only once they actually stand on their own feet.',
      coverImage: '/src/assets/images/blog_damak_morning_1798808961450.jpg',
      category: 'Reflections',
      tags: ['Damak', 'Entrepreneurship', 'Perspective'],
      readTimeMinutes: 3,
      language: 'en',
      status: 'published',
      publishedAt: new Date('2026-10-29T08:00:00Z'),
    },
    {
      slug: 'organizing-bbs-notes-for-mobile-reading',
      title: 'Why Study Notes Should Be Calm to Read on a Phone',
      excerpt:
        'Draft essay on designing legible chapter outlines for students who revise on Android screens.',
      content:
        'Many academic PDFs shared in student groups are crooked photos of photocopies. When exam week arrives and most reading happens on an Android phone during commutes or power cuts, legibility turns into a real kindness.\n\nClear typography, generous spacing, and honest chapter indexing reduce friction so the mind stays focused on understanding concepts rather than deciphering blurry scans.',
      coverImage: '/src/assets/images/project_bbs_study_desk_1798808962563.jpg',
      category: 'Education',
      tags: ['BBS Notes', 'Design', 'Students'],
      readTimeMinutes: 3,
      language: 'en',
      status: 'draft',
      publishedAt: null,
    },
  ]);

  // Seed Projects: 1 published + adminApproved (clean editorial work), 1 unapproved draft (hidden from public!)
  await db.insert(cmsProjects).values([
    {
      slug: 'the-yunis-editorial-platform',
      title: 'The Yunis Personal Archive',
      summary:
        'A minimalist editorial platform combining long-form writing, structured BBS study notes, mobile photo curation, and owner-verified publishing.',
      description:
        'Designed to replace scattered social media posts with one calm, permanent home. Built with clear serif and sans-serif typography, light and dark reading modes, Devanagari script support, subject-wise note management, and a private owner-only studio.',
      category: 'Digital Craft',
      imageUrl: '/src/assets/images/project_bbs_study_desk_1798808962563.jpg',
      liveUrl: '',
      repoUrl: '',
      year: '2026',
      status: 'published',
      adminApproved: true,
      featured: true,
      sortOrder: 1,
    },
    {
      slug: 'bbs-accounting-revision-index',
      title: 'Structured BBS Revision Index',
      summary:
        'An ongoing curriculum organization project mapping core Tribhuvan University BBS accounting and finance topics into clean chapter summaries.',
      description:
        'Created to keep personal exam preparation orderly and readable on mobile browsers. Covers core definitions, key financial ratios, and formula references arranged systematically by year and subject.',
      category: 'Academic',
      imageUrl: '/src/assets/images/project_editorial_ledger_1798808960392.jpg',
      liveUrl: '/notes',
      repoUrl: '',
      year: '2026',
      status: 'published',
      adminApproved: true,
      featured: true,
      sortOrder: 2,
    },
    {
      slug: 'internal-study-outline-draft',
      title: 'Upcoming Research Essay Series',
      summary: 'Draft workspace entry — intentionally unpublished until reviewed and approved by the owner.',
      description: 'Internal draft item demonstrating admin-approval gating.',
      category: 'Research',
      imageUrl: '',
      liveUrl: '',
      repoUrl: '',
      year: '2027',
      status: 'draft',
      adminApproved: false,
      featured: false,
      sortOrder: 3,
    },
  ]);
}
