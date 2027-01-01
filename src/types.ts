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

export interface SiteConfig {
  id: number;
  brandName: string;
  ownerName: string;
  headline: string;
  location: string;
  email: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  profilePhotoUrl: string;
  logoUrl: string;
  faviconUrl: string;
  aboutIntro: string;
  aboutSkills: string[];
  aboutEducation: EducationItem[];
  aboutExperience: ExperienceItem[];
  aboutInterests: string;
  aboutAmbitions: string;
  journeyMilestones: JourneyMilestone[];
  socialLinks: SocialLinkItem[];
  navItems: NavItem[];
  themeDefault: 'light' | 'dark';
  fontHeading: string;
  fontBody: string;
  accentColor: string;
  seoTitle: string;
  seoDescription: string;
  seoOgImage: string;
  footerText: string;
  maintenanceMode: boolean;
  paymentInstructions: string;
}

export interface ProjectItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  imageUrl: string;
  liveUrl: string;
  repoUrl: string;
  year: string;
  status: 'draft' | 'published' | 'archived';
  adminApproved: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface BlogItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  coverImage: string;
  category: string;
  tags: string[];
  readTimeMinutes: number;
  language: 'en' | 'ne' | 'mixed';
  status?: 'draft' | 'published';
  publishedAt: string | null;
  createdAt?: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  description: string;
  category: string;
  capturedDate: string;
  url: string;
  isGallery?: boolean;
  mimeType?: string;
  originalName?: string;
  sizeBytes?: number;
}

export interface SubjectItem {
  id: number;
  year: string;
  name: string;
  code: string;
  description: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface ChapterItem {
  id: number;
  subjectId: number;
  chapterNumber: number;
  title: string;
  description: string;
  sortOrder: number;
}

export interface NoteItem {
  id: number;
  subjectId: number;
  chapterId: number | null;
  title: string;
  description: string;
  contentType: 'pdf' | 'image' | 'link' | 'text';
  bodyText: string;
  fileUrl?: string;
  mimeType?: string;
  fileName?: string;
  mediaId?: number | null;
  externalUrl?: string;
  isPremium: boolean;
  priceNpr: number;
  paymentInstructions: string;
  status?: 'draft' | 'published';
  downloadCount: number;
  updatedAt?: string;
}

export interface PaymentItem {
  id: number;
  noteId: number;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  transactionRef: string;
  amountNpr: number;
  proofUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  accessToken: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface MessageItem {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'archived';
  isRead: boolean;
  createdAt: string;
}

export interface TestimonialItem {
  id: number;
  authorName: string;
  authorRole: string;
  organization: string;
  quote: string;
  isPublished: boolean;
}

export interface PublicSitePayload {
  config: SiteConfig | null;
  featuredProjects: ProjectItem[];
  latestBlogs: BlogItem[];
  galleryPreview: GalleryItem[];
  subjectsCount: number;
  testimonials: TestimonialItem[];
}
