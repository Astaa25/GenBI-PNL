export type AdminRole = "super_admin" | "editor";

export type PostStatus = "draft" | "pending_review" | "published" | "scheduled";
export type EventStatus = "upcoming" | "completed" | "cancelled";
export type MessageStatus = "unread" | "read" | "archived";

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  avatarUrl?: string;
  divisionLabel?: string;
  isActive: boolean;
  localPasswordHash?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeneralSettings {
  siteName: string;
  shortName: string;
  navbarSubtitle: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  whatsappUrl?: string;
  address: string;
  mapsUrl?: string;
  instagramHandle: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
  registrationButtonLabel: string;
  logoEmblemUrl: string;
  logoFullUrl: string;
  splashBadgeText: string;
  splashTitle: string;
  splashHighlight: string;
  splashSubtitle: string;
  splashLoadingText: string;
  splashSkipText: string;
  footerExploreTitle: string;
  footerServicesTitle: string;
  footerContactTitle: string;
  footerCopyrightText?: string;
  footerBottomNote: string;
  navLabels: {
    home: string;
    about: string;
    members: string;
    programs: string;
    events: string;
    news: string;
    literacy: string;
    gallery: string;
    contact: string;
    achievements: string;
    mascot: string;
    recruitment: string;
  };
}

export interface HeroSettings {
  badgeText: string;
  headline: string;
  highlightText: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  mascotGreeting: string;
  visionLinkLabel: string;
  mascotBadgeTag: string;
  mascotBadgeTitle: string;
  mascotPoseBtnLabel: string;
  mascotImageUrl: string;
}

export interface LogoMeaningItem {
  id: string;
  symbol: string;
  title: string;
  description: string;
  accentColor: string;
}

export interface AdvisorItem {
  id: string;
  name: string;
  roleLabel: string;
  institution: string;
  nip?: string;
}

export interface AboutSettings {
  historyTitle: string;
  historyParagraphs: string[];
  vision: string;
  missions: string[];
  logoMeanings: LogoMeaningItem[];
  advisors?: AdvisorItem[];
}

export interface StatsSettings {
  activeMembers: number;
  activeMembersLabel: string;
  activeMembersSub: string;
  totalPrograms: number;
  totalProgramsLabel: string;
  totalProgramsSub: string;
  partnerSchools: number;
  partnerSchoolsLabel: string;
  partnerSchoolsSub: string;
  beneficiariesCount: number;
  beneficiariesLabel: string;
  beneficiariesSub: string;
  foundedYear: number;
}

export interface RecruitmentRequirement {
  id: string;
  title: string;
  detail: string;
}

export interface RecruitmentTimelineItem {
  id: string;
  phase: string;
  dateRange: string;
  description: string;
  isCurrent?: boolean;
}

export interface RecruitmentFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface RecruitmentSettings {
  isOpen: boolean;
  statusLabel: string;
  periodLabel: string;
  formUrl: string;
  headline: string;
  description: string;
  bannerNotice: string;
  ctaLabel: string;
  benefitsBadge: string;
  benefitsTitle: string;
  requirementsBadge: string;
  requirementsTitle: string;
  timelineBadge: string;
  timelineTitle: string;
  faqBadge: string;
  faqTitle: string;
  timelineActiveBadge?: string;
  scholarshipBenefits: string[];
  requirements: RecruitmentRequirement[];
  timeline: RecruitmentTimelineItem[];
  faqs: RecruitmentFaqItem[];
}

export interface PartnerItem {
  id: string;
  name: string;
  shortName: string;
  role: string;
  description: string;
  logoUrl?: string;
  isPlaceholder: boolean;
  placeholderBadgeText?: string;
  websiteUrl?: string;
}

export interface MascotPoseItem {
  id: string;
  label: string;
  imageUrl: string;
  detail: string;
}

export interface MascotTipItem {
  text: string;
  href: string;
}

export interface MascotSettings {
  name: string;
  subtitle: string;
  heroIntroText: string;
  exploreBadge: string;
  exploreTitle: string;
  philosophyTitle: string;
  philosophyText: string;
  uniformTitle: string;
  uniformText: string;
  assistantName: string;
  assistantAvatarUrl: string;
  assistantTips: MascotTipItem[];
  poses: MascotPoseItem[];
}

export interface PageHeroText {
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  breadcrumbLabel: string;
}

export interface MemberPeriodConfig {
  period: string;
  status: "active" | "coming_soon" | "archived";
  badgeLabel: string;
  comingSoonTitle?: string;
  comingSoonDescription?: string;
  comingSoonNote?: string;
}

