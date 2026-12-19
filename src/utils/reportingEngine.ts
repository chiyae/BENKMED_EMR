export interface HmisMorbidityRow {
  diagnosis: string;
  under5M: number;
  under5F: number;
  age5_14M: number;
  age5_14F: number;
  age15_24M: number;
  age15_24F: number;
  age25_49M: number;
  age25_49F: number;
  age50_64M: number;
  age50_64F: number;
  age65PlusM: number;
  age65PlusF: number;
  total: number;
}

export interface HmisMonthlySummary {
  month: string; // YYYY-MM
  periodDhis2: string; // YYYYMM
  orgUnit: string;
  opdMorbidity: HmisMorbidityRow[];
  opdTotalVisits: number;
  artCohort: {
    totalEnrolled: number;
    activeOnArt: number;
    defaultedOrLtfu: number;
    transferredOut: number;
    viralLoadSuppressed: number;
    viralLoadTested: number;
    retentionRatePercent: number;
    monthlyVisits: number;
  };
  familyPlanning: {
    totalClients: number;
    monthlyVisits: number;
    newAcceptors: number;
    revisits: number;
    byMethod: Record<string, number>;
  };
}

function matchesMonth(dateLike: unknown, month: string): boolean {
  if (!dateLike) return false;
  const s = dateLike instanceof Date ? dateLike.toISOString() : String(dateLike);
  return s.startsWith(month);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeXml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMonthlyHmisSummary(params: {
  month: string;
  orgUnit?: string;
  patients: any[];
  consultations: any[];
  artClients: any[];
  artVisits: any[];
  fpClients: any[];
  fpVisits: any[];
}): HmisMonthlySummary {
  const { month, orgUnit = 'MPM_CLINIC_01', patients, consultations, artClients, artVisits, fpClients, fpVisits } = params;
  const patientMap = new Map<string, any>();
  for (const p of patients) {
    if (p?.id) patientMap.set(p.id, p);
  }

  const morbidityMap = new Map<string, HmisMorbidityRow>();
  let opdTotalVisits = 0;

  for (const c of consultations) {
    const dateVal = c.createdAt || c.date;
    if (!matchesMonth(dateVal, month)) continue;
    opdTotalVisits += 1;

    const pat = patientMap.get(c.patientId);
    const age = Number(pat?.age ?? 25);
    const isFemale = String(pat?.gender || '').toLowerCase().startsWith('f');
    const diagList: string[] = Array.isArray(c.diagnosis)
      ? c.diagnosis
      : c.diagnosis
        ? [String(c.diagnosis)]
        : ['Unspecified OPD Condition'];

    for (const rawDiag of diagList) {
      const diagnosis = String(rawDiag || 'Unspecified OPD Condition').trim() || 'Unspecified OPD Condition';
      let row = morbidityMap.get(diagnosis);
      if (!row) {
        row = {
          diagnosis,
          under5M: 0,
          under5F: 0,
          age5_14M: 0,
          age5_14F: 0,
          age15_24M: 0,
          age15_24F: 0,
          age25_49M: 0,
          age25_49F: 0,
          age50_64M: 0,
          age50_64F: 0,
          age65PlusM: 0,
          age65PlusF: 0,
          total: 0,
        };
        morbidityMap.set(diagnosis, row);
      }

      if (age < 5) isFemale ? (row.under5F += 1) : (row.under5M += 1);
      else if (age <= 14) isFemale ? (row.age5_14F += 1) : (row.age5_14M += 1);
      else if (age <= 24) isFemale ? (row.age15_24F += 1) : (row.age15_24M += 1);
      else if (age <= 49) isFemale ? (row.age25_49F += 1) : (row.age25_49M += 1);
      else if (age <= 64) isFemale ? (row.age50_64F += 1) : (row.age50_64M += 1);
      else isFemale ? (row.age65PlusF += 1) : (row.age65PlusM += 1);

      row.total += 1;
    }
  }

  const opdMorbidity = Array.from(morbidityMap.values()).sort((a, b) => b.total - a.total);

  // ART Cohort Retention
  const totalEnrolled = artClients.length;
  const activeOnArt = artClients.filter((c) => String(c.status || '').toLowerCase() === 'active').length;
  const defaultedOrLtfu = artClients.filter((c) => {
    const s = String(c.status || '').toLowerCase();
    return s === 'defaulted' || s === 'ltfu' || s === 'lost_to_follow_up';
  }).length;
  const transferredOut = artClients.filter((c) => String(c.status || '').toLowerCase() === 'transferred_out').length;

  let viralLoadTested = 0;
  let viralLoadSuppressed = 0;
  for (const c of artClients) {
    if (c.latestVlCopies !== null && c.latestVlCopies !== undefined && c.latestVlCopies !== '') {
      const copies = Number(c.latestVlCopies);
      if (Number.isFinite(copies)) {
        viralLoadTested += 1;
        if (copies < 1000) viralLoadSuppressed += 1;
      }
    }
  }
  const monthlyArtVisits = artVisits.filter((v) => matchesMonth(v.visitDate || v.createdAt, month)).length;
  const retentionDenominator = Math.max(1, totalEnrolled - transferredOut);
  const retentionRatePercent = totalEnrolled > 0 ? Math.round((activeOnArt / retentionDenominator) * 1000) / 10 : 0;

  // Family Planning Uptake
  const monthlyFpVisits = fpVisits.filter((v) => matchesMonth(v.visitDate || v.createdAt, month));
  let newAcceptors = 0;
  let revisits = 0;
  const byMethod: Record<string, number> = {};
  for (const v of monthlyFpVisits) {
    const vType = String(v.visitType || '').toLowerCase();
    if (vType.includes('new') || vType.includes('initial')) newAcceptors += 1;
    else revisits += 1;

    const method = String(v.methodChosen || 'Unspecified').trim() || 'Unspecified';
    byMethod[method] = (byMethod[method] || 0) + 1;
  }

  return {
    month,
    periodDhis2: month.replace('-', ''),
    orgUnit,
    opdMorbidity,
    opdTotalVisits,
    artCohort: {
      totalEnrolled,
      activeOnArt,
      defaultedOrLtfu,
      transferredOut,
      viralLoadSuppressed,
      viralLoadTested,
      retentionRatePercent,
      monthlyVisits: monthlyArtVisits,
    },
    familyPlanning: {
      totalClients: fpClients.length,
      monthlyVisits: monthlyFpVisits.length,
      newAcceptors,
      revisits,
      byMethod,
    },
  };
}

export function formatDhis2DataValueSets(summary: HmisMonthlySummary) {
  const period = summary.periodDhis2;
  const orgUnit = summary.orgUnit;
  const dataValues: Array<{ dataElement: string; categoryOptionCombo?: string; period: string; orgUnit: string; value: number }> = [
    { dataElement: 'HMIS_OPD_TOTAL_VISITS', period, orgUnit, value: summary.opdTotalVisits },
    { dataElement: 'HMIS_ART_TOTAL_ENROLLED', period, orgUnit, value: summary.artCohort.totalEnrolled },
    { dataElement: 'HMIS_ART_ACTIVE_COHORT', period, orgUnit, value: summary.artCohort.activeOnArt },
    { dataElement: 'HMIS_ART_DEFAULTED_LTFU', period, orgUnit, value: summary.artCohort.defaultedOrLtfu },
    { dataElement: 'HMIS_ART_VL_SUPPRESSED', period, orgUnit, value: summary.artCohort.viralLoadSuppressed },
    { dataElement: 'HMIS_ART_MONTHLY_VISITS', period, orgUnit, value: summary.artCohort.monthlyVisits },
    { dataElement: 'HMIS_FP_MONTHLY_VISITS', period, orgUnit, value: summary.familyPlanning.monthlyVisits },
    { dataElement: 'HMIS_FP_NEW_ACCEPTORS', period, orgUnit, value: summary.familyPlanning.newAcceptors },
    { dataElement: 'HMIS_FP_REVISITS', period, orgUnit, value: summary.familyPlanning.revisits },
  ];

  for (const [method, count] of Object.entries(summary.familyPlanning.byMethod)) {
    dataValues.push({
      dataElement: `HMIS_FP_METHOD_${method.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
      period,
      orgUnit,
      value: count,
    });
  }

  for (const row of summary.opdMorbidity.slice(0, 50)) {
    dataValues.push({
      dataElement: `HMIS_OPD_DIAG_${row.diagnosis.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 40)}`,
      period,
      orgUnit,
      value: row.total,
    });
  }

  return {
    dataSet: 'MOH_HMIS_MONTHLY_AGGREGATE',
    completeDate: new Date().toISOString().slice(0, 10),
    period,
    orgUnit,
    dataValues,
  };
}

export function formatHmisCsv(summary: HmisMonthlySummary): string {
  const lines: string[] = [];
  lines.push(`# Ministry of Health HMIS Monthly Report (${summary.month}) - Facility: ${summary.orgUnit}`);
  lines.push('');
  lines.push('SECTION,INDICATOR,VALUE');
  lines.push(`OPD,Total Consultations,${summary.opdTotalVisits}`);
  lines.push(`ART,Total Enrolled,${summary.artCohort.totalEnrolled}`);
  lines.push(`ART,Active on ART,${summary.artCohort.activeOnArt}`);
  lines.push(`ART,Defaulted / LTFU,${summary.artCohort.defaultedOrLtfu}`);
  lines.push(`ART,Transferred Out,${summary.artCohort.transferredOut}`);
  lines.push(`ART,Viral Load Suppressed (<1000),${summary.artCohort.viralLoadSuppressed}`);
  lines.push(`ART,Cohort Retention (%),${summary.artCohort.retentionRatePercent}`);
  lines.push(`ART,Monthly ART Visits,${summary.artCohort.monthlyVisits}`);
  lines.push(`FP,Monthly FP Visits,${summary.familyPlanning.monthlyVisits}`);
  lines.push(`FP,New Acceptors,${summary.familyPlanning.newAcceptors}`);
  lines.push(`FP,Revisits,${summary.familyPlanning.revisits}`);
  for (const [method, count] of Object.entries(summary.familyPlanning.byMethod)) {
    lines.push(`FP_METHOD,${escapeCsvCell(method)},${count}`);
  }
  lines.push('');
  lines.push('DIAGNOSIS,<5 M,<5 F,5-14 M,5-14 F,15-24 M,15-24 F,25-49 M,25-49 F,50-64 M,50-64 F,65+ M,65+ F,TOTAL');
  for (const r of summary.opdMorbidity) {
    lines.push(
      [
        escapeCsvCell(r.diagnosis),
        r.under5M,
        r.under5F,
        r.age5_14M,
        r.age5_14F,
        r.age15_24M,
        r.age15_24F,
        r.age25_49M,
        r.age25_49F,
        r.age50_64M,
        r.age50_64F,
        r.age65PlusM,
        r.age65PlusF,
        r.total,
      ].join(',')
    );
  }
  return lines.join('\n');
}

export function buildInsurerEdiCsv(invoices: any[], providerName = 'ALL_PROVIDERS'): string {
  const header = [
    'BatchProvider',
    'InvoiceID',
    'ClaimReference',
    'ClaimBatchReference',
    'ServiceDate',
    'PatientID',
    'PatientName',
    'PolicyNumber',
    'InsuranceProvider',
    'ClaimStatus',
    'TotalBilled',
    'PatientCopay',
    'InsurerClaimAmount',
    'SettledAmount',
    'LineItemsSummary',
  ].join(',');

  const rows = invoices.map((inv) => {
    const items = Array.isArray(inv.items)
      ? inv.items.map((it: any) => `${it.description || it.name || 'Item'} x${it.qty || 1} (${it.total || it.price || 0})`).join('; ')
      : '';
    return [
      escapeCsvCell(providerName),
      escapeCsvCell(inv.id),
      escapeCsvCell(inv.claimReference || ''),
      escapeCsvCell(inv.claimBatchReference || ''),
      escapeCsvCell(inv.createdAt instanceof Date ? inv.createdAt.toISOString().slice(0, 10) : String(inv.createdAt || '').slice(0, 10)),
      escapeCsvCell(inv.patientId),
      escapeCsvCell(inv.patientName),
      escapeCsvCell(inv.insurancePolicyNumber || ''),
      escapeCsvCell(inv.insuranceProviderName || inv.insuranceProviderId || ''),
      escapeCsvCell(inv.claimStatus || 'pending_submission'),
      escapeCsvCell(inv.totalAmount ?? 0),
      escapeCsvCell(inv.patientCopayAmount ?? 0),
      escapeCsvCell(inv.insuranceClaimAmount ?? 0),
      escapeCsvCell(inv.claimSettledAmount ?? 0),
      escapeCsvCell(items),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function buildInsurerEdiXml(invoices: any[], providerName = 'ALL_PROVIDERS', facilityName = 'MPM Clinic'): string {
  const generatedAt = new Date().toISOString();
  const totalClaimAmount = invoices.reduce((sum, inv) => sum + Number(inv.insuranceClaimAmount || 0), 0);

  const claimsXml = invoices
    .map((inv) => {
      const items = Array.isArray(inv.items) ? inv.items : [];
      const itemsXml = items
        .map(
          (it: any) => `        <LineItem>
          <Code>${escapeXml(it.code || it.itemId || '')}</Code>
          <Description>${escapeXml(it.description || it.name || 'Service')}</Description>
          <Quantity>${escapeXml(it.qty || 1)}</Quantity>
          <UnitPrice>${escapeXml(it.unitPrice || it.price || 0)}</UnitPrice>
          <LineTotal>${escapeXml(it.total || it.price || 0)}</LineTotal>
        </LineItem>`
        )
        .join('\n');

      const serviceDate =
        inv.createdAt instanceof Date ? inv.createdAt.toISOString().slice(0, 10) : String(inv.createdAt || '').slice(0, 10);

      return `    <Claim>
      <InvoiceId>${escapeXml(inv.id)}</InvoiceId>
      <ClaimReference>${escapeXml(inv.claimReference || '')}</ClaimReference>
      <BatchReference>${escapeXml(inv.claimBatchReference || '')}</BatchReference>
      <ServiceDate>${escapeXml(serviceDate)}</ServiceDate>
      <ClaimStatus>${escapeXml(inv.claimStatus || 'pending_submission')}</ClaimStatus>
      <Patient>
        <PatientId>${escapeXml(inv.patientId)}</PatientId>
        <PatientName>${escapeXml(inv.patientName)}</PatientName>
        <PolicyNumber>${escapeXml(inv.insurancePolicyNumber || '')}</PolicyNumber>
      </Patient>
      <Insurer>
        <ProviderId>${escapeXml(inv.insuranceProviderId || '')}</ProviderId>
        <ProviderName>${escapeXml(inv.insuranceProviderName || '')}</ProviderName>
      </Insurer>
      <Amounts>
        <TotalBilled>${escapeXml(inv.totalAmount ?? 0)}</TotalBilled>
        <PatientCopay>${escapeXml(inv.patientCopayAmount ?? 0)}</PatientCopay>
        <ClaimAmount>${escapeXml(inv.insuranceClaimAmount ?? 0)}</ClaimAmount>
        <SettledAmount>${escapeXml(inv.claimSettledAmount ?? 0)}</SettledAmount>
      </Amounts>
      <LineItems>
${itemsXml}
      </LineItems>
    </Claim>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<ClaimBatch>
  <Header>
    <Facility>${escapeXml(facilityName)}</Facility>
    <TargetInsurer>${escapeXml(providerName)}</TargetInsurer>
    <GeneratedAt>${escapeXml(generatedAt)}</GeneratedAt>
    <ClaimCount>${invoices.length}</ClaimCount>
    <TotalClaimAmount>${totalClaimAmount.toFixed(2)}</TotalClaimAmount>
  </Header>
  <Claims>
${claimsXml}
  </Claims>
</ClaimBatch>`;
}
