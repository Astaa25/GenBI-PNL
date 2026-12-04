import crypto from "node:crypto";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import { mergeSiteSettings } from "@/lib/cms/settings-merge";
import { slugify, sortEventsByProximity } from "@/lib/utils";
import type {
  Achievement,
  AdminProfile,
  AdminRole,
  AuditLog,
  CmsDatabase,
  Division,
  EventItem,
  GalleryItem,
  LiteracyArticle,
  MediaAsset,
  Member,
  MessageItem,
  MessageStatus,
  Post,
  Program,
  SiteSettings,
  Testimonial,
} from "@/lib/types";

function isPostVisibleToPublic(post: Post): boolean {
  const now = Date.now();
  if (post.status === "published") {
    if (!post.publishedAt) return true;
    return new Date(post.publishedAt).getTime() <= now;
  }
  if (post.status === "scheduled" && post.scheduledFor) {
    return new Date(post.scheduledFor).getTime() <= now;
  }
  return false;
}

async function appendLocalAuditLog(
  db: CmsDatabase,
  actor: AdminProfile,
  action: string,
  entityType: string,
  entityId: string | undefined,
  summary: string
) {
  const entry: AuditLog = {
    id: `log-${crypto.randomUUID()}`,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs = [entry, ...db.auditLogs].slice(0, 200);
}

async function insertSupabaseAuditLog(
  actor: AdminProfile,
  action: string,
  entityType: string,
  entityId: string | undefined,
  summary: string
) {
  const supabase = await createSupabaseServerClient();
  await supabase.from("audit_logs").insert({
    actor_id: actor.id,
    actor_name: actor.fullName,
    actor_role: actor.role,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    summary,
  });
}

// ============================================================================
// READ OPERATIONS
// ============================================================================

export async function getPublicSettingsCookieFree(): Promise<SiteSettings> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    return db.settings;
  }

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const res = await fetch(`${url}/rest/v1/site_settings?select=key,value`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return mergeSiteSettings();
    const rows = (await res.json()) as Array<{ key: keyof SiteSettings; value: unknown }>;
    const partial: Partial<Record<keyof SiteSettings, unknown>> = {};
    for (const row of rows) {
      partial[row.key] = row.value;
    }
    return mergeSiteSettings(partial);
  } catch {
    return mergeSiteSettings();
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    return db.settings;
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("site_settings").select("key, value");
  const partial: Partial<Record<keyof SiteSettings, unknown>> = {};
  if (data) {
    for (const row of data) {
      partial[row.key as keyof SiteSettings] = row.value;
    }
  }
  return mergeSiteSettings(partial);
}

export async function getPublicCmsData(): Promise<
  Omit<CmsDatabase, "profiles" | "messages" | "mediaAssets" | "auditLogs">
> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    return {
      settings: db.settings,
      divisions: [...db.divisions].sort((a, b) => a.sortOrder - b.sortOrder),
      members: db.members
        .filter((m) => m.isPublished)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      programs: db.programs.filter((p) => p.isPublished),
      events: sortEventsByProximity(db.events.filter((e) => e.isPublished)),
      posts: db.posts
        .filter(isPostVisibleToPublic)
        .sort(
          (a, b) =>
            new Date(b.publishedAt ?? b.createdAt).getTime() -
            new Date(a.publishedAt ?? a.createdAt).getTime()
        ),
      literacyArticles: db.literacyArticles.filter((a) => a.isPublished),
      galleryItems: db.galleryItems.filter((g) => g.isPublished),
      achievements: db.achievements.filter((a) => a.isPublished),
      testimonials: db.testimonials.filter((t) => t.isPublished),
      forms: (db.forms ?? []).filter((f) => f.isActive),
      formResponses: [],
      votes: [],
      voteResponses: [],
      attendanceSessions: [],
      attendanceRecords: [],
    };
  }

  const supabase = await createSupabaseServerClient();
  const [
    settings,
    divisionsRes,
    membersRes,
    programsRes,
    eventsRes,
    postsRes,
    literacyRes,
    galleryRes,
    achievementsRes,
    testimonialsRes,
  ] = await Promise.all([
    getSiteSettings(),
    supabase.from("divisions").select("*").order("sort_order"),
    supabase.from("members").select("*").eq("is_published", true).order("sort_order"),
    supabase.from("programs").select("*").eq("is_published", true).order("event_date", { ascending: false }),
    supabase.from("events").select("*").eq("is_published", true).order("event_date"),
    supabase.from("posts").select("*").order("published_at", { ascending: false }),
    supabase.from("literacy_articles").select("*").eq("is_published", true).order("created_at", { ascending: false }),
    supabase.from("gallery_items").select("*").eq("is_published", true).order("captured_date", { ascending: false }),
    supabase.from("achievements").select("*").eq("is_published", true).order("year", { ascending: false }),
    supabase.from("testimonials").select("*").eq("is_published", true),
  ]);

  const mappedPosts: Post[] = (postsRes.data ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content: p.content,
    category: p.category,
    tags: p.tags ?? [],
    coverImage: p.cover_image || "/images/covers/genbi-mengajar.svg",
    status: p.status,
    publishedAt: p.published_at ?? undefined,
    scheduledFor: p.scheduled_for ?? undefined,
    authorId: p.author_id ?? undefined,
    authorName: p.author_name,
    viewsCount: p.views_count ?? 0,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }));

  return {
    settings,
    divisions: (divisionsRes.data ?? []).map((d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      shortLabel: d.short_label,
      description: d.description,
      headName: d.head_name ?? "",
      iconName: d.icon_name,
      accentColor: d.accent_color,
      sortOrder: d.sort_order,
    })),
    members: (membersRes.data ?? []).map((m) => ({
      id: m.id,
      fullName: m.full_name,
      roleTitle: m.role_title,
      divisionId: m.division_id ?? undefined,
      divisionName: m.division_name,
      department: m.department ?? "",
      cohortPeriod: m.cohort_period,
      photoUrl: m.photo_url ?? undefined,
      instagramUrl: m.instagram_url ?? undefined,
      bio: m.bio ?? undefined,
      isBph: m.is_bph,
      sortOrder: m.sort_order,
      isPublished: m.is_published,
    })),
    programs: (programsRes.data ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category,
      divisionName: p.division_name,
      summary: p.summary,
      description: p.description,
      location: p.location ?? "",
      eventDate: p.event_date ?? "",
      participantCount: p.participant_count ?? 0,
      impactMetric: p.impact_metric ?? "",
      coverImage: p.cover_image || "/images/covers/genbi-mengajar.svg",
      galleryUrls: Array.isArray(p.gallery_urls) ? p.gallery_urls : [],
      isFeatured: p.is_featured,
      isPublished: p.is_published,
    })),
    events: sortEventsByProximity(
      (eventsRes.data ?? []).map((e) => ({
        id: e.id,
        title: e.title,
        slug: e.slug,
        description: e.description,
        eventDate: e.event_date,
        endDate: e.end_date ?? undefined,
        location: e.location,
        category: e.category,
        status: e.status as EventItem["status"],
        registrationUrl: e.registration_url ?? undefined,
        isHighlight: e.is_highlight,
        isPublished: e.is_published,
      }))
    ),
    posts: mappedPosts.filter(isPostVisibleToPublic),
    literacyArticles: (literacyRes.data ?? []).map((l) => ({
      id: l.id,
      title: l.title,
      slug: l.slug,
      topic: l.topic,
      summary: l.summary,
      content: l.content,
      infographicUrl: l.infographic_url ?? undefined,
      readTimeMinutes: l.read_time_minutes ?? 4,
      isPublished: l.is_published,
      createdAt: l.created_at,
    })),
    galleryItems: (galleryRes.data ?? []).map((g) => ({
      id: g.id,
      slug: g.slug ?? slugify(g.title),
      title: g.title,
      activityName: g.activity_name,
      location: g.location ?? undefined,
      mediaType: g.media_type,
      mediaUrl: g.media_url,
      thumbnailUrl: g.thumbnail_url ?? undefined,
      caption: g.caption ?? "",
      capturedDate: g.captured_date ?? "",
      photos: Array.isArray(g.photos) && g.photos.length > 0
        ? g.photos
        : [{ id: `${g.id}-cover`, url: g.media_url, caption: g.caption ?? "", mediaType: g.media_type }],
      isPublished: g.is_published,
    })),
    achievements: (achievementsRes.data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      recipient: a.recipient,
      year: a.year,
      level: a.level,
      description: a.description ?? "",
      imageUrl: a.image_url ?? undefined,
      isPublished: a.is_published,
    })),
    testimonials: (testimonialsRes.data ?? []).map((t) => ({
      id: t.id,
      personName: t.person_name,
      roleLabel: t.role_label,
      cohort: t.cohort,
      quote: t.quote,
      avatarUrl: t.avatar_url ?? undefined,
      isPublished: t.is_published,
    })),
    forms: [],
    formResponses: [],
    votes: [],
    voteResponses: [],
    attendanceSessions: [],
    attendanceRecords: [],
  };
}

