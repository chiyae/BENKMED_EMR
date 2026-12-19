import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { clinicSettingsTable, staffMembersTable, staffUsersTable, users } from './schema.ts';
import { hashPassword } from '../lib/auth.ts';
import { sanitizeUser } from '../lib/security.ts';

export async function syncFirebaseStaffUser(uid: string, email: string, displayName?: string) {
  try {
    const normalizedEmail = (email || `${uid}@firebase.local`).trim().toLowerCase();
    const [fbUser] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          displayName: displayName || null,
        },
      })
      .returning();

    const allStaff = await db.select().from(staffUsersTable);
    let matched = allStaff.find(
      (s) => s.firebaseUid === uid || (normalizedEmail && s.email && s.email.trim().toLowerCase() === normalizedEmail)
    );

    if (!matched) {
      // Allow initial bootstrap only if no staff users exist AND clinic is not yet configured
      const settings = await db.select().from(clinicSettingsTable).limit(1);
      const clinicConfigured = Boolean(settings[0]?.clinicName?.trim());
      if (allStaff.length > 0 || clinicConfigured) {
        return {
          fbUser,
          staffUser: null,
          isInactive: false,
          isUninvited: true,
        };
      }

      const newId = 'STF-001';
      const randomHash = await hashPassword(`fb_${uid}_${Date.now()}`);
      const staffRecord = {
        id: newId,
        name: displayName?.trim() || normalizedEmail.split('@')[0] || 'Clinic Administrator',
        username: normalizedEmail.split('@')[0] || uid.slice(0, 12),
        email: normalizedEmail,
        phone: '',
        role: 'admin',
        department: 'Administration & Management',
        status: 'active',
        joinedDate: new Date().toISOString().slice(0, 10),
        password_hash: randomHash,
        mustChangePassword: false,
        firebaseUid: uid,
      };

      await db.insert(staffUsersTable).values(staffRecord);

      const existingMember = await db
        .select()
        .from(staffMembersTable)
        .where(eq(staffMembersTable.id, newId))
        .limit(1);
      if (existingMember.length === 0) {
        await db.insert(staffMembersTable).values({
          id: newId,
          name: staffRecord.name,
          role: staffRecord.role,
          type: 'monthly',
          baseRate: '0.00',
          phone: staffRecord.phone,
          status: 'active',
          department: staffRecord.department,
          email: staffRecord.email,
          joinedDate: staffRecord.joinedDate,
        });
      }

      matched = staffRecord as any;
    } else if (matched.firebaseUid !== uid) {
      await db
        .update(staffUsersTable)
        .set({ firebaseUid: uid })
        .where(eq(staffUsersTable.id, matched.id));
      matched = { ...matched, firebaseUid: uid };
    }

    if (fbUser && matched && fbUser.staffUserId !== matched.id) {
      await db
        .update(users)
        .set({ staffUserId: matched.id })
        .where(eq(users.uid, uid));
    }

    return {
      fbUser,
      staffUser: sanitizeUser(matched),
      isInactive: matched?.status === 'inactive',
      isUninvited: false,
    };
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
