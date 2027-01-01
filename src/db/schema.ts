import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface SocialLinkItem {
  platform: string;
  label: string;
  url: string;
}

export interface NavItem {
  label: string;
  path: string;
  visible: boolean;
}

export interface JourneyMilestone {
  year: string;
  title: string;
  category: string;
  description: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  summary: string;
}

export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  notes: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default('').notNull(),
  photoUrl: text('photo_url').default('').notNull(),
  isOwner: boolean('is_owner').default(false).notNull(),
  isSuspended: boolean('is_suspended').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsSiteConfig = pgTable('cms_site_config', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').default('The Yunis').notNull(),
  ownerName: text('owner_name').default('Yunis Adhikari').notNull(),
  headline: text('headline').default('Student | Entrepreneur | Aspiring Professional').notNull(),
  location: text('location').default('Damak, Jhapa, Nepal').notNull(),
  email: text('email').default('yunisadhikari.tu@gmail.com').notNull(),
  heroTitle: text('hero_title').default('Learning carefully, building steadily, writing honestly.').notNull(),
  heroSubtitle: text('hero_subtitle').default('').notNull(),
  heroCtaText: text('hero_cta_text').default('Explore BBS Notes').notNull(),
  profilePhotoUrl: text('profile_photo_url').default('').notNull(),
  logoUrl: text('logo_url').default('').notNull(),
  faviconUrl: text('favicon_url').default('').notNull(),
  aboutIntro: text('about_intro').default('').notNull(),
  aboutSkills: jsonb('about_skills').$type<string[]>().default([]).notNull(),
  aboutEducation: jsonb('about_education').$type<EducationItem[]>().default([]).notNull(),
  aboutExperience: jsonb('about_experience').$type<ExperienceItem[]>().default([]).notNull(),
  aboutInterests: text('about_interests').default('').notNull(),
  aboutAmbitions: text('about_ambitions').default('').notNull(),
  journeyMilestones: jsonb('journey_milestones').$type<JourneyMilestone[]>().default([]).notNull(),
  socialLinks: jsonb('social_links').$type<SocialLinkItem[]>().default([]).notNull(),
  navItems: jsonb('nav_items').$type<NavItem[]>().default([]).notNull(),
  themeDefault: text('theme_default').default('light').notNull(),
  fontHeading: text('font_heading').default('Playfair Display').notNull(),
  fontBody: text('font_body').default('DM Sans').notNull(),
  accentColor: text('accent_color').default('#1E3A5F').notNull(),
  seoTitle: text('seo_title').default('The Yunis — Yunis Adhikari | Student, Entrepreneur & Writer').notNull(),
  seoDescription: text('seo_description').default('').notNull(),
  seoOgImage: text('seo_og_image').default('').notNull(),
  footerText: text('footer_text').default('Yunis Adhikari. Damak, Jhapa, Nepal.').notNull(),
  maintenanceMode: boolean('maintenance_mode').default(false).notNull(),
  paymentInstructions: text('payment_instructions').default('').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsPages = pgTable('cms_pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').default('').notNull(),
  body: text('body').default('').notNull(),
  metaTitle: text('meta_title').default('').notNull(),
  metaDescription: text('meta_description').default('').notNull(),
  isPublished: boolean('is_published').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsMedia = pgTable(
  'cms_media',
  {
    id: serial('id').primaryKey(),
    filename: text('filename').notNull(),
    originalName: text('original_name').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').default(0).notNull(),
    externalUrl: text('external_url').default('').notNull(),
    dataBase64: text('data_base64').default('').notNull(),
    isGallery: boolean('is_gallery').default(false).notNull(),
    title: text('title').default('').notNull(),
    description: text('description').default('').notNull(),
    category: text('category').default('Everyday').notNull(),
    capturedDate: text('captured_date').default('').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_cms_media_gallery').on(table.isGallery, table.category),
  ],
);

export const cmsSubjects = pgTable('cms_subjects', {
  id: serial('id').primaryKey(),
  year: text('year').notNull(), // '1st Year' | '2nd Year' | '3rd Year' | '4th Year'
  name: text('name').notNull(),
  code: text('code').default('').notNull(),
  description: text('description').default('').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isPublished: boolean('is_published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cmsChapters = pgTable(
  'cms_chapters',
  {
    id: serial('id').primaryKey(),
    subjectId: integer('subject_id')
      .references(() => cmsSubjects.id, { onDelete: 'cascade' })
      .notNull(),
    chapterNumber: integer('chapter_number').default(1).notNull(),
    title: text('title').notNull(),
    description: text('description').default('').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_cms_chapters_subject').on(table.subjectId)],
);

export const cmsNotes = pgTable(
  'cms_notes',
  {
    id: serial('id').primaryKey(),
    subjectId: integer('subject_id')
      .references(() => cmsSubjects.id, { onDelete: 'cascade' })
      .notNull(),
    chapterId: integer('chapter_id').references(() => cmsChapters.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    description: text('description').default('').notNull(),
    contentType: text('content_type').default('pdf').notNull(), // 'pdf' | 'image' | 'link' | 'text'
    bodyText: text('body_text').default('').notNull(),
    mediaId: integer('media_id').references(() => cmsMedia.id, {
      onDelete: 'set null',
    }),
    externalUrl: text('external_url').default('').notNull(),
    isPremium: boolean('is_premium').default(false).notNull(),
    priceNpr: integer('price_npr').default(0).notNull(),
    paymentInstructions: text('payment_instructions').default('').notNull(),
    status: text('status').default('published').notNull(), // 'draft' | 'published'
    downloadCount: integer('download_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_cms_notes_subject').on(table.subjectId),
    index('idx_cms_notes_status').on(table.status),
  ],
);

export const cmsPayments = pgTable(
  'cms_payments',
  {
    id: serial('id').primaryKey(),
    noteId: integer('note_id')
      .references(() => cmsNotes.id, { onDelete: 'cascade' })
      .notNull(),
    requesterName: text('requester_name').notNull(),
    requesterEmail: text('requester_email').notNull(),
    requesterPhone: text('requester_phone').default('').notNull(),
    transactionRef: text('transaction_ref').notNull(),
    amountNpr: integer('amount_npr').default(0).notNull(),
    proofUrl: text('proof_url').default('').notNull(),
    status: text('status').default('pending').notNull(), // 'pending' | 'approved' | 'rejected'
    adminNote: text('admin_note').default('').notNull(),
    accessToken: text('access_token').default('').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at'),
  },
  (table) => [
    index('idx_cms_payments_note').on(table.noteId),
    index('idx_cms_payments_status').on(table.status),
    index('idx_cms_payments_email').on(table.requesterEmail),
  ],
);

export const cmsBlogs = pgTable(
  'cms_blogs',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    excerpt: text('excerpt').default('').notNull(),
    content: text('content').notNull(),
    coverImage: text('cover_image').default('').notNull(),
    category: text('category').default('Reflections').notNull(),
    tags: jsonb('tags').$type<string[]>().default([]).notNull(),
    readTimeMinutes: integer('read_time_minutes').default(4).notNull(),
    language: text('language').default('en').notNull(), // 'en' | 'ne' | 'mixed'
    status: text('status').default('draft').notNull(), // 'draft' | 'published'
    publishedAt: timestamp('published_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_cms_blogs_status').on(table.status)],
);

export const cmsProjects = pgTable(
  'cms_projects',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    summary: text('summary').default('').notNull(),
    description: text('description').default('').notNull(),
    category: text('category').default('Academic').notNull(),
    imageUrl: text('image_url').default('').notNull(),
    liveUrl: text('live_url').default('').notNull(),
    repoUrl: text('repo_url').default('').notNull(),
    year: text('year').default('2026').notNull(),
    status: text('status').default('draft').notNull(), // 'draft' | 'published' | 'archived'
    adminApproved: boolean('admin_approved').default(false).notNull(),
    featured: boolean('featured').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_cms_projects_visibility').on(table.status, table.adminApproved),
  ],
);

export const cmsMessages = pgTable(
  'cms_messages',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    subject: text('subject').default('').notNull(),
    message: text('message').notNull(),
    status: text('status').default('new').notNull(), // 'new' | 'read' | 'archived'
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_cms_messages_status').on(table.status)],
);

export const cmsTestimonials = pgTable('cms_testimonials', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').default('').notNull(),
  organization: text('organization').default('').notNull(),
  quote: text('quote').notNull(),
  isPublished: boolean('is_published').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cmsAnalytics = pgTable(
  'cms_analytics',
  {
    id: serial('id').primaryKey(),
    eventType: text('event_type').default('page_view').notNull(),
    path: text('path').notNull(),
    referrer: text('referrer').default('').notNull(),
    userAgent: text('user_agent').default('').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_cms_analytics_path').on(table.path, table.createdAt)],
);