export async function getAdminCmsData(): Promise<CmsDatabase> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    return {
      ...db,
      events: sortEventsByProximity(db.events),
    };
  }

  const supabase = await createSupabaseServerClient();
  const [
    publicData,
    allMembersRes,
    allProgramsRes,
    allEventsRes,
    allPostsRes,
    allLiteracyRes,
    allGalleryRes,
    messagesRes,
    mediaRes,
    profilesRes,
    auditRes,
  ] = await Promise.all([
    getPublicCmsData(),
    supabase.from("members").select("*").order("sort_order"),
    supabase.from("programs").select("*").order("event_date", { ascending: false }),
    supabase.from("events").select("*").order("event_date", { ascending: false }),
    supabase.from("posts").select("*").order("created_at", { ascending: false }),
    supabase.from("literacy_articles").select("*").order("created_at", { ascending: false }),
    supabase.from("gallery_items").select("*").order("created_at", { ascending: false }),
    supabase.from("messages").select("*").order("created_at", { ascending: false }),
    supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("*").order("created_at"),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  return {
    settings: publicData.settings,
    divisions: publicData.divisions,
    achievements: publicData.achievements,
    testimonials: publicData.testimonials,
    members: (allMembersRes.data ?? []).map((m) => ({
      id: m.id,
      fullName: m.full_name,
      roleTitle: m.role_title,
      divisionId: m.division_id ?? undefined,
      divisionName: m.division_name,
      department: m.department ?? "",
      cohortPeriod: m.cohort_period,
      photoUrl: m.photo_url ?? undefined,
      instagramUrl: m.instagram_url ?? undefined,
      bio: m.bio ?? undefined,
      isBph: m.is_bph,
      sortOrder: m.sort_order,
      isPublished: m.is_published,
    })),
    programs: (allProgramsRes.data ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category,
      divisionName: p.division_name,
      summary: p.summary,
      description: p.description,
      location: p.location ?? "",
      eventDate: p.event_date ?? "",
      participantCount: p.participant_count ?? 0,
      impactMetric: p.impact_metric ?? "",
      coverImage: p.cover_image || "/images/covers/genbi-mengajar.svg",
      galleryUrls: Array.isArray(p.gallery_urls) ? p.gallery_urls : [],
      isFeatured: p.is_featured,
      isPublished: p.is_published,
    })),
    events: sortEventsByProximity(
      (allEventsRes.data ?? []).map((e) => ({
        id: e.id,
        title: e.title,
        slug: e.slug,
        description: e.description,
        eventDate: e.event_date,
        endDate: e.end_date ?? undefined,
        location: e.location,
        category: e.category,
        status: e.status as EventItem["status"],
        registrationUrl: e.registration_url ?? undefined,
        isHighlight: e.is_highlight,
        isPublished: e.is_published,
      }))
    ),
    posts: (allPostsRes.data ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      content: p.content,
      category: p.category,
      tags: p.tags ?? [],
      coverImage: p.cover_image || "/images/covers/genbi-mengajar.svg",
      status: p.status,
      publishedAt: p.published_at ?? undefined,
      scheduledFor: p.scheduled_for ?? undefined,
      authorId: p.author_id ?? undefined,
      authorName: p.author_name,
      viewsCount: p.views_count ?? 0,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    })),
    literacyArticles: (allLiteracyRes.data ?? []).map((l) => ({
      id: l.id,
      title: l.title,
      slug: l.slug,
      topic: l.topic,
      summary: l.summary,
      content: l.content,
      infographicUrl: l.infographic_url ?? undefined,
      readTimeMinutes: l.read_time_minutes ?? 4,
      isPublished: l.is_published,
      createdAt: l.created_at,
    })),
    galleryItems: (allGalleryRes.data ?? []).map((g) => ({
      id: g.id,
      slug: g.slug ?? slugify(g.title),
      title: g.title,
      activityName: g.activity_name,
      location: g.location ?? undefined,
      mediaType: g.media_type,
      mediaUrl: g.media_url,
      thumbnailUrl: g.thumbnail_url ?? undefined,
      caption: g.caption ?? "",
      capturedDate: g.captured_date ?? "",
      photos: Array.isArray(g.photos) && g.photos.length > 0
        ? g.photos
        : [{ id: `${g.id}-cover`, url: g.media_url, caption: g.caption ?? "", mediaType: g.media_type }],
      isPublished: g.is_published,
    })),
    messages: (messagesRes.data ?? []).map((msg) => ({
      id: msg.id,
      senderName: msg.sender_name,
      senderEmail: msg.sender_email,
      senderAffiliation: msg.sender_affiliation ?? undefined,
      category: msg.category,
      subject: msg.subject,
      message: msg.message,
      status: msg.status,
      createdAt: msg.created_at,
    })),
    mediaAssets: (mediaRes.data ?? []).map((m) => ({
      id: m.id,
      fileName: m.file_name,
      fileUrl: m.file_url,
      mimeType: m.mime_type,
      sizeBytes: m.size_bytes,
      altText: m.alt_text ?? undefined,
      uploadedBy: m.uploaded_by ?? undefined,
      createdAt: m.created_at,
    })),
    profiles: (profilesRes.data ?? []).map((p) => ({
      id: p.id,
      email: p.email,
      fullName: p.full_name,
      role: p.role as AdminRole,
      avatarUrl: p.avatar_url ?? undefined,
      divisionLabel: p.division_label ?? undefined,
      isActive: p.is_active,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    })),
    auditLogs: (auditRes.data ?? []).map((a) => ({
      id: a.id,
      actorId: a.actor_id ?? undefined,
      actorName: a.actor_name,
      actorRole: a.actor_role,
      action: a.action,
      entityType: a.entity_type,
      entityId: a.entity_id ?? undefined,
      summary: a.summary,
      metadata: a.metadata ?? undefined,
      createdAt: a.created_at,
    })),
    forms: [],
    formResponses: [],
    votes: [],
    voteResponses: [],
    attendanceSessions: [],
    attendanceRecords: [],
  };
}