export interface PagesSettings {
  home: {
    countdownBadge: string;
    countdownBtnLabel: string;
    programsBadge: string;
    programsTitle: string;
    programsHighlight: string;
    programsSubtitle: string;
    programsCtaLabel: string;
    newsBadge: string;
    newsTitle: string;
    newsHighlight: string;
    newsCtaLabel: string;
    literacyBadge: string;
    literacyTitle: string;
    literacyHighlight: string;
    literacySubtitle: string;
    literacyCtaLabel: string;
    showcaseBadge: string;
    showcaseTitle: string;
    showcaseCtaLabel: string;
    instagramBannerBadge: string;
    instagramBannerTitle: string;
    instagramBannerSubtitle: string;
    instagramBannerCta: string;
    partnersBadge: string;
    partnersTitle: string;
    recruitmentPrimaryBtnLabel: string;
    recruitmentSecondaryBtnLabel: string;
  };
  tentang: PageHeroText & {
    historyBadge: string;
    logoCardTitle: string;
    logoCardCaption: string;
    visionBadge: string;
    visionFooterTag: string;
    visionFooterLinkLabel: string;
    missionBadge: string;
    missionHeading: string;
    logoMeaningsBadge: string;
    logoMeaningsTitle: string;
    logoMeaningsHighlight: string;
    partnersTitle: string;
    partnersSubtitle: string;
    partnersCtaLabel: string;
  };
  pengurus: PageHeroText & {
    orgChartBadge?: string;
    orgChartTitle?: string;
    orgChartSubtitle?: string;
    orgChartPatronTitle?: string;
    orgChartPatronSub?: string;
    memberPeriods: MemberPeriodConfig[];
  };
  program: PageHeroText;
  agenda: PageHeroText;
  berita: PageHeroText;
  literasi: PageHeroText & {
    bannerBadge: string;
    bannerTitle: string;
    bannerSubtitle: string;
  };
  rekrutmen: PageHeroText;
  galeri: PageHeroText;
  prestasi: PageHeroText & {
    achievementsBadge: string;
    achievementsTitle: string;
    testimonialsBadge: string;
    testimonialsTitle: string;
  };
  maskot: PageHeroText;
  kontak: PageHeroText & {
    officeTitle: string;
    hoursTitle: string;
    hoursDescription: string;
    formTitle: string;
    formSubtitle: string;
    successTitle?: string;
    successMessage?: string;
    submitLabel?: string;
    mapsLabel?: string;
    whatsappLabel?: string;
  };
}

export interface SiteSettings {
  general: GeneralSettings;
  hero: HeroSettings;
  about: AboutSettings;
  stats: StatsSettings;
  recruitment: RecruitmentSettings;
  partners: PartnerItem[];
  pages: PagesSettings;
  mascot: MascotSettings;
}

export interface Division {
  id: string;
  name: string;
  slug: string;
  shortLabel: string;
  description: string;
  headName: string;
  iconName: string;
  accentColor: string;
  sortOrder: number;
}

export interface Member {
  id: string;
  fullName: string;
  roleTitle: string;
  divisionId?: string;
  divisionName: string;
  department: string;
  cohortPeriod: string;
  photoUrl?: string;
  instagramUrl?: string;
  bio?: string;
  isBph: boolean;
  sortOrder: number;
  isPublished: boolean;
}

export interface Program {
  id: string;
  title: string;
  slug: string;
  category: string;
  divisionName: string;
  summary: string;
  description: string;
  location: string;
  eventDate: string;
  participantCount: number;
  impactMetric: string;
  coverImage: string;
  galleryUrls: string[];
  isFeatured: boolean;
  isPublished: boolean;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  eventDate: string;
  endDate?: string;
  location: string;
  category: string;
  status: EventStatus;
  registrationUrl?: string;
  isHighlight: boolean;
  isPublished: boolean;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  coverImage: string;
  status: PostStatus;
  publishedAt?: string;
  scheduledFor?: string;
  authorId?: string;
  authorName: string;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LiteracyArticle {
  id: string;
  title: string;
  slug: string;
  topic: string;
  summary: string;
  content: string;
  infographicUrl?: string;
  readTimeMinutes: number;
  isPublished: boolean;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
  mediaType?: "image" | "video";
}

export interface GalleryItem {
  id: string;
  slug?: string;
  title: string;
  activityName: string;
  location?: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  thumbnailUrl?: string;
  caption: string;
  capturedDate: string;
  photos?: GalleryPhoto[];
  isPublished: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  recipient: string;
  year: string;
  level: string;
  description: string;
  imageUrl?: string;
  isPublished: boolean;
}

export interface Testimonial {
  id: string;
  personName: string;
  roleLabel: string;
  cohort: string;
  quote: string;
  avatarUrl?: string;
  isPublished: boolean;
}

export interface MessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  senderAffiliation?: string;
  category: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  altText?: string;
  uploadedBy?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId?: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ─────────── Form Builder ───────────
export type FormFieldType =
  | "short_text"
  | "paragraph"
  | "multiple_choice"
  | "checkbox"
  | "dropdown"
  | "date"
  | "time"
  | "number"
  | "file"
  | "section_header";

export type FormStatus = "draft" | "published" | "closed";

export interface FormFieldOption {
  id: string;
  label: string;
}

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  required: boolean;
  options?: FormFieldOption[];
  sortOrder: number;
}

