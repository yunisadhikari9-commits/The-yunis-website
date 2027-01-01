import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface DbUserRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  isOwner: boolean;
  isSuspended: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUserRecord;
}

const DEFAULT_OWNER_EMAIL = 'yunisadhikari.tu@gmail.com';

export async function syncVerifiedUser(decoded: DecodedIdToken): Promise<DbUserRecord> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const displayName = decoded.name ?? '';
  const photoUrl = decoded.picture ?? '';
  const configuredOwner = (process.env['OWNER_EMAIL'] ?? DEFAULT_OWNER_EMAIL)
    .trim()
    .toLowerCase();

  try {
    // Check if any owner exists yet; bootstrap ONLY verified email matching configured OWNER_EMAIL
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      const updated = await db
        .update(users)
        .set({
          email: email || current.email,
          displayName: displayName || current.displayName,
          photoUrl: photoUrl || current.photoUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, decoded.uid))
        .returning();
      return updated[0];
    }

    const ownerCountResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.isOwner, true));
    const hasOwner = (ownerCountResult[0]?.count ?? 0) > 0;
    const shouldBootstrapOwner =
      !hasOwner &&
      decoded.email_verified === true &&
      email.length > 0 &&
      email === configuredOwner;

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || 'unknown',
        displayName,
        photoUrl,
        isOwner: shouldBootstrapOwner,
        isSuspended: false,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || 'unknown',
          displayName,
          photoUrl,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Unable to verify account status.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncVerifiedUser(decoded);
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const requireOwner = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.dbUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  // Strict database-level owner & suspension check — never trust user_metadata or client flags
  if (req.dbUser.isOwner !== true || req.dbUser.isSuspended === true) {
    res.status(403).json({ error: 'Access denied. Verified owner privileges required.' });
    return;
  }
  next();
};