// ============================================================================
// MUTATIONS
// ============================================================================

export async function createContactMessage(
  input: Omit<MessageItem, "id" | "status" | "createdAt">
): Promise<MessageItem> {
  const newItem: MessageItem = {
    ...input,
    id: `msg-${crypto.randomUUID()}`,
    status: "unread",
    createdAt: new Date().toISOString(),
  };

  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.messages = [newItem, ...db.messages];
    await writeLocalDatabase(db);
    return newItem;
  }

  const supabase = await createSupabaseServerClient();
  const id = crypto.randomUUID();
  const { error } = await supabase.from("messages").insert({
    id,
    sender_name: input.senderName,
    sender_email: input.senderEmail,
    sender_affiliation: input.senderAffiliation || null,
    category: input.category,
    subject: input.subject,
    message: input.message,
    status: "unread",
  });

  if (error) throw new Error(error.message);
  return {
    id,
    senderName: input.senderName,
    senderEmail: input.senderEmail,
    senderAffiliation: input.senderAffiliation || undefined,
    category: input.category,
    subject: input.subject,
    message: input.message,
    status: "unread",
    createdAt: newItem.createdAt,
  };
}

export async function updateMessageStatus(
  id: string,
  status: MessageStatus,
  actor: AdminProfile
): Promise<void> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.messages = db.messages.map((m) => (m.id === id ? { ...m, status } : m));
    await appendLocalAuditLog(db, actor, "UPDATE_MESSAGE", "message", id, `Mengubah status pesan menjadi ${status}`);
    await writeLocalDatabase(db);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("messages").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPDATE_MESSAGE", "message", id, `Mengubah status pesan menjadi ${status}`);
}

export async function saveSiteSettingsSection<K extends keyof SiteSettings>(
  section: K,
  value: SiteSettings[K],
  actor: AdminProfile
): Promise<SiteSettings[K]> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.settings = { ...db.settings, [section]: value };
    await appendLocalAuditLog(
      db,
      actor,
      "UPDATE_SETTINGS",
      section,
      section,
      `Memperbarui pengaturan situs (${section})`
    );
    await writeLocalDatabase(db);
    return value;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("site_settings").upsert({
    key: section,
    value,
    updated_at: new Date().toISOString(),
    updated_by: actor.id,
  });
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(
    actor,
    "UPDATE_SETTINGS",
    section,
    section,
    `Memperbarui pengaturan situs (${section})`
  );
  return value;
}

