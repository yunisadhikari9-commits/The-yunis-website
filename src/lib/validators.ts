import { z } from 'zod';

export function safeUrl(value: string | undefined | null): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  subject: z.string().trim().max(180).optional().default(''),
  message: z.string().trim().min(10, 'Please write a short message (at least 10 characters).').max(4000),
});

export const paymentRequestSchema = z.object({
  noteId: z.coerce.number().int().positive(),
  requesterName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  requesterEmail: z.string().trim().email('Please enter a valid email address.').max(160),
  requesterPhone: z.string().trim().max(40).optional().default(''),
  transactionRef: z.string().trim().min(3, 'Please provide your payment reference ID.').max(120),
  proofUrl: z.string().trim().max(500).optional().default(''),
});

export const siteConfigUpdateSchema = z.object({
  brandName: z.string().trim().min(1).max(80).optional(),
  ownerName: z.string().trim().min(1).max(100).optional(),
  headline: z.string().trim().max(200).optional(),
  location: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(160).optional(),
  heroTitle: z.string().trim().min(1).max(240).optional(),
  heroSubtitle: z.string().trim().max(600).optional(),
  heroCtaText: z.string().trim().max(60).optional(),
  profilePhotoUrl: z.string().trim().max(500).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  faviconUrl: z.string().trim().max(500).optional(),
  aboutIntro: z.string().max(5000).optional(),
  aboutSkills: z.array(z.string().trim().min(1).max(80)).max(40).optional(),
  aboutEducation: z
    .array(
      z.object({
        period: z.string().trim().max(60),
        degree: z.string().trim().max(160),
        institution: z.string().trim().max(180),
        notes: z.string().trim().max(500),
      }),
    )
    .max(20)
    .optional(),
  aboutExperience: z
    .array(
      z.object({
        period: z.string().trim().max(60),
        role: z.string().trim().max(160),
        organization: z.string().trim().max(180),
        summary: z.string().trim().max(800),
      }),
    )
    .max(20)
    .optional(),
  aboutInterests: z.string().max(2000).optional(),
  aboutAmbitions: z.string().max(2000).optional(),
  journeyMilestones: z
    .array(
      z.object({
        year: z.string().trim().max(40),
        title: z.string().trim().max(160),
        category: z.string().trim().max(60),
        description: z.string().trim().max(800),
      }),
    )
    .max(30)
    .optional(),
  socialLinks: z
    .array(
      z.object({
        platform: z.string().trim().max(40),
        label: z.string().trim().max(60),
        url: z.string().trim().max(400),
      }),
    )
    .max(15)
    .optional(),
  navItems: z
    .array(
      z.object({
        label: z.string().trim().max(40),
        path: z.string().trim().max(80),
        visible: z.boolean(),
      }),
    )
    .max(12)
    .optional(),
  themeDefault: z.enum(['light', 'dark']).optional(),
  fontHeading: z.enum(['Playfair Display', 'Manrope']).optional(),
  fontBody: z.enum(['DM Sans', 'Manrope', 'Noto Sans Devanagari']).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  seoOgImage: z.string().trim().max(500).optional(),
  footerText: z.string().trim().max(240).optional(),
  maintenanceMode: z.boolean().optional(),
  paymentInstructions: z.string().max(1200).optional(),
});

export const blogSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(120).optional(),
  excerpt: z.string().trim().max(500).optional().default(''),
  content: z.string().min(10).max(50000),
  coverImage: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().max(60).optional().default('Reflections'),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  readTimeMinutes: z.coerce.number().int().min(1).max(60).optional().default(4),
  language: z.enum(['en', 'ne', 'mixed']).optional().default('en'),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(360).optional().default(''),
  description: z.string().max(12000).optional().default(''),
  category: z.string().trim().max(60).optional().default('Academic'),
  imageUrl: z.string().trim().max(500).optional().default(''),
  liveUrl: z.string().trim().max(400).optional().default(''),
  repoUrl: z.string().trim().max(400).optional().default(''),
  year: z.string().trim().max(20).optional().default('2026'),
  status: z.enum(['draft', 'published', 'archived']).optional().default('draft'),
  adminApproved: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const subjectSchema = z.object({
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']),
  name: z.string().trim().min(2).max(140),
  code: z.string().trim().max(40).optional().default(''),
  description: z.string().trim().max(600).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
  isPublished: z.boolean().optional().default(true),
});

export const chapterSchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  chapterNumber: z.coerce.number().int().min(1).max(99).optional().default(1),
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(600).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const noteSchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  chapterId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(800).optional().default(''),
  contentType: z.enum(['pdf', 'image', 'link', 'text']).optional().default('text'),
  bodyText: z.string().max(40000).optional().default(''),
  mediaId: z.coerce.number().int().positive().nullable().optional(),
  externalUrl: z.string().trim().max(500).optional().default(''),
  isPremium: z.boolean().optional().default(false),
  priceNpr: z.coerce.number().int().min(0).max(100000).optional().default(0),
  paymentInstructions: z.string().max(1000).optional().default(''),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const mediaMetaUpdateSchema = z.object({
  title: z.string().trim().max(160).optional(),
  description: z.string().trim().max(800).optional(),
  category: z.string().trim().max(60).optional(),
  capturedDate: z.string().trim().max(40).optional(),
  isGallery: z.boolean().optional(),
});

export const testimonialSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().max(120).optional().default(''),
  organization: z.string().trim().max(140).optional().default(''),
  quote: z.string().trim().min(10).max(1200),
  isPublished: z.boolean().optional().default(false),
});