export type EmailCollectionMode = "none" | "input" | "google_verified";

export interface FormItem {
  id: string;
  code?: string;
  slug: string;
  title: string;
  description?: string;
  status: FormStatus;
  fields: FormField[];
  isActive: boolean;
  acceptingResponses: boolean;
  confirmationMessage: string;
  limitOneResponsePerUser: boolean;
  showProgressBar: boolean;
  shuffleQuestions: boolean;
  enableDeadline?: boolean;
  closeAt?: string;
  enableResponseLimit?: boolean;
  maxResponses?: number;
  closedMessage?: string;
  emailCollectionMode?: EmailCollectionMode;
  allowResponseCopy?: boolean;
  autoSendResponseCopy?: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FormResponse {
  id: string;
  formId: string;
  answers: Record<string, string | string[]>;
  submitterName?: string;
  submitterEmail?: string;
  responderKey?: string;
  emailVerified?: boolean;
  copyRequested?: boolean;
  copySent?: boolean;
  submittedAt: string;
}

// ─────────── Voting System ───────────
export type VoteStatus = "draft" | "published" | "closed";
export type VoteSelectionMode = "single" | "multiple";
export type VoteNameInputMode = "free" | "member_required" | "free_flag_non_member";

export interface VoteOption {
  id: string;
  label: string;
  photoUrl?: string;
  description?: string;
  sortOrder: number;
}

export interface VoteItem {
  id: string;
  code?: string;
  slug: string;
  title: string;
  description?: string;
  coverImage?: string;
  status: VoteStatus;
  selectionMode: VoteSelectionMode;
  maxSelections: number;
  nameInputMode: VoteNameInputMode;
  shuffleOptions: boolean;
  announceWinner: boolean;
  opensAt?: string;
  closesAt?: string;
  maxRespondents?: number;
  options: VoteOption[];
  publishedAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VoteResponseItem {
  id: string;
  voteId: string;
  voterName: string;
  normalizedName: string;
  memberId?: string;
  isMemberMatch: boolean;
  optionIds: string[];
  responderToken?: string;
  deviceHash?: string;
  status: "valid" | "removed";
  flagged: boolean;
  flagReason?: string;
  createdAt: string;
  removedAt?: string;
  removedBy?: string;
}

export interface VoteMemberSuggestion {
  id: string;
  fullName: string;
  divisionName: string;
}

// ─────────── Attendance System ───────────
export type AttendanceSessionStatus = "draft" | "published" | "closed";
export type AttendanceStatus = "hadir" | "sakit" | "izin" | "alpa";
export type AttendanceWarningLevel = "Aman" | "SP 1" | "SP 2" | "SP 3";
export type AttendanceParticipantSource = "active_members" | "divisions" | "manual";

export interface AttendanceParticipantItem {
  participantKey: string;
  memberId?: string;
  participantId?: string;
  fullName: string;
  divisionName: string;
  roleTitle: string;
  sortOrder?: number;
}

export interface AttendanceSession {
  id: string;
  code?: string;
  agendaCode?: string;
  slug: string;
  title: string;
  description?: string;
  eventDate: string;
  location?: string;
  opensAt?: string;
  closesAt?: string;
  lateAfter?: string;
  pinEnabled: boolean;
  pinHash?: string;
  requireProof: boolean;
  allowEdit: boolean;
  participantSource: AttendanceParticipantSource;
  selectedDivisions: string[];
  activePeriod: string;
  status: AttendanceSessionStatus;
  manualParticipants?: AttendanceParticipantItem[];
  publishedAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceHistoryEntry {
  id: string;
  recordId: string;
  sessionId: string;
  previousStatus?: AttendanceStatus;
  nextStatus: AttendanceStatus;
  previousNotes?: string;
  nextNotes?: string;
  changedByAdmin: boolean;
  actorName?: string;
  changedAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  memberId?: string;
  participantId?: string;
  participantKey: string;
  participantName: string;
  divisionName: string;
  roleTitle: string;
  status: AttendanceStatus;
  notes: string;
  proofUrl?: string;
  isLate: boolean;
  deviceHash?: string;
  editedByAdmin: boolean;
  history?: AttendanceHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CmsDatabase {
  settings: SiteSettings;
  profiles: AdminProfile[];
  divisions: Division[];
  members: Member[];
  programs: Program[];
  events: EventItem[];
  posts: Post[];
  literacyArticles: LiteracyArticle[];
  galleryItems: GalleryItem[];
  achievements: Achievement[];
  testimonials: Testimonial[];
  messages: MessageItem[];
  mediaAssets: MediaAsset[];
  auditLogs: AuditLog[];
  forms: FormItem[];
  formResponses: FormResponse[];
  votes: VoteItem[];
  voteResponses: VoteResponseItem[];
  attendanceSessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
}