export async function upsertPost(
  input: Omit<Post, "id" | "viewsCount" | "createdAt" | "updatedAt"> & { id?: string },
  actor: AdminProfile
): Promise<Post> {
  const safeStatus = input.status;

  const now = new Date().toISOString();
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  const publishedAt =
    safeStatus === "published" ? input.publishedAt || now : input.publishedAt;

  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const existingIndex = input.id ? db.posts.findIndex((p) => p.id === input.id) : -1;
    if (existingIndex >= 0) {
      const existing = db.posts[existingIndex];
      const updated: Post = {
        ...existing,
        ...input,
        slug: resolvedSlug,
        status: safeStatus,
        publishedAt,
        updatedAt: now,
      };
      db.posts[existingIndex] = updated;
      await appendLocalAuditLog(db, actor, "UPDATE_POST", "post", updated.id, `Memperbarui artikel "${updated.title}" (${safeStatus})`);
      await writeLocalDatabase(db);
      return updated;
    }

    const created: Post = {
      id: `post-${crypto.randomUUID()}`,
      title: input.title,
      slug: resolvedSlug,
      excerpt: input.excerpt,
      content: input.content,
      category: input.category,
      tags: input.tags,
      coverImage: input.coverImage,
      status: safeStatus,
      publishedAt,
      scheduledFor: input.scheduledFor || undefined,
      authorId: actor.id,
      authorName: input.authorName || actor.fullName,
      viewsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    db.posts = [created, ...db.posts];
    await appendLocalAuditLog(db, actor, "CREATE_POST", "post", created.id, `Membuat artikel "${created.title}" (${safeStatus})`);
    await writeLocalDatabase(db);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const row = {
    ...(input.id ? { id: input.id } : {}),
    title: input.title,
    slug: resolvedSlug,
    excerpt: input.excerpt,
    content: input.content,
    category: input.category,
    tags: input.tags,
    cover_image: input.coverImage,
    status: safeStatus,
    published_at: publishedAt || null,
    scheduled_for: input.scheduledFor || null,
    author_id: actor.id,
    author_name: input.authorName || actor.fullName,
  };
  const { data, error } = await supabase.from("posts").upsert(row).select().single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, input.id ? "UPDATE_POST" : "CREATE_POST", "post", data.id, `Menyimpan artikel "${data.title}" (${safeStatus})`);
  return {
    id: data.id,
    title: data.title,
    slug: data.slug,
    excerpt: data.excerpt,
    content: data.content,
    category: data.category,
    tags: data.tags ?? [],
    coverImage: data.cover_image,
    status: data.status,
    publishedAt: data.published_at ?? undefined,
    scheduledFor: data.scheduled_for ?? undefined,
    authorId: data.author_id ?? undefined,
    authorName: data.author_name,
    viewsCount: data.views_count ?? 0,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function deleteEntityById(
  entity:
    | "posts"
    | "programs"
    | "events"
    | "members"
    | "divisions"
    | "messages"
    | "galleryItems"
    | "literacyArticles"
    | "mediaAssets"
    | "achievements"
    | "testimonials",
  id: string,
  actor: AdminProfile
): Promise<void> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    if (entity === "posts") db.posts = db.posts.filter((x) => x.id !== id);
    if (entity === "programs") db.programs = db.programs.filter((x) => x.id !== id);
    if (entity === "events") db.events = db.events.filter((x) => x.id !== id);
    if (entity === "members") db.members = db.members.filter((x) => x.id !== id);
    if (entity === "divisions") db.divisions = db.divisions.filter((x) => x.id !== id);
    if (entity === "messages") db.messages = db.messages.filter((x) => x.id !== id);
    if (entity === "galleryItems") db.galleryItems = db.galleryItems.filter((x) => x.id !== id);
    if (entity === "literacyArticles") db.literacyArticles = db.literacyArticles.filter((x) => x.id !== id);
    if (entity === "mediaAssets") db.mediaAssets = db.mediaAssets.filter((x) => x.id !== id);
    if (entity === "achievements") db.achievements = db.achievements.filter((x) => x.id !== id);
    if (entity === "testimonials") db.testimonials = db.testimonials.filter((x) => x.id !== id);
    await appendLocalAuditLog(db, actor, "DELETE_ENTITY", entity, id, `Menghapus item ${entity} (${id})`);
    await writeLocalDatabase(db);
    return;
  }

  const tableMap: Record<typeof entity, string> = {
    posts: "posts",
    programs: "programs",
    events: "events",
    members: "members",
    divisions: "divisions",
    messages: "messages",
    galleryItems: "gallery_items",
    literacyArticles: "literacy_articles",
    mediaAssets: "media_assets",
    achievements: "achievements",
    testimonials: "testimonials",
  };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from(tableMap[entity]).delete().eq("id", id);
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "DELETE_ENTITY", entity, id, `Menghapus item ${entity} (${id})`);
}

