// Migration script: convert existing `real` monetary columns to `numeric(12,2)`
// Run once with: npx ts-node scripts/migrate_financial.ts
import { db } from '../src/db';
import { invoicesTable } from '../src/db/schema';
import { eq } from 'drizzle-orm';

async function run() {
  const invoices = await db.select().from(invoicesTable);
  for (const inv of invoices) {
    const updates: any = {};
    const numericFields = [
      'totalAmount',
      'paidAmount',
      'discountAmount',
      'insuranceClaimAmount',
      'patientCopayAmount',
      'copayPaidAmount',
      'claimSettledAmount',
    ];
    for (const f of numericFields) {
      const val = (inv as any)[f];
      if (val !== undefined && val !== null) {
        // Ensure two decimal places as string for numeric column
        updates[f] = Number(val).toFixed(2);
      }
    }
    if (Object.keys(updates).length) {
      await db.update(invoicesTable).set(updates).where(eq(invoicesTable.id, inv.id));
      console.log(`Migrated invoice ${inv.id}`);
    }
  }
  console.log('Financial migration completed');
  process.exit(0);
}

run().catch((e) => {
  console.error('Migration error:', e);
  process.exit(1);
});
