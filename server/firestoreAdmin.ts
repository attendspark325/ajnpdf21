import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getFirebaseAdminEnvConfig } from './env.js';
import type { CmsFaqItem } from './seoValidation.js';

export interface FirestorePostDocument {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  faq: CmsFaqItem[];
  relatedToolPath: string;
  relatedToolName: string;
  status: 'draft' | 'published';
  author: string;
  publishedAt: string | null;
  modifiedAt: string;
  createdAt: string;
}

export interface FirestoreActivityDocument {
  id: string;
  action: string;
  entityType: string;
  entityRef: string | null;
  summary: string;
  createdAt: string;
}

let cachedDb: Firestore | null = null;
let cachedConfigKey = '';

export function isFirestoreAdminConfigured(): boolean {
  return Boolean(getFirebaseAdminEnvConfig());
}

export function getFirestoreAdminDb(): Firestore | null {
  const cfg = getFirebaseAdminEnvConfig();
  if (!cfg) {
    return null;
  }

  const nextKey = `${cfg.projectId}|${cfg.clientEmail}|${cfg.databaseId}`;
  if (cachedDb && cachedConfigKey === nextKey) {
    return cachedDb;
  }

  try {
    const app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId: cfg.projectId,
            clientEmail: cfg.clientEmail,
            privateKey: cfg.privateKey,
          }),
          projectId: cfg.projectId,
        });

    cachedDb =
      cfg.databaseId && cfg.databaseId !== '(default)'
        ? getFirestore(app, cfg.databaseId)
        : getFirestore(app);
    cachedConfigKey = nextKey;
    return cachedDb;
  } catch (err) {
    console.error('[AJN Firestore] Failed to initialize Firebase Admin SDK:', err);
    return null;
  }
}

function normalizeFaq(raw: unknown): CmsFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const question = typeof rec.question === 'string' ? rec.question.trim() : '';
      const answer = typeof rec.answer === 'string' ? rec.answer.trim() : '';
      return question && answer ? { question, answer } : null;
    })
    .filter((item): item is CmsFaqItem => item !== null)
    .slice(0, 20);
}

function docToPost(id: string, data: Record<string, unknown>): FirestorePostDocument | null {
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!slug || !title) return null;

  const status = data.status === 'published' ? 'published' : 'draft';
  const nowIso = new Date().toISOString();

  return {
    id,
    title,
    slug,
    category: typeof data.category === 'string' && data.category.trim() ? data.category.trim() : 'Compression',
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    metaDescription: typeof data.metaDescription === 'string' ? data.metaDescription : '',
    content: typeof data.content === 'string' ? data.content : '',
    faq: normalizeFaq(data.faq),
    relatedToolPath:
      typeof data.relatedToolPath === 'string' && data.relatedToolPath.trim()
        ? data.relatedToolPath.trim()
        : '/compress-pdf',
    relatedToolName:
      typeof data.relatedToolName === 'string' && data.relatedToolName.trim()
        ? data.relatedToolName.trim()
        : 'Compress PDF',
    status,
    author: 'Anjan Kumar',
    publishedAt: typeof data.publishedAt === 'string' && data.publishedAt.trim() ? data.publishedAt : null,
    modifiedAt: typeof data.modifiedAt === 'string' && data.modifiedAt.trim() ? data.modifiedAt : nowIso,
    createdAt: typeof data.createdAt === 'string' && data.createdAt.trim() ? data.createdAt : nowIso,
  };
}

export async function listFirestorePosts(options: { publishedOnly?: boolean } = {}): Promise<{
  configured: boolean;
  error: string | null;
  posts: FirestorePostDocument[];
}> {
  const db = getFirestoreAdminDb();
  if (!db) {
    return { configured: false, error: null, posts: [] };
  }

  try {
    const colRef = db.collection('posts');
    const snapshot = options.publishedOnly
      ? await colRef.where('status', '==', 'published').limit(200).get()
      : await colRef.limit(200).get();

    const posts: FirestorePostDocument[] = [];
    for (const doc of snapshot.docs) {
      const parsed = docToPost(doc.id, doc.data());
      if (parsed) {
        posts.push(parsed);
      }
    }

    posts.sort((a, b) => (b.modifiedAt || '').localeCompare(a.modifiedAt || ''));
    return { configured: true, error: null, posts };
  } catch (err) {
    console.error('[AJN Firestore] Failed to list posts:', err);
    return { configured: true, error: 'Unable to load posts from storage.', posts: [] };
  }
}

export async function getFirestorePostById(id: string): Promise<FirestorePostDocument | null> {
  const db = getFirestoreAdminDb();
  if (!db) return null;
  try {
    const snap = await db.collection('posts').doc(id).get();
    if (!snap.exists) return null;
    return docToPost(snap.id, snap.data() || {});
  } catch (err) {
    console.error('[AJN Firestore] Failed to read post:', err);
    return null;
  }
}