export async function upsertProgram(
  input: Omit<Program, "id"> & { id?: string },
  actor: AdminProfile
): Promise<Program> {
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.programs.findIndex((p) => p.id === input.id) : -1;
    const item: Program = {
      ...input,
      id: idx >= 0 ? db.programs[idx].id : `prog-${crypto.randomUUID()}`,
      slug: resolvedSlug,
    };
    if (idx >= 0) db.programs[idx] = item;
    else db.programs = [item, ...db.programs];
    await appendLocalAuditLog(db, actor, idx >= 0 ? "UPDATE_PROGRAM" : "CREATE_PROGRAM", "program", item.id, `Menyimpan program "${item.title}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("programs")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      title: input.title,
      slug: resolvedSlug,
      category: input.category,
      division_name: input.divisionName,
      summary: input.summary,
      description: input.description,
      location: input.location,
      event_date: input.eventDate || null,
      participant_count: input.participantCount,
      impact_metric: input.impactMetric,
      cover_image: input.coverImage,
      gallery_urls: input.galleryUrls,
      is_featured: input.isFeatured,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, input.id ? "UPDATE_PROGRAM" : "CREATE_PROGRAM", "program", data.id, `Menyimpan program "${data.title}"`);
  return { ...input, id: data.id, slug: data.slug };
}

export async function upsertEvent(
  input: Omit<EventItem, "id"> & { id?: string },
  actor: AdminProfile
): Promise<EventItem> {
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.events.findIndex((e) => e.id === input.id) : -1;
    const item: EventItem = {
      ...input,
      id: idx >= 0 ? db.events[idx].id : `evt-${crypto.randomUUID()}`,
      slug: resolvedSlug,
    };
    if (idx >= 0) db.events[idx] = item;
    else db.events = [item, ...db.events];
    await appendLocalAuditLog(db, actor, idx >= 0 ? "UPDATE_EVENT" : "CREATE_EVENT", "event", item.id, `Menyimpan agenda "${item.title}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      title: input.title,
      slug: resolvedSlug,
      description: input.description,
      event_date: input.eventDate,
      end_date: input.endDate || null,
      location: input.location,
      category: input.category,
      status: input.status,
      registration_url: input.registrationUrl || null,
      is_highlight: input.isHighlight,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, input.id ? "UPDATE_EVENT" : "CREATE_EVENT", "event", data.id, `Menyimpan agenda "${data.title}"`);
  return { ...input, id: data.id, slug: data.slug };
}

export async function upsertMember(
  input: Omit<Member, "id"> & { id?: string },
  actor: AdminProfile
): Promise<Member> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.members.findIndex((m) => m.id === input.id) : -1;
    const item: Member = {
      ...input,
      id: idx >= 0 ? db.members[idx].id : `mem-${crypto.randomUUID()}`,
    };
    if (idx >= 0) db.members[idx] = item;
    else db.members = [...db.members, item];
    await appendLocalAuditLog(db, actor, idx >= 0 ? "UPDATE_MEMBER" : "CREATE_MEMBER", "member", item.id, `Menyimpan pengurus "${item.fullName}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("members")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      full_name: input.fullName,
      role_title: input.roleTitle,
      division_id: input.divisionId || null,
      division_name: input.divisionName,
      department: input.department,
      cohort_period: input.cohortPeriod,
      photo_url: input.photoUrl || null,
      instagram_url: input.instagramUrl || null,
      bio: input.bio || null,
      is_bph: input.isBph,
      sort_order: input.sortOrder,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, input.id ? "UPDATE_MEMBER" : "CREATE_MEMBER", "member", data.id, `Menyimpan pengurus "${data.full_name}"`);
  return { ...input, id: data.id };
}

export async function upsertGalleryItem(
  input: Omit<GalleryItem, "id"> & { id?: string },
  actor: AdminProfile
): Promise<GalleryItem> {
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  const normalizedPhotos =
    input.photos && input.photos.length > 0
      ? input.photos
      : [
          {
            id: `ph-${crypto.randomUUID()}`,
            url: input.mediaUrl,
            caption: input.caption,
            mediaType: input.mediaType,
          },
        ];

  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.galleryItems.findIndex((g) => g.id === input.id) : -1;
    const item: GalleryItem = {
      ...input,
      id: idx >= 0 ? db.galleryItems[idx].id : `gal-${crypto.randomUUID()}`,
      slug: resolvedSlug,
      photos: normalizedPhotos,
    };
    if (idx >= 0) db.galleryItems[idx] = item;
    else db.galleryItems = [item, ...db.galleryItems];
    await appendLocalAuditLog(db, actor, idx >= 0 ? "UPDATE_GALLERY" : "CREATE_GALLERY", "gallery", item.id, `Menyimpan album dokumentasi "${item.title}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      slug: resolvedSlug,
      title: input.title,
      activity_name: input.activityName,
      location: input.location || null,
      media_type: input.mediaType,
      media_url: input.mediaUrl,
      thumbnail_url: input.thumbnailUrl || null,
      caption: input.caption,
      captured_date: input.capturedDate || null,
      photos: normalizedPhotos,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPSERT_GALLERY", "gallery", data.id, `Menyimpan album dokumentasi "${data.title}"`);
  return { ...input, id: data.id, slug: data.slug, photos: normalizedPhotos };
}

