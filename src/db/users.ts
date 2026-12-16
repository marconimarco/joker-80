import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { ensureDatabaseReady } from './neonSchemaInit.ts';
import { users } from './schema.ts';

const ADMIN_BOOTSTRAP_EMAIL = 'mrcmrcn@gmail.com';

export async function getOrCreateUser(
  uid: string,
  email: string,
  extra?: {
    displayName?: string;
    tenantId?: string;
    azienda?: string;
  }
) {
  const cleanEmail = (email || 'utente@joker80.local').trim().slice(0, 160);
  const assignedRole = cleanEmail.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL ? 'admin' : 'operator';

  try {
    await ensureDatabaseReady();
    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        displayName: extra?.displayName || cleanEmail.split('@')[0],
        role: assignedRole,
        tenantId: extra?.tenantId || 'barilla',
        azienda: extra?.azienda || 'Barilla G. e R. Fratelli',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          ...(extra?.displayName ? { displayName: extra.displayName } : {}),
          ...(extra?.tenantId ? { tenantId: extra.tenantId } : {}),
          ...(extra?.azienda ? { azienda: extra.azienda } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    if (result.length > 0) {
      return result[0];
    }

    const fallback = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return fallback[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Database operation failed while synchronizing user profile.', { cause: error });
  }
}