export async function saveFirestorePostAdmin(input: {
  existingId?: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  faq: CmsFaqItem[];
  relatedToolPath: string;
  relatedToolName: string;
  status: 'draft' | 'published';
  actorUsername: string;
}): Promise<{ ok: true; post: FirestorePostDocument } | { ok: false; error: string; status: number }> {
  const db = getFirestoreAdminDb();
  if (!db) {
    console.error('[AJN Firestore] Write attempted while Firebase Admin credentials are not configured.');
    return { ok: false, error: 'Content storage is currently unavailable.', status: 503 };
  }

  try {
    const docId = input.existingId || input.slug;
    const docRef = db.collection('posts').doc(docId);
    const existingSnap = await docRef.get();
    const existingData = existingSnap.exists ? (existingSnap.data() as Record<string, unknown>) : null;
    const nowIso = new Date().toISOString();

    const createdAt =
      typeof existingData?.createdAt === 'string' && existingData.createdAt
        ? existingData.createdAt
        : nowIso;

    let publishedAt: string | null =
      typeof existingData?.publishedAt === 'string' && existingData.publishedAt
        ? existingData.publishedAt
        : null;

    if (input.status === 'published' && !publishedAt) {
      publishedAt = nowIso;
    } else if (input.status === 'draft') {
      publishedAt = null;
    }

    const payload = {
      title: input.title,
      slug: existingSnap.exists && typeof existingData?.slug === 'string' ? existingData.slug : input.slug,
      category: input.category,
      excerpt: input.excerpt,
      metaDescription: input.metaDescription,
      content: input.content,
      faq: input.faq,
      relatedToolPath: input.relatedToolPath,
      relatedToolName: input.relatedToolName,
      status: input.status,
      author: 'Anjan Kumar',
      publishedAt,
      modifiedAt: nowIso,
      createdAt,
      authorUid:
        existingSnap.exists && typeof existingData?.authorUid === 'string'
          ? existingData.authorUid
          : `admin:${input.actorUsername}`,
      updatedAtServer: FieldValue.serverTimestamp(),
    };

    await docRef.set(payload, { merge: false });

    const savedPost: FirestorePostDocument = {
      id: docId,
      title: payload.title,
      slug: payload.slug,
      category: payload.category,
      excerpt: payload.excerpt,
      metaDescription: payload.metaDescription,
      content: payload.content,
      faq: payload.faq,
      relatedToolPath: payload.relatedToolPath,
      relatedToolName: payload.relatedToolName,
      status: payload.status,
      author: payload.author,
      publishedAt: payload.publishedAt,
      modifiedAt: payload.modifiedAt,
      createdAt: payload.createdAt,
    };

    return { ok: true, post: savedPost };
  } catch (err) {
    console.error('[AJN Firestore] Failed to save post:', err);
    return { ok: false, error: 'Unable to save post.', status: 500 };
  }
}

export async function deleteFirestorePostAdmin(
  id: string
): Promise<{ ok: true; deletedTitle: string; wasPublished: boolean } | { ok: false; error: string; status: number }> {
  const db = getFirestoreAdminDb();
  if (!db) {
    console.error('[AJN Firestore] Delete attempted while Firebase Admin credentials are not configured.');
    return { ok: false, error: 'Content storage is currently unavailable.', status: 503 };
  }

  try {
    const docRef = db.collection('posts').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return { ok: false, error: 'Post not found.', status: 404 };
    }
    const data = snap.data() || {};
    const deletedTitle = typeof data.title === 'string' ? data.title : id;
    const wasPublished = data.status === 'published';
    await docRef.delete();
    return { ok: true, deletedTitle, wasPublished };
  } catch (err) {
    console.error('[AJN Firestore] Failed to delete post:', err);
    return { ok: false, error: 'Unable to delete post.', status: 500 };
  }
}

export async function logFirestoreActivity(
  action: string,
  entityType: string,
  entityRef: string | null,
  summary: string,
  actorUsername = 'admin'
): Promise<boolean> {
  const db = getFirestoreAdminDb();
  if (!db) return false;

  try {
    await db.collection('admin_activity').add({
      action: action.slice(0, 60),
      entityType: entityType.slice(0, 40),
      entityRef: entityRef ? entityRef.slice(0, 160) : null,
      summary: summary.slice(0, 240),
      actorUid: `admin:${actorUsername}`.slice(0, 128),
      createdAt: FieldValue.serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.error('[AJN Firestore] Failed to log activity:', err);
    return false;
  }
}

export async function listFirestoreRecentActivity(limit = 12): Promise<FirestoreActivityDocument[] | null> {
  const db = getFirestoreAdminDb();
  if (!db) return null;

  try {
    const snap = await db
      .collection('admin_activity')
      .orderBy('createdAt', 'desc')
      .limit(Math.min(50, Math.max(1, limit)))
      .get();

    return snap.docs.map((doc) => {
      const data = doc.data() || {};
      const ts = data.createdAt as { toDate?: () => Date } | string | undefined;
      let createdAt = new Date().toISOString();
      if (ts && typeof ts === 'object' && typeof ts.toDate === 'function') {
        createdAt = ts.toDate().toISOString();
      } else if (typeof ts === 'string') {
        createdAt = ts;
      }
      return {
        id: doc.id,
        action: typeof data.action === 'string' ? data.action : 'event',
        entityType: typeof data.entityType === 'string' ? data.entityType : 'system',
        entityRef: typeof data.entityRef === 'string' ? data.entityRef : null,
        summary: typeof data.summary === 'string' ? data.summary : '',
        createdAt,
      };
    });
  } catch (err) {
    console.error('[AJN Firestore] Failed to load recent activity:', err);
    return null;
  }
}

export async function checkFirestoreAdminConnectivity(): Promise<{ connected: boolean }> {
  const db = getFirestoreAdminDb();
  if (!db) {
    return { connected: false };
  }
  try {
    await db.collection('posts').limit(1).get();
    return { connected: true };
  } catch (err) {
    console.error('[AJN Firestore] Connectivity check failed:', err);
    return { connected: false };
  }
}