export async function upsertAchievement(
  input: Omit<Achievement, "id"> & { id?: string },
  actor: AdminProfile
): Promise<Achievement> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.achievements.findIndex((a) => a.id === input.id) : -1;
    const item: Achievement = {
      ...input,
      id: idx >= 0 ? db.achievements[idx].id : `ach-${crypto.randomUUID()}`,
    };
    if (idx >= 0) db.achievements[idx] = item;
    else db.achievements = [item, ...db.achievements];
    await appendLocalAuditLog(db, actor, "UPSERT_ACHIEVEMENT", "achievement", item.id, `Menyimpan prestasi "${item.title}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("achievements")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      title: input.title,
      recipient: input.recipient,
      year: input.year,
      level: input.level,
      description: input.description,
      image_url: input.imageUrl || null,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPSERT_ACHIEVEMENT", "achievement", data.id, `Menyimpan prestasi "${data.title}"`);
  return { ...input, id: data.id };
}

export async function upsertTestimonial(
  input: Omit<Testimonial, "id"> & { id?: string },
  actor: AdminProfile
): Promise<Testimonial> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.testimonials.findIndex((t) => t.id === input.id) : -1;
    const item: Testimonial = {
      ...input,
      id: idx >= 0 ? db.testimonials[idx].id : `test-${crypto.randomUUID()}`,
    };
    if (idx >= 0) db.testimonials[idx] = item;
    else db.testimonials = [item, ...db.testimonials];
    await appendLocalAuditLog(db, actor, "UPSERT_TESTIMONIAL", "testimonial", item.id, `Menyimpan testimoni "${item.personName}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("testimonials")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      person_name: input.personName,
      role_label: input.roleLabel,
      cohort: input.cohort,
      quote: input.quote,
      avatar_url: input.avatarUrl || null,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPSERT_TESTIMONIAL", "testimonial", data.id, `Menyimpan testimoni "${data.person_name}"`);
  return { ...input, id: data.id };
}

export async function upsertLiteracyArticle(
  input: Omit<LiteracyArticle, "id" | "createdAt"> & { id?: string },
  actor: AdminProfile
): Promise<LiteracyArticle> {
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.literacyArticles.findIndex((a) => a.id === input.id) : -1;
    const item: LiteracyArticle = {
      ...input,
      id: idx >= 0 ? db.literacyArticles[idx].id : `lit-${crypto.randomUUID()}`,
      slug: resolvedSlug,
      createdAt: idx >= 0 ? db.literacyArticles[idx].createdAt : new Date().toISOString(),
    };
    if (idx >= 0) db.literacyArticles[idx] = item;
    else db.literacyArticles = [item, ...db.literacyArticles];
    await appendLocalAuditLog(db, actor, "UPSERT_LITERACY", "literacy", item.id, `Menyimpan materi literasi "${item.title}"`);
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("literacy_articles")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      title: input.title,
      slug: resolvedSlug,
      topic: input.topic,
      summary: input.summary,
      content: input.content,
      infographic_url: input.infographicUrl || null,
      read_time_minutes: input.readTimeMinutes,
      is_published: input.isPublished,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPSERT_LITERACY", "literacy", data.id, `Menyimpan materi literasi "${data.title}"`);
  return { ...input, id: data.id, slug: data.slug, createdAt: data.created_at };
}

