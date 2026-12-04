import fs from "node:fs/promises";
import path from "node:path";
import { INITIAL_CMS_DATA } from "@/lib/seed-data";
import { mergeSiteSettings } from "@/lib/cms/settings-merge";
import type { CmsDatabase } from "@/lib/types";

function getDataPaths() {
  const dir = process.env.GENBI_LOCAL_DATA_DIR || path.join(process.cwd(), "data");
  return {
    dataDir: dir,
    dataFile: path.join(dir, "local-cms.json"),
  };
}

let writeQueue: Promise<void> = Promise.resolve();
let memoryFallback: CmsDatabase | null = null;

function cloneSeed(): CmsDatabase {
  return structuredClone(INITIAL_CMS_DATA);
}

export async function readLocalDatabase(): Promise<CmsDatabase> {
  if (memoryFallback) {
    return structuredClone(memoryFallback);
  }

  const { dataDir, dataFile } = getDataPaths();
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ dataFile, "utf-8");
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    const seed = cloneSeed();
    return {
      settings: mergeSiteSettings(parsed.settings),
      profiles: parsed.profiles ?? seed.profiles,
      divisions: parsed.divisions ?? seed.divisions,
      members: parsed.members ?? seed.members,
      programs: parsed.programs ?? seed.programs,
      events: parsed.events ?? seed.events,
      posts: parsed.posts ?? seed.posts,
      literacyArticles: parsed.literacyArticles ?? seed.literacyArticles,
      galleryItems: parsed.galleryItems ?? seed.galleryItems,
      achievements: parsed.achievements ?? seed.achievements,
      testimonials: parsed.testimonials ?? seed.testimonials,
      messages: parsed.messages ?? seed.messages,
      mediaAssets: parsed.mediaAssets ?? seed.mediaAssets,
      auditLogs: parsed.auditLogs ?? seed.auditLogs,
      forms: parsed.forms ?? seed.forms,
      formResponses: parsed.formResponses ?? seed.formResponses,
      votes: parsed.votes ?? seed.votes,
      voteResponses: parsed.voteResponses ?? seed.voteResponses,
      attendanceSessions: parsed.attendanceSessions ?? seed.attendanceSessions,
      attendanceRecords: parsed.attendanceRecords ?? seed.attendanceRecords,
    };
  } catch {
    const seed = cloneSeed();
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ dataDir, { recursive: true });
      await fs.writeFile(/*turbopackIgnore: true*/ dataFile, JSON.stringify(seed, null, 2), "utf-8");
    } catch {
      memoryFallback = seed;
    }
    return seed;
  }
}

export async function writeLocalDatabase(nextData: CmsDatabase): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    const { dataDir, dataFile } = getDataPaths();
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ dataDir, { recursive: true });
      const tmpFile = path.join(dataDir, `local-cms.${Date.now()}.tmp`);
      await fs.writeFile(/*turbopackIgnore: true*/ tmpFile, JSON.stringify(nextData, null, 2), "utf-8");
      await fs.rename(/*turbopackIgnore: true*/ tmpFile, dataFile);
      memoryFallback = null;
    } catch {
      memoryFallback = structuredClone(nextData);
    }
  });
  return writeQueue;
}

