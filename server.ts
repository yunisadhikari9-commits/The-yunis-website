import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  cmsAnalytics,
  cmsBlogs,
  cmsChapters,
  cmsMedia,
  cmsMessages,
  cmsNotes,
  cmsPages,
  cmsPayments,
  cmsProjects,
  cmsSiteConfig,
  cmsSubjects,
  cmsTestimonials,
  users,
} from './src/db/schema.ts';
import { ensureSeedData } from './src/db/seed.ts';
import { requireAuth, requireOwner, type AuthRequest } from './src/middleware/auth.ts';
import {
  blogSchema,
  chapterSchema,
  contactMessageSchema,
  mediaMetaUpdateSchema,
  noteSchema,
  paymentRequestSchema,
  projectSchema,
  safeUrl,
  siteConfigUpdateSchema,
  slugify,
  subjectSchema,
  testimonialSchema,
} from './src/lib/validators.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max for mobile PDFs & photos
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP images and PDF documents are permitted.'));
    }
  },
});

function parseId(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function resolveMediaUrl(item: { id: number; externalUrl: string }): string {
  if (item.externalUrl && item.externalUrl.trim()) {
    return safeUrl(item.externalUrl);
  }
  return `/api/media/${item.id}/file`;
}

function sanitizedError(res: Response, error: unknown, fallback = 'Request failed. Please try again.') {
  console.error(fallback, error);
  res.status(500).json({ error: fallback });
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Dynamic SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const base = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /api/admin/\nSitemap: ${base}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      await ensureSeedData();
      const base = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const staticPaths = ['/', '/about', '/journey', '/projects', '/notes', '/blogs', '/gallery', '/contact'];
      const publishedBlogs = await db
        .select({ slug: cmsBlogs.slug, updatedAt: cmsBlogs.updatedAt })
        .from(cmsBlogs)
        .where(eq(cmsBlogs.status, 'published'));

      const escapeXml = (s: string) =>
        s.replace(/[<>&'"]/g, (c) =>
          c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c === "'" ? '&apos;' : '&quot;',
        );

      const urls = [
        ...staticPaths.map((p) => `<url><loc>${escapeXml(base + p)}</loc></url>`),
        ...publishedBlogs.map(
          (b) =>
            `<url><loc>${escapeXml(`${base}/blogs/${b.slug}`)}</loc><lastmod>${b.updatedAt.toISOString().split('T')[0]}</lastmod></url>`,
        ),
      ];

      res.type('application/xml').send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
      );
    } catch (err) {
      sanitizedError(res, err, 'Unable to generate sitemap.');
    }
  });

  // Safe file serving from PostgreSQL cms_media
  app.get('/api/media/:id/file', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid media ID.' });
        return;
      }

      // Check if this media is attached to a premium published note
      const linkedNotes = await db
        .select({ id: cmsNotes.id, isPremium: cmsNotes.isPremium })
        .from(cmsNotes)
        .where(eq(cmsNotes.mediaId, id));

      const isPremiumProtected = linkedNotes.some((n) => n.isPremium);
      if (isPremiumProtected) {
        const token = typeof req.query['token'] === 'string' ? req.query['token'].trim() : '';
        if (!token) {
          res.status(403).json({ error: 'Access token required for this premium resource.' });
          return;
        }
        const approved = await db
          .select({ id: cmsPayments.id })
          .from(cmsPayments)
          .where(
            and(
              eq(cmsPayments.noteId, linkedNotes[0].id),
              eq(cmsPayments.status, 'approved'),
              eq(cmsPayments.accessToken, token),
            ),
          )
          .limit(1);
        if (approved.length === 0) {
          res.status(403).json({ error: 'Invalid or unapproved access token.' });
          return;
        }
      }

      const rows = await db
        .select({
          mimeType: cmsMedia.mimeType,
          originalName: cmsMedia.originalName,
          externalUrl: cmsMedia.externalUrl,
          dataBase64: cmsMedia.dataBase64,
        })
        .from(cmsMedia)
        .where(eq(cmsMedia.id, id))
        .limit(1);

      if (rows.length === 0) {
        res.status(404).json({ error: 'Media not found.' });
        return;
      }

      const file = rows[0];
      if (!file.dataBase64 && file.externalUrl) {
        const redirectTarget = safeUrl(file.externalUrl);
        if (!redirectTarget) {
          res.status(404).json({ error: 'Media unavailable.' });
          return;
        }
        res.redirect(redirectTarget);
        return;
      }

      if (!ALLOWED_UPLOAD_MIMES.has(file.mimeType)) {
        res.status(415).json({ error: 'Unsupported media type.' });
        return;
      }

      const buffer = Buffer.from(file.dataBase64, 'base64');
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const safeName = file.originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.send(buffer);
    } catch (err) {
      sanitizedError(res, err, 'Failed to load media.');
    }
  });

  // -------------------------
  // PUBLIC API ENDPOINTS
  // -------------------------
  app.get('/api/public/site', async (_req, res) => {
    try {
      await ensureSeedData();
      const [configRows, pages, featuredProjects, latestBlogs, galleryPreview, subjectsCount, testimonials] =
        await Promise.all([
          db.select().from(cmsSiteConfig).limit(1),
          db.select().from(cmsPages).where(eq(cmsPages.isPublished, true)),
          db
            .select()
            .from(cmsProjects)
            .where(and(eq(cmsProjects.status, 'published'), eq(cmsProjects.adminApproved, true)))
            .orderBy(asc(cmsProjects.sortOrder), desc(cmsProjects.createdAt))
            .limit(4),
          db
            .select({
              id: cmsBlogs.id,
              slug: cmsBlogs.slug,
              title: cmsBlogs.title,
              excerpt: cmsBlogs.excerpt,
              coverImage: cmsBlogs.coverImage,
              category: cmsBlogs.category,
              tags: cmsBlogs.tags,
              readTimeMinutes: cmsBlogs.readTimeMinutes,
              language: cmsBlogs.language,
              publishedAt: cmsBlogs.publishedAt,
            })
            .from(cmsBlogs)
            .where(eq(cmsBlogs.status, 'published'))
            .orderBy(desc(cmsBlogs.publishedAt), desc(cmsBlogs.createdAt))
            .limit(3),
          db
            .select({
              id: cmsMedia.id,
              title: cmsMedia.title,
              description: cmsMedia.description,
              category: cmsMedia.category,
              capturedDate: cmsMedia.capturedDate,
              externalUrl: cmsMedia.externalUrl,
            })
            .from(cmsMedia)
            .where(eq(cmsMedia.isGallery, true))
            .orderBy(asc(cmsMedia.sortOrder), desc(cmsMedia.createdAt))
            .limit(4),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(cmsSubjects)
            .where(eq(cmsSubjects.isPublished, true)),
          db
            .select()
            .from(cmsTestimonials)
            .where(eq(cmsTestimonials.isPublished, true))
            .orderBy(desc(cmsTestimonials.createdAt))
            .limit(6),
        ]);

      res.json({
        config: configRows[0] ?? null,
        pages,
        featuredProjects,
        latestBlogs,
        galleryPreview: galleryPreview.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          category: item.category,
          capturedDate: item.capturedDate,
          url: resolveMediaUrl(item),
        })),
        subjectsCount: subjectsCount[0]?.count ?? 0,
        testimonials,
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load website content.');
    }
  });

  app.get('/api/public/projects', async (_req, res) => {
    try {
      await ensureSeedData();
      const rows = await db
        .select()
        .from(cmsProjects)
        .where(and(eq(cmsProjects.status, 'published'), eq(cmsProjects.adminApproved, true)))
        .orderBy(asc(cmsProjects.sortOrder), desc(cmsProjects.createdAt));
      res.json({ projects: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load projects.');
    }
  });

  app.get('/api/public/blogs', async (req, res) => {
    try {
      await ensureSeedData();
      const q = typeof req.query['q'] === 'string' ? req.query['q'].trim().toLowerCase() : '';
      const category = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';

      const rows = await db
        .select({
          id: cmsBlogs.id,
          slug: cmsBlogs.slug,
          title: cmsBlogs.title,
          excerpt: cmsBlogs.excerpt,
          coverImage: cmsBlogs.coverImage,
          category: cmsBlogs.category,
          tags: cmsBlogs.tags,
          readTimeMinutes: cmsBlogs.readTimeMinutes,
          language: cmsBlogs.language,
          publishedAt: cmsBlogs.publishedAt,
          createdAt: cmsBlogs.createdAt,
        })
        .from(cmsBlogs)
        .where(eq(cmsBlogs.status, 'published'))
        .orderBy(desc(cmsBlogs.publishedAt), desc(cmsBlogs.createdAt));

      const filtered = rows.filter((b) => {
        if (category && category !== 'All' && b.category !== category) return false;
        if (q) {
          const hay = `${b.title} ${b.excerpt} ${b.category} ${(b.tags ?? []).join(' ')}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

      res.json({ blogs: filtered });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load articles.');
    }
  });

  app.get('/api/public/blogs/:slug', async (req, res) => {
    try {
      await ensureSeedData();
      const slug = req.params.slug.trim();
      const rows = await db
        .select()
        .from(cmsBlogs)
        .where(and(eq(cmsBlogs.slug, slug), eq(cmsBlogs.status, 'published')))
        .limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'Article not found.' });
        return;
      }
      res.json({ blog: rows[0] });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load article.');
    }
  });

  app.get('/api/public/gallery', async (req, res) => {
    try {
      await ensureSeedData();
      const category = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';
      const rows = await db
        .select({
          id: cmsMedia.id,
          title: cmsMedia.title,
          description: cmsMedia.description,
          category: cmsMedia.category,
          capturedDate: cmsMedia.capturedDate,
          externalUrl: cmsMedia.externalUrl,
          sortOrder: cmsMedia.sortOrder,
          createdAt: cmsMedia.createdAt,
        })
        .from(cmsMedia)
        .where(eq(cmsMedia.isGallery, true))
        .orderBy(asc(cmsMedia.sortOrder), desc(cmsMedia.createdAt));

      const filtered = category && category !== 'All' ? rows.filter((r) => r.category === category) : rows;
      res.json({
        items: filtered.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          category: item.category,
          capturedDate: item.capturedDate,
          url: resolveMediaUrl(item),
          createdAt: item.createdAt,
        })),
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load gallery.');
    }
  });

  app.get('/api/public/notes', async (_req, res) => {
    try {
      await ensureSeedData();
      const [subjects, chapters, notes, mediaRows, configRows] = await Promise.all([
        db
          .select()
          .from(cmsSubjects)
          .where(eq(cmsSubjects.isPublished, true))
          .orderBy(asc(cmsSubjects.year), asc(cmsSubjects.sortOrder), asc(cmsSubjects.name)),
        db.select().from(cmsChapters).orderBy(asc(cmsChapters.chapterNumber), asc(cmsChapters.sortOrder)),
        db
          .select()
          .from(cmsNotes)
          .where(eq(cmsNotes.status, 'published'))
          .orderBy(desc(cmsNotes.createdAt)),
        db
          .select({
            id: cmsMedia.id,
            mimeType: cmsMedia.mimeType,
            originalName: cmsMedia.originalName,
            externalUrl: cmsMedia.externalUrl,
          })
          .from(cmsMedia),
        db.select({ paymentInstructions: cmsSiteConfig.paymentInstructions }).from(cmsSiteConfig).limit(1),
      ]);

      const mediaMap = new Map(mediaRows.map((m) => [m.id, m]));

      // Protect premium note full bodies and file links from unauthenticated list responses
      const publicNotes = notes.map((note) => {
        const media = note.mediaId ? mediaMap.get(note.mediaId) : undefined;
        return {
          id: note.id,
          subjectId: note.subjectId,
          chapterId: note.chapterId,
          title: note.title,
          description: note.description,
          contentType: note.contentType,
          isPremium: note.isPremium,
          priceNpr: note.priceNpr,
          paymentInstructions: note.paymentInstructions,
          downloadCount: note.downloadCount,
          updatedAt: note.updatedAt,
          // Only reveal full payload for free notes; premium notes require approved token via /access
          bodyText: note.isPremium ? '' : note.bodyText,
          fileUrl: note.isPremium ? '' : media ? resolveMediaUrl(media) : safeUrl(note.externalUrl),
          mimeType: note.isPremium ? '' : media?.mimeType ?? '',
          fileName: note.isPremium ? '' : media?.originalName ?? '',
        };
      });

      res.json({
        subjects,
        chapters,
        notes: publicNotes,
        defaultPaymentInstructions: configRows[0]?.paymentInstructions ?? '',
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load study notes.');
    }
  });

  app.get('/api/public/notes/:id/access', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid note ID.' });
        return;
      }
      const noteRows = await db
        .select()
        .from(cmsNotes)
        .where(and(eq(cmsNotes.id, id), eq(cmsNotes.status, 'published')))
        .limit(1);
      if (noteRows.length === 0) {
        res.status(404).json({ error: 'Note not found.' });
        return;
      }
      const note = noteRows[0];
      const token = typeof req.query['token'] === 'string' ? req.query['token'].trim() : '';

      if (note.isPremium) {
        if (!token) {
          res.status(403).json({ error: 'An approved access code is required for this premium note.' });
          return;
        }
        const approved = await db
          .select({ id: cmsPayments.id })
          .from(cmsPayments)
          .where(
            and(
              eq(cmsPayments.noteId, note.id),
              eq(cmsPayments.status, 'approved'),
              eq(cmsPayments.accessToken, token),
            ),
          )
          .limit(1);
        if (approved.length === 0) {
          res.status(403).json({ error: 'Access code is invalid or still awaiting approval.' });
          return;
        }
      }

      await db
        .update(cmsNotes)
        .set({ downloadCount: sql`${cmsNotes.downloadCount} + 1` })
        .where(eq(cmsNotes.id, note.id));

      let fileUrl = safeUrl(note.externalUrl);
      let mimeType = '';
      let fileName = '';
      if (note.mediaId) {
        const mediaRows = await db
          .select({
            id: cmsMedia.id,
            mimeType: cmsMedia.mimeType,
            originalName: cmsMedia.originalName,
            externalUrl: cmsMedia.externalUrl,
          })
          .from(cmsMedia)
          .where(eq(cmsMedia.id, note.mediaId))
          .limit(1);
        if (mediaRows.length > 0) {
          const base = resolveMediaUrl(mediaRows[0]);
          fileUrl = note.isPremium && base.startsWith('/api/media/')
            ? `${base}?token=${encodeURIComponent(token)}`
            : base;
          mimeType = mediaRows[0].mimeType;
          fileName = mediaRows[0].originalName;
        }
      }

      res.json({
        note: {
          id: note.id,
          title: note.title,
          description: note.description,
          contentType: note.contentType,
          bodyText: note.bodyText,
          fileUrl,
          mimeType,
          fileName,
          isPremium: note.isPremium,
        },
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to open study note.');
    }
  });

  app.post('/api/public/payments', async (req, res) => {
    try {
      const parsed = paymentRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid payment request.' });
        return;
      }
      const data = parsed.data;
      const noteRows = await db
        .select({ id: cmsNotes.id, priceNpr: cmsNotes.priceNpr, isPremium: cmsNotes.isPremium })
        .from(cmsNotes)
        .where(and(eq(cmsNotes.id, data.noteId), eq(cmsNotes.status, 'published')))
        .limit(1);

      if (noteRows.length === 0 || !noteRows[0].isPremium) {
        res.status(404).json({ error: 'Selected premium note was not found.' });
        return;
      }

      // Server determines authoritative amount from DB
      const [created] = await db
        .insert(cmsPayments)
        .values({
          noteId: data.noteId,
          requesterName: data.requesterName,
          requesterEmail: data.requesterEmail.toLowerCase(),
          requesterPhone: data.requesterPhone,
          transactionRef: data.transactionRef,
          proofUrl: safeUrl(data.proofUrl),
          amountNpr: noteRows[0].priceNpr,
          status: 'pending',
          accessToken: '',
        })
        .returning({
          id: cmsPayments.id,
          status: cmsPayments.status,
          createdAt: cmsPayments.createdAt,
        });

      res.status(201).json({
        request: created,
        message: 'Payment reference submitted. You will receive access once approved by Yunis Adhikari.',
      });
    } catch (err) {
      sanitizedError(res, err, 'Unable to submit payment request.');
    }
  });

  app.get('/api/public/payments/check', async (req, res) => {
    try {
      const email = typeof req.query['email'] === 'string' ? req.query['email'].trim().toLowerCase() : '';
      const ref = typeof req.query['ref'] === 'string' ? req.query['ref'].trim() : '';
      const noteId = parseId(typeof req.query['noteId'] === 'string' ? req.query['noteId'] : '');

      if (!email || !ref || !noteId) {
        res.status(400).json({ error: 'Email, transaction reference, and note are required.' });
        return;
      }

      const rows = await db
        .select({
          status: cmsPayments.status,
          accessToken: cmsPayments.accessToken,
          adminNote: cmsPayments.adminNote,
        })
        .from(cmsPayments)
        .where(
          and(
            eq(cmsPayments.noteId, noteId),
            eq(cmsPayments.requesterEmail, email),
            eq(cmsPayments.transactionRef, ref),
          ),
        )
        .orderBy(desc(cmsPayments.createdAt))
        .limit(1);

      if (rows.length === 0) {
        res.status(404).json({ error: 'No matching request found for that email and reference ID.' });
        return;
      }

      const row = rows[0];
      res.json({
        status: row.status,
        accessToken: row.status === 'approved' ? row.accessToken : '',
        adminNote: row.adminNote,
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to check access status.');
    }
  });

  app.post('/api/public/messages', async (req, res) => {
    try {
      const parsed = contactMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Please check the form fields.' });
        return;
      }
      const data = parsed.data;
      const [created] = await db
        .insert(cmsMessages)
        .values({
          name: data.name,
          email: data.email.toLowerCase(),
          subject: data.subject,
          message: data.message,
          status: 'new',
          isRead: false,
        })
        .returning({ id: cmsMessages.id });

      res.status(201).json({
        id: created.id,
        message: 'Thank you for reaching out. Your message has been received safely.',
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to send your message. Please try again.');
    }
  });

  app.post('/api/public/analytics', async (req, res) => {
    try {
      const rawPath = typeof req.body?.path === 'string' ? req.body.path.slice(0, 200) : '/';
      if (rawPath.startsWith('/admin')) {
        res.status(204).end();
        return;
      }
      const referrer = typeof req.headers.referer === 'string' ? req.headers.referer.slice(0, 300) : '';
      const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 240) : '';
      await db.insert(cmsAnalytics).values({
        eventType: 'page_view',
        path: rawPath,
        referrer,
        userAgent,
      });
      res.status(204).end();
    } catch {
      res.status(204).end();
    }
  });

  // -------------------------
  // AUTH SESSION ENDPOINT
  // -------------------------
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    const dbUser = req.dbUser!;
    res.json({
      user: {
        id: dbUser.id,
        email: dbUser.email,
        displayName: dbUser.displayName,
        photoUrl: dbUser.photoUrl,
        isOwner: dbUser.isOwner === true && dbUser.isSuspended === false,
        isSuspended: dbUser.isSuspended,
      },
    });
  });

  // -------------------------
  // PRIVATE ADMIN ENDPOINTS (requireAuth + requireOwner)
  // -------------------------
  const adminRouter = express.Router();
  adminRouter.use(requireAuth, requireOwner);

  adminRouter.get('/overview', async (_req, res) => {
    try {
      await ensureSeedData();
      const [
        blogsTotal,
        blogsPublished,
        projectsTotal,
        projectsApproved,
        galleryTotal,
        notesTotal,
        subjectsTotal,
        newMessages,
        pendingPayments,
        pageViews,
        recentMessages,
      ] = await Promise.all([
        db.select({ count: sql<number>`count(*)::int` }).from(cmsBlogs),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsBlogs).where(eq(cmsBlogs.status, 'published')),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsProjects),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(cmsProjects)
          .where(and(eq(cmsProjects.status, 'published'), eq(cmsProjects.adminApproved, true))),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsMedia).where(eq(cmsMedia.isGallery, true)),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsNotes),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsSubjects),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsMessages).where(eq(cmsMessages.status, 'new')),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsPayments).where(eq(cmsPayments.status, 'pending')),
        db.select({ count: sql<number>`count(*)::int` }).from(cmsAnalytics),
        db.select().from(cmsMessages).orderBy(desc(cmsMessages.createdAt)).limit(5),
      ]);

      res.json({
        stats: {
          blogsTotal: blogsTotal[0]?.count ?? 0,
          blogsPublished: blogsPublished[0]?.count ?? 0,
          projectsTotal: projectsTotal[0]?.count ?? 0,
          projectsApproved: projectsApproved[0]?.count ?? 0,
          galleryTotal: galleryTotal[0]?.count ?? 0,
          notesTotal: notesTotal[0]?.count ?? 0,
          subjectsTotal: subjectsTotal[0]?.count ?? 0,
          newMessages: newMessages[0]?.count ?? 0,
          pendingPayments: pendingPayments[0]?.count ?? 0,
          pageViews: pageViews[0]?.count ?? 0,
        },
        recentMessages,
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load dashboard overview.');
    }
  });

  // Site Config
  adminRouter.get('/site-config', async (_req, res) => {
    try {
      await ensureSeedData();
      const rows = await db.select().from(cmsSiteConfig).limit(1);
      res.json({ config: rows[0] ?? null });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load site configuration.');
    }
  });

  adminRouter.put('/site-config', async (req, res) => {
    try {
      const parsed = siteConfigUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid configuration.' });
        return;
      }
      const data = parsed.data;
      const cleanUpdate: Record<string, unknown> = { ...data, updatedAt: new Date() };
      if (data.profilePhotoUrl !== undefined) cleanUpdate.profilePhotoUrl = safeUrl(data.profilePhotoUrl);
      if (data.logoUrl !== undefined) cleanUpdate.logoUrl = safeUrl(data.logoUrl);
      if (data.faviconUrl !== undefined) cleanUpdate.faviconUrl = safeUrl(data.faviconUrl);
      if (data.seoOgImage !== undefined) cleanUpdate.seoOgImage = safeUrl(data.seoOgImage);
      if (data.socialLinks !== undefined) {
        cleanUpdate.socialLinks = data.socialLinks
          .map((s) => ({
            platform: s.platform,
            label: s.label,
            url: s.url.startsWith('mailto:') ? s.url : safeUrl(s.url),
          }))
          .filter((s) => s.url.length > 0);
      }

      const existing = await db.select({ id: cmsSiteConfig.id }).from(cmsSiteConfig).limit(1);
      let updated;
      if (existing.length > 0) {
        const rows = await db
          .update(cmsSiteConfig)
          .set(cleanUpdate)
          .where(eq(cmsSiteConfig.id, existing[0].id))
          .returning();
        updated = rows[0];
      } else {
        const rows = await db.insert(cmsSiteConfig).values(cleanUpdate as typeof cmsSiteConfig.$inferInsert).returning();
        updated = rows[0];
      }
      res.json({ config: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to save site configuration.');
    }
  });

  // Blogs CRUD
  adminRouter.get('/blogs', async (_req, res) => {
    try {
      const rows = await db.select().from(cmsBlogs).orderBy(desc(cmsBlogs.updatedAt), desc(cmsBlogs.createdAt));
      res.json({ blogs: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load blogs.');
    }
  });

  adminRouter.post('/blogs', async (req, res) => {
    try {
      const parsed = blogSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid blog post.' });
        return;
      }
      const data = parsed.data;
      const baseSlug = slugify(data.slug || data.title) || `post-${Date.now()}`;
      const existing = await db.select({ id: cmsBlogs.id }).from(cmsBlogs).where(eq(cmsBlogs.slug, baseSlug));
      const finalSlug = existing.length > 0 ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const [created] = await db
        .insert(cmsBlogs)
        .values({
          ...data,
          slug: finalSlug,
          coverImage: safeUrl(data.coverImage),
          publishedAt: data.status === 'published' ? new Date() : null,
          updatedAt: new Date(),
        })
        .returning();
      res.status(201).json({ blog: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create blog post.');
    }
  });

  adminRouter.put('/blogs/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid blog ID.' });
        return;
      }
      const parsed = blogSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid blog post.' });
        return;
      }
      const data = parsed.data;
      const current = await db.select().from(cmsBlogs).where(eq(cmsBlogs.id, id)).limit(1);
      if (current.length === 0) {
        res.status(404).json({ error: 'Blog post not found.' });
        return;
      }
      const nextSlug = data.slug ? slugify(data.slug) || current[0].slug : current[0].slug;
      const publishedAt =
        data.status === 'published' ? current[0].publishedAt ?? new Date() : null;

      const [updated] = await db
        .update(cmsBlogs)
        .set({
          ...data,
          slug: nextSlug,
          coverImage: safeUrl(data.coverImage),
          publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(cmsBlogs.id, id))
        .returning();
      res.json({ blog: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update blog post.');
    }
  });

  adminRouter.delete('/blogs/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid blog ID.' });
        return;
      }
      await db.delete(cmsBlogs).where(eq(cmsBlogs.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete blog post.');
    }
  });

  // Projects CRUD
  adminRouter.get('/projects', async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(cmsProjects)
        .orderBy(asc(cmsProjects.sortOrder), desc(cmsProjects.updatedAt));
      res.json({ projects: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load projects.');
    }
  });

  adminRouter.post('/projects', async (req, res) => {
    try {
      const parsed = projectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project data.' });
        return;
      }
      const data = parsed.data;
      const baseSlug = slugify(data.slug || data.title) || `project-${Date.now()}`;
      const existing = await db.select({ id: cmsProjects.id }).from(cmsProjects).where(eq(cmsProjects.slug, baseSlug));
      const finalSlug = existing.length > 0 ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const [created] = await db
        .insert(cmsProjects)
        .values({
          ...data,
          slug: finalSlug,
          imageUrl: safeUrl(data.imageUrl),
          liveUrl: safeUrl(data.liveUrl),
          repoUrl: safeUrl(data.repoUrl),
          updatedAt: new Date(),
        })
        .returning();
      res.status(201).json({ project: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create project.');
    }
  });

  adminRouter.put('/projects/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      const parsed = projectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project data.' });
        return;
      }
      const data = parsed.data;
      const [updated] = await db
        .update(cmsProjects)
        .set({
          ...data,
          slug: data.slug ? slugify(data.slug) : undefined,
          imageUrl: safeUrl(data.imageUrl),
          liveUrl: safeUrl(data.liveUrl),
          repoUrl: safeUrl(data.repoUrl),
          updatedAt: new Date(),
        })
        .where(eq(cmsProjects.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ project: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update project.');
    }
  });

  adminRouter.delete('/projects/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      await db.delete(cmsProjects).where(eq(cmsProjects.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete project.');
    }
  });

  // Subjects, Chapters & Notes CRUD
  adminRouter.get('/notes-workspace', async (_req, res) => {
    try {
      const [subjects, chapters, notes, payments, media] = await Promise.all([
        db.select().from(cmsSubjects).orderBy(asc(cmsSubjects.year), asc(cmsSubjects.sortOrder)),
        db.select().from(cmsChapters).orderBy(asc(cmsChapters.subjectId), asc(cmsChapters.chapterNumber)),
        db.select().from(cmsNotes).orderBy(desc(cmsNotes.updatedAt)),
        db.select().from(cmsPayments).orderBy(desc(cmsPayments.createdAt)),
        db
          .select({
            id: cmsMedia.id,
            originalName: cmsMedia.originalName,
            mimeType: cmsMedia.mimeType,
            externalUrl: cmsMedia.externalUrl,
            title: cmsMedia.title,
          })
          .from(cmsMedia)
          .orderBy(desc(cmsMedia.createdAt)),
      ]);
      res.json({
        subjects,
        chapters,
        notes,
        payments,
        media: media.map((m) => ({ ...m, url: resolveMediaUrl(m) })),
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load notes workspace.');
    }
  });

  adminRouter.post('/subjects', async (req, res) => {
    try {
      const parsed = subjectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid subject.' });
        return;
      }
      const [created] = await db.insert(cmsSubjects).values(parsed.data).returning();
      res.status(201).json({ subject: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create subject.');
    }
  });

  adminRouter.put('/subjects/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid subject ID.' });
        return;
      }
      const parsed = subjectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid subject.' });
        return;
      }
      const [updated] = await db.update(cmsSubjects).set(parsed.data).where(eq(cmsSubjects.id, id)).returning();
      res.json({ subject: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update subject.');
    }
  });

  adminRouter.delete('/subjects/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid subject ID.' });
        return;
      }
      await db.delete(cmsSubjects).where(eq(cmsSubjects.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete subject.');
    }
  });

  adminRouter.post('/chapters', async (req, res) => {
    try {
      const parsed = chapterSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid chapter.' });
        return;
      }
      const [created] = await db.insert(cmsChapters).values(parsed.data).returning();
      res.status(201).json({ chapter: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create chapter.');
    }
  });

  adminRouter.delete('/chapters/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid chapter ID.' });
        return;
      }
      await db.delete(cmsChapters).where(eq(cmsChapters.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete chapter.');
    }
  });

  adminRouter.post('/notes', async (req, res) => {
    try {
      const parsed = noteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid study note.' });
        return;
      }
      const data = parsed.data;
      const [created] = await db
        .insert(cmsNotes)
        .values({
          ...data,
          chapterId: data.chapterId ?? null,
          mediaId: data.mediaId ?? null,
          externalUrl: safeUrl(data.externalUrl),
          priceNpr: data.isPremium ? data.priceNpr : 0,
          updatedAt: new Date(),
        })
        .returning();
      res.status(201).json({ note: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create study note.');
    }
  });

  adminRouter.put('/notes/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid note ID.' });
        return;
      }
      const parsed = noteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid study note.' });
        return;
      }
      const data = parsed.data;
      const [updated] = await db
        .update(cmsNotes)
        .set({
          ...data,
          chapterId: data.chapterId ?? null,
          mediaId: data.mediaId ?? null,
          externalUrl: safeUrl(data.externalUrl),
          priceNpr: data.isPremium ? data.priceNpr : 0,
          updatedAt: new Date(),
        })
        .where(eq(cmsNotes.id, id))
        .returning();
      res.json({ note: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update study note.');
    }
  });

  adminRouter.delete('/notes/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid note ID.' });
        return;
      }
      await db.delete(cmsNotes).where(eq(cmsNotes.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete study note.');
    }
  });

  // Payment Approvals
  adminRouter.put('/payments/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid payment ID.' });
        return;
      }
      const status = req.body?.status;
      if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }
      const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.slice(0, 500) : '';
      const existing = await db.select().from(cmsPayments).where(eq(cmsPayments.id, id)).limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Payment request not found.' });
        return;
      }
      const accessToken =
        status === 'approved'
          ? existing[0].accessToken || crypto.randomBytes(16).toString('hex')
          : '';

      const [updated] = await db
        .update(cmsPayments)
        .set({
          status,
          adminNote,
          accessToken,
          reviewedAt: new Date(),
        })
        .where(eq(cmsPayments.id, id))
        .returning();
      res.json({ payment: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update payment status.');
    }
  });

  // Media & Mobile Uploads
  adminRouter.get('/media', async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: cmsMedia.id,
          filename: cmsMedia.filename,
          originalName: cmsMedia.originalName,
          mimeType: cmsMedia.mimeType,
          sizeBytes: cmsMedia.sizeBytes,
          externalUrl: cmsMedia.externalUrl,
          isGallery: cmsMedia.isGallery,
          title: cmsMedia.title,
          description: cmsMedia.description,
          category: cmsMedia.category,
          capturedDate: cmsMedia.capturedDate,
          sortOrder: cmsMedia.sortOrder,
          createdAt: cmsMedia.createdAt,
        })
        .from(cmsMedia)
        .orderBy(desc(cmsMedia.createdAt));

      res.json({
        items: rows.map((m) => ({
          ...m,
          url: resolveMediaUrl(m),
        })),
      });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load media library.');
    }
  });

  adminRouter.post('/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select an image or PDF file to upload.' });
        return;
      }

      const isGallery = req.body?.isGallery === 'true' || req.body?.isGallery === true;
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 160) : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 800) : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : 'Everyday';
      const capturedDate =
        typeof req.body?.capturedDate === 'string' && req.body.capturedDate.trim()
          ? req.body.capturedDate.trim().slice(0, 40)
          : new Date().toISOString().split('T')[0];

      const safeFilename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const base64Data = req.file.buffer.toString('base64');

      const [created] = await db
        .insert(cmsMedia)
        .values({
          filename: safeFilename,
          originalName: req.file.originalname.slice(0, 200),
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          externalUrl: '',
          dataBase64: base64Data,
          isGallery: isGallery && req.file.mimetype.startsWith('image/'),
          title: title || req.file.originalname.replace(/\.[^.]+$/, ''),
          description,
          category,
          capturedDate,
        })
        .returning({
          id: cmsMedia.id,
          filename: cmsMedia.filename,
          originalName: cmsMedia.originalName,
          mimeType: cmsMedia.mimeType,
          sizeBytes: cmsMedia.sizeBytes,
          externalUrl: cmsMedia.externalUrl,
          isGallery: cmsMedia.isGallery,
          title: cmsMedia.title,
          description: cmsMedia.description,
          category: cmsMedia.category,
          capturedDate: cmsMedia.capturedDate,
          createdAt: cmsMedia.createdAt,
        });

      res.status(201).json({
        item: {
          ...created,
          url: `/api/media/${created.id}/file`,
        },
      });
    } catch (err) {
      sanitizedError(res, err, 'Upload failed. Ensure file is under 10 MB (JPG, PNG, WebP, or PDF).');
    }
  });

  adminRouter.put('/media/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid media ID.' });
        return;
      }
      const parsed = mediaMetaUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid media metadata.' });
        return;
      }
      const [updated] = await db
        .update(cmsMedia)
        .set(parsed.data)
        .where(eq(cmsMedia.id, id))
        .returning({
          id: cmsMedia.id,
          title: cmsMedia.title,
          description: cmsMedia.description,
          category: cmsMedia.category,
          capturedDate: cmsMedia.capturedDate,
          isGallery: cmsMedia.isGallery,
          externalUrl: cmsMedia.externalUrl,
        });
      if (!updated) {
        res.status(404).json({ error: 'Media item not found.' });
        return;
      }
      res.json({ item: { ...updated, url: resolveMediaUrl(updated) } });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update media.');
    }
  });

  adminRouter.delete('/media/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid media ID.' });
        return;
      }
      await db.delete(cmsMedia).where(eq(cmsMedia.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete media.');
    }
  });

  // Messages
  adminRouter.get('/messages', async (_req, res) => {
    try {
      const rows = await db.select().from(cmsMessages).orderBy(desc(cmsMessages.createdAt));
      res.json({ messages: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load messages.');
    }
  });

  adminRouter.put('/messages/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid message ID.' });
        return;
      }
      const status = req.body?.status;
      if (status !== 'new' && status !== 'read' && status !== 'archived') {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }
      const [updated] = await db
        .update(cmsMessages)
        .set({
          status,
          isRead: status !== 'new',
          updatedAt: new Date(),
        })
        .where(eq(cmsMessages.id, id))
        .returning();
      res.json({ message: updated });
    } catch (err) {
      sanitizedError(res, err, 'Failed to update message.');
    }
  });

  adminRouter.delete('/messages/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid message ID.' });
        return;
      }
      await db.delete(cmsMessages).where(eq(cmsMessages.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete message.');
    }
  });

  // Testimonials
  adminRouter.get('/testimonials', async (_req, res) => {
    try {
      const rows = await db.select().from(cmsTestimonials).orderBy(desc(cmsTestimonials.createdAt));
      res.json({ testimonials: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load testimonials.');
    }
  });

  adminRouter.post('/testimonials', async (req, res) => {
    try {
      const parsed = testimonialSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid testimonial.' });
        return;
      }
      const [created] = await db.insert(cmsTestimonials).values(parsed.data).returning();
      res.status(201).json({ testimonial: created });
    } catch (err) {
      sanitizedError(res, err, 'Failed to create testimonial.');
    }
  });

  adminRouter.delete('/testimonials/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid ID.' });
        return;
      }
      await db.delete(cmsTestimonials).where(eq(cmsTestimonials.id, id));
      res.json({ deleted: true });
    } catch (err) {
      sanitizedError(res, err, 'Failed to delete testimonial.');
    }
  });

  // Users directory (read-only + suspension safeguard)
  adminRouter.get('/users', async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          isOwner: users.isOwner,
          isSuspended: users.isSuspended,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt));
      res.json({ users: rows });
    } catch (err) {
      sanitizedError(res, err, 'Failed to load users.');
    }
  });

  app.use('/api/admin', adminRouter);

  // Multer error handling
  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File must be under 10 MB.' : err.message });
      return;
    }
    if (err instanceof Error && req.path.startsWith('/api/')) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  // Unknown API route returns JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  // Vite middlewares in dev / static dist in prod
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env['PORT'] ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`The Yunis server listening on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
