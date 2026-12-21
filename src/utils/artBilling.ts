import type { ClinicSettings } from '../types';

export function getArtAccessFee(
  settings?: Pick<ClinicSettings, 'defaultArtAccessFee' | 'defaultConsultationFee'>,
  paymentStatus?: 'paid' | 'pending' | 'exempted' | 'insurance'
): number {
  if (paymentStatus === 'exempted') return 0;
  const fee = settings?.defaultArtAccessFee ?? settings?.defaultConsultationFee ?? 0;
  return Number.isFinite(fee) ? Math.max(0, fee) : 0;
}