export async function recordMediaAsset(
  asset: Omit<MediaAsset, "id" | "createdAt">,
  actor: AdminProfile
): Promise<MediaAsset> {
  const created: MediaAsset = {
    ...asset,
    id: `asset-${crypto.randomUUID()}`,
    uploadedBy: actor.id,
    createdAt: new Date().toISOString(),
  };

  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.mediaAssets = [created, ...db.mediaAssets];
    await appendLocalAuditLog(db, actor, "UPLOAD_MEDIA", "media", created.id, `Mengunggah media "${created.fileName}"`);
    await writeLocalDatabase(db);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("media_assets")
    .insert({
      file_name: created.fileName,
      file_url: created.fileUrl,
      mime_type: created.mimeType,
      size_bytes: created.sizeBytes,
      alt_text: created.altText || null,
      uploaded_by: actor.id,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPLOAD_MEDIA", "media", data.id, `Mengunggah media "${data.file_name}"`);
  return { ...created, id: data.id, createdAt: data.created_at };
}

export async function createAdminProfile(
  input: {
    id?: string;
    email: string;
    fullName: string;
    role: AdminRole;
    divisionLabel?: string;
    localPasswordHash?: string;
  },
  actor: AdminProfile
): Promise<AdminProfile> {
  const now = new Date().toISOString();
  if (!(await isSupabaseSchemaReady())) {
    if (!input.localPasswordHash) {
      throw new Error("Kata sandi wajib diisi untuk membuat akun admin.");
    }
    const db = await readLocalDatabase();
    if (db.profiles.some((p) => p.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error("Email admin tersebut sudah terdaftar.");
    }
    const created: AdminProfile = {
      id: input.id || `admin-${crypto.randomUUID()}`,
      email: input.email,
      fullName: input.fullName,
      role: input.role,
      divisionLabel: input.divisionLabel,
      isActive: true,
      localPasswordHash: input.localPasswordHash,
      createdAt: now,
      updatedAt: now,
    };
    db.profiles = [...db.profiles, created];
    await appendLocalAuditLog(db, actor, "CREATE_ADMIN_USER", "profile", created.id, `Menambahkan akun admin "${created.fullName}" (${created.role})`);
    await writeLocalDatabase(db);
    return created;
  }

  if (!input.id) {
    throw new Error("Di mode Supabase, buat user di Supabase Auth terlebih dahulu lalu masukkan User UID-nya.");
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .insert({
      id: input.id,
      email: input.email,
      full_name: input.fullName,
      role: input.role,
      division_label: input.divisionLabel || null,
      is_active: true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "CREATE_ADMIN_USER", "profile", data.id, `Menambahkan akun admin "${data.full_name}" (${data.role})`);
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role as AdminRole,
    avatarUrl: data.avatar_url ?? undefined,
    divisionLabel: data.division_label ?? undefined,
    isActive: data.is_active,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function updateAdminProfileRole(
  targetId: string,
  role: AdminRole,
  isActive: boolean,
  actor: AdminProfile
): Promise<void> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.profiles = db.profiles.map((p) =>
      p.id === targetId ? { ...p, role, isActive, updatedAt: new Date().toISOString() } : p
    );
    await appendLocalAuditLog(db, actor, "UPDATE_ADMIN_ROLE", "profile", targetId, `Mengubah peran admin (${role}, aktif=${isActive})`);
    await writeLocalDatabase(db);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role, is_active: isActive })
    .eq("id", targetId);
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "UPDATE_ADMIN_ROLE", "profile", targetId, `Mengubah peran admin (${role}, aktif=${isActive})`);
}

export async function deleteAdminProfile(
  targetId: string,
  actor: AdminProfile
): Promise<void> {
  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    db.profiles = db.profiles.filter((p) => p.id !== targetId);
    await appendLocalAuditLog(db, actor, "DELETE_ADMIN_USER", "profile", targetId, `Menghapus akun admin (${targetId})`);
    await writeLocalDatabase(db);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("profiles").delete().eq("id", targetId);
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(actor, "DELETE_ADMIN_USER", "profile", targetId, `Menghapus akun admin (${targetId})`);
}

export async function upsertDivision(
  input: Omit<Division, "id"> & { id?: string },
  actor: AdminProfile
): Promise<Division> {
  const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.shortLabel || input.name);

  if (!(await isSupabaseSchemaReady())) {
    const db = await readLocalDatabase();
    const idx = input.id ? db.divisions.findIndex((d) => d.id === input.id) : -1;
    const item: Division = {
      ...input,
      id: idx >= 0 ? db.divisions[idx].id : `div-${crypto.randomUUID()}`,
      slug: resolvedSlug,
    };
    if (idx >= 0) db.divisions[idx] = item;
    else db.divisions = [...db.divisions, item];
    await appendLocalAuditLog(
      db,
      actor,
      idx >= 0 ? "UPDATE_DIVISION" : "CREATE_DIVISION",
      "division",
      item.id,
      `Menyimpan divisi "${item.name}"`
    );
    await writeLocalDatabase(db);
    return item;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("divisions")
    .upsert({
      ...(input.id ? { id: input.id } : {}),
      name: input.name,
      slug: resolvedSlug,
      short_label: input.shortLabel,
      description: input.description,
      head_name: input.headName || null,
      icon_name: input.iconName,
      accent_color: input.accentColor,
      sort_order: input.sortOrder,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await insertSupabaseAuditLog(
    actor,
    input.id ? "UPDATE_DIVISION" : "CREATE_DIVISION",
    "division",
    data.id,
    `Menyimpan divisi "${data.name}"`
  );
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    shortLabel: data.short_label,
    description: data.description,
    headName: data.head_name ?? "",
    iconName: data.icon_name,
    accentColor: data.accent_color,
    sortOrder: data.sort_order,
  };
}

