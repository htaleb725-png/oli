import {
  Citizen,
  OfficeRequest,
  Interview,
  OfficialLetter,
  ChequeRecord,
  OrganizationRecord,
  CustomSectionRecord,
  User
} from '../types';

/**
 * ============================================================================
 * هيكل قاعدة بيانات Google Sheets الموحد - (كل قسم له ورقة واحدة فقط بأعمدة مرتبة)
 * Unified 1-Sheet-Per-Department Schema for Vercel, Direct Sheets API & Apps Script
 * ============================================================================
 * يضمن هذا الملف:
 * 1. تخصيص ورقة واحدة فقط (Single Sheet Tab) لكل قسم من أقسام المنظومة.
 * 2. أعمدة عربية مرتبة ومعزولة 100% (كل معلومة في عمودها المخصص بدون تداخل أو JSON).
 * 3. توافق تام مع الأوراق القديمة ودمجها تلقائياً في الورقة الرسمية لكل قسم دون ضياع أي سجل.
 */

export function cleanSheetCell(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
  if (typeof value === 'object') return '';
  const str = String(value);
  if (!str) return '';
  // Never dump base64 images or serialized JSON objects/arrays into spreadsheet cells
  if (str.startsWith('data:image/') || str.startsWith('data:application/')) return '';
  const trimmed = str.trim();
  if (
    (trimmed.startsWith('[{') && trimmed.endsWith('}]')) ||
    (trimmed.startsWith('{"') && trimmed.endsWith('}'))
  ) {
    return '';
  }
  // Keep every cell strictly single-line so rows never break or visually overlap in Google Sheets
  return trimmed.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, 1500);
}

// ============================================================================
// أسماء الأوراق الرسمية الموحدة (ورقة واحدة فقط لكل قسم)
// ============================================================================

export const CITIZENS_SHEET_NAME = 'قسم_الاستعلامات_والمراجعين';
export const REQUESTS_SHEET_NAME = 'قسم_الإدارة_والمعاملات';
export const INTERVIEWS_SHEET_NAME = 'قسم_مقابلات_النائب';
export const ORGANIZATION_SHEET_NAME = 'قسم_التنظيم_والجماهير';
export const LETTERS_SHEET_NAME = 'قسم_المكنة_والكتب_الرسمية';
export const CHEQUES_SHEET_NAME = 'قسم_المساعدات_والصكوك';
export const SOCIAL_CARE_SHEET_NAME = 'قسم_الرعاية_الاجتماعية';
export const USERS_SHEET_NAME = 'قسم_الرقابة_والمستخدمين';

// خريطة الأوراق القديمة ليتم سحب بياناتها ودمجها وحذف المكرر منها تلقائياً
export const LEGACY_SHEET_ALIASES: Record<string, string[]> = {
  [CITIZENS_SHEET_NAME]: [
    'سجل_المراجعين_Citizens',
    'المراجعين_Citizens',
    'سجل_المراجعين',
    'المواطنين',
    'citizens'
  ],
  [REQUESTS_SHEET_NAME]: [
    'طلبات_المواطنين_Requests',
    'طلبات_الإدارة_Requests',
    'المعاملات_Requests',
    'طلبات_المواطنين',
    'requests'
  ],
  [INTERVIEWS_SHEET_NAME]: [
    'مقابلات_النائب_Interviews',
    'المقابلات_Interviews',
    'مقابلات_النائب',
    'interviews'
  ],
  [ORGANIZATION_SHEET_NAME]: [
    'السجل_التنظيمي_Org',
    'الموقف_الجماهيري_Organization',
    'السجل_التنظيمي_الجماهيري_Org',
    'التنظيم_Organization',
    'organization',
    'organizationRecords'
  ],
  [LETTERS_SHEET_NAME]: [
    'الكتب_الرسمية_Letters',
    'الكتب_الرسمية_OfficialLetters',
    'الكتب_الرسمية',
    'letters',
    'officialLetters'
  ],
  [CHEQUES_SHEET_NAME]: [
    'صكوك_المساعدات_Cheques',
    'صكوك_المساعدات_المالية_Cheques',
    'صكوك_المساعدات',
    'cheques'
  ],
  [SOCIAL_CARE_SHEET_NAME]: [
    'سجلات_الأقسام_Records',
    'قسم_قسم_الرعاية_الاجتماعية_وشبكة_الحماية',
    'قسم_الرعاية_الاجتماعية_وشبكة_الحماية',
    'سجلات_قسم الرعاية الاجتماعية وشبكة الحماية',
    'custom_records'
  ],
  [USERS_SHEET_NAME]: [
    'المستخدمين_Users',
    'إدارة_المستخدمين',
    'users'
  ]
};

// الأوراق الزائدة القديمة التي يتم حذفها بعد الترتيب حتى يبقى لكل قسم ورقة واحدة فقط
export const OBSOLETE_CLUTTER_SHEETS: string[] = [
  'لوحة_المعلومات_والإحصائيات',
  'أرشيف_الصور_والمستندات_درايف',
  'سجل_الرقابة_والأمان_AuditLogs',
  'سجل_الرقابة_AuditLogs',
  'سجل_الرقابة_والتدقيق_AuditLogs',
  'سجل_الرقابة_Audit',
  'إعدادات_القوائم_Dropdowns',
  'إعدادات_النظام_Settings',
  'الأقسام_المخصصة_Sections',
  'أقسام_مخصصة_Sections',
  'سجلات_مخصصة',
  'Sheet1',
  'الورقة1',
  'الورقة 1'
];

// ============================================================================
// 1. قسم الاستعلامات والمراجعين (18 عمود مرتب)
// ============================================================================
export const CITIZENS_SHEET_RANGE = `${CITIZENS_SHEET_NAME}!A1:R`;
export const CITIZENS_SHEET_APPEND_RANGE = `${CITIZENS_SHEET_NAME}!A:R`;

export const CITIZENS_SHEET_HEADERS: string[] = [
  'الرقم التعريفي',
  'الاسم الكامل',
  'الاسم الأول',
  'اسم الأب',
  'اسم الجد',
  'اللقب / العشيرة',
  'رقم الهاتف',
  'الهاتف البديل',
  'القضاء',
  'الناحية / المنطقة',
  'الجنس',
  'المهنة / العمل',
  'التحصيل الدراسي',
  'التقييم',
  'المعرف / التزكية',
  'حالة الحظر',
  'تاريخ التسجيل',
  'الموظف المسؤول'
];

// ============================================================================
// 2. قسم الإدارة والمعاملات (20 عمود مرتب)
// ============================================================================
export const REQUESTS_SHEET_RANGE = `${REQUESTS_SHEET_NAME}!A1:T`;
export const REQUESTS_SHEET_APPEND_RANGE = `${REQUESTS_SHEET_NAME}!A:T`;

export const REQUESTS_SHEET_HEADERS: string[] = [
  'رقم الطلب',
  'الرقم التعريفي للمواطن',
  'اسم صاحب الطلب',
  'رقم الهاتف',
  'الوزارة / الجهة',
  'الموضوع / تفاصيل الطلب',
  'العدد / الصادر',
  'تاريخ الصادر',
  'حالة الإنجاز',
  'حالة الاستلام',
  'الأسبقية',
  'العنوان / السكن',
  'التحصيل الدراسي',
  'المهنة',
  'المعرف / التزكية',
  'الهامش / التوجيه',
  'القسم المختص',
  'الملاحظات',
  'تاريخ التسجيل',
  'الموظف المسؤول'
];

// ============================================================================
// 3. قسم مقابلات النائب (12 عمود مرتب)
// ============================================================================
export const INTERVIEWS_SHEET_RANGE = `${INTERVIEWS_SHEET_NAME}!A1:L`;
export const INTERVIEWS_SHEET_HEADERS: string[] = [
  'رمز المقابلة',
  'الرقم التعريفي للمواطن',
  'اسم المواطن',
  'رقم الهاتف',
  'العنوان / السكن',
  'موضوع المقابلة',
  'تاريخ المقابلة',
  'الأسبقية',
  'حالة المقابلة',
  'توجيه النائب',
  'النتيجة والإجراء',
  'المعرف / التزكية'
];

// ============================================================================
// 4. قسم التنظيم والجماهير (10 أعمدة مرتبة)
// ============================================================================
export const ORGANIZATION_SHEET_RANGE = `${ORGANIZATION_SHEET_NAME}!A1:J`;
export const ORGANIZATION_SHEET_HEADERS: string[] = [
  'الرقم التعريفي',
  'الاسم الكامل',
  'رقم الهاتف',
  'القضاء',
  'الناحية / المنطقة',
  'التقييم التنظيمي',
  'الصفة / التأثير الاجتماعي',
  'المركز الانتخابي',
  'الملاحظات',
  'تاريخ التحديث'
];

// ============================================================================
// 5. قسم المكنة والكتب الرسمية (9 أعمدة مرتبة)
// ============================================================================
export const LETTERS_SHEET_RANGE = `${LETTERS_SHEET_NAME}!A1:I`;
export const LETTERS_SHEET_HEADERS: string[] = [
  'رمز الكتاب',
  'العدد / الصادر',
  'تاريخ الكتاب',
  'الجهة الموجه إليها',
  'الموضوع',
  'نص الكتاب',
  'اسم المواطن',
  'حالة الكتاب',
  'الموظف المنشئ'
];

// ============================================================================
// 6. قسم المساعدات والصكوك (10 أعمدة مرتبة)
// ============================================================================
export const CHEQUES_SHEET_RANGE = `${CHEQUES_SHEET_NAME}!A1:J`;
export const CHEQUES_SHEET_HEADERS: string[] = [
  'معرف الصك',
  'رقم الصك',
  'الرقم التعريفي للمواطن',
  'اسم المستفيد',
  'رقم الهاتف',
  'المبلغ (د.ع)',
  'المصرف / الصندوق',
  'الغرض من الصرف',
  'حالة الصرف',
  'تاريخ التحرير'
];

// ============================================================================
// 7. قسم الرعاية الاجتماعية (10 أعمدة مرتبة)
// ============================================================================
export const SOCIAL_CARE_SHEET_RANGE = `${SOCIAL_CARE_SHEET_NAME}!A1:J`;
export const SOCIAL_CARE_SHEET_HEADERS: string[] = [
  'معرف القيد',
  'اسم المواطن الرباعي',
  'رقم الهاتف',
  'رقم القيد / المعاملة الوزارية',
  'نوع الإعانة / الفئة',
  'حالة الباحث الاجتماعي',
  'القضاء / الناحية',
  'تاريخ المراجعة',
  'الملاحظات والتوجيهات',
  'الموظف المسؤول'
];

// ============================================================================
// 8. قسم الرقابة والمستخدمين (9 أعمدة مرتبة)
// ============================================================================
export const USERS_SHEET_RANGE = `${USERS_SHEET_NAME}!A1:I`;
export const USERS_SHEET_HEADERS: string[] = [
  'معرف المستخدم',
  'الاسم الكامل للموظف',
  'اسم الدخول',
  'رمز الدخول / كلمة المرور',
  'الصفة الوظيفية',
  'القسم',
  'رقم الهاتف',
  'حالة الحساب',
  'تاريخ التحديث'
];

// قائمة ملخص جميع أوراق الأقسام الثمانية لعرضها في الواجهة
export const DEPARTMENT_SHEETS_OVERVIEW = [
  { id: 'citizens', key: 'citizens', sheetName: CITIZENS_SHEET_NAME, title: 'قسم الاستعلامات والمراجعين', departmentTitle: 'قسم الاستعلامات والمراجعين', columns: CITIZENS_SHEET_HEADERS, headers: CITIZENS_SHEET_HEADERS },
  { id: 'requests', key: 'requests', sheetName: REQUESTS_SHEET_NAME, title: 'قسم الإدارة والمعاملات', departmentTitle: 'قسم الإدارة والمعاملات', columns: REQUESTS_SHEET_HEADERS, headers: REQUESTS_SHEET_HEADERS },
  { id: 'interviews', key: 'interviews', sheetName: INTERVIEWS_SHEET_NAME, title: 'قسم مقابلات النائب', departmentTitle: 'قسم مقابلات النائب', columns: INTERVIEWS_SHEET_HEADERS, headers: INTERVIEWS_SHEET_HEADERS },
  { id: 'organization', key: 'organization', sheetName: ORGANIZATION_SHEET_NAME, title: 'قسم التنظيم والجماهير', departmentTitle: 'قسم التنظيم والجماهير', columns: ORGANIZATION_SHEET_HEADERS, headers: ORGANIZATION_SHEET_HEADERS },
  { id: 'letters', key: 'letters', sheetName: LETTERS_SHEET_NAME, title: 'قسم المكنة والكتب الرسمية', departmentTitle: 'قسم المكنة والكتب الرسمية', columns: LETTERS_SHEET_HEADERS, headers: LETTERS_SHEET_HEADERS },
  { id: 'cheques', key: 'cheques', sheetName: CHEQUES_SHEET_NAME, title: 'قسم المساعدات والصكوك', departmentTitle: 'قسم المساعدات والصكوك', columns: CHEQUES_SHEET_HEADERS, headers: CHEQUES_SHEET_HEADERS },
  { id: 'social_care', key: 'social_care', sheetName: SOCIAL_CARE_SHEET_NAME, title: 'قسم الرعاية الاجتماعية', departmentTitle: 'قسم الرعاية الاجتماعية', columns: SOCIAL_CARE_SHEET_HEADERS, headers: SOCIAL_CARE_SHEET_HEADERS },
  { id: 'users', key: 'users', sheetName: USERS_SHEET_NAME, title: 'قسم الرقابة والمستخدمين', departmentTitle: 'قسم الرقابة والمستخدمين', columns: USERS_SHEET_HEADERS, headers: USERS_SHEET_HEADERS }
];

function resolveDepartmentArabicLabel(raw?: string): string {
  const v = cleanSheetCell(raw);
  if (!v) return 'قسم الإدارة';
  const low = v.toLowerCase();
  if (low === 'admin' || low === 'إدارة') return 'قسم الإدارة';
  if (low === 'reception' || low === 'استعلامات') return 'قسم الاستعلامات';
  if (low === 'social_care') return 'قسم الرعاية الاجتماعية';
  if (low === 'interviews') return 'قسم المقابلات';
  if (low === 'organization') return 'قسم التنظيم';
  if (low === 'director') return 'مكتب المدير التنفيذي';
  return v;
}

export function citizenToSheetRow(c: Partial<Citizen>): string[] {
  const fullName = cleanSheetCell(
    c.FullName ||
      [c.FirstName, c.FatherName, c.GrandFatherName, c.GreatGrandFatherName, c.Surname]
        .filter(Boolean)
        .join(' ')
  );
  const area = cleanSheetCell(c.ResidentialArea || c.SubDistrict || '');
  const blockStatus = c.IsBlocked
    ? `محظور${c.BlockReason ? ' - ' + cleanSheetCell(c.BlockReason) : ''}`
    : 'نشط';

  return [
    cleanSheetCell(c.Citizen_ID),
    fullName,
    cleanSheetCell(c.FirstName || fullName.split(' ')[0] || ''),
    cleanSheetCell(c.FatherName),
    cleanSheetCell(c.GrandFatherName),
    cleanSheetCell(c.Surname),
    cleanSheetCell(c.Phone1),
    cleanSheetCell(c.Phone2),
    cleanSheetCell(c.District),
    area,
    cleanSheetCell(c.Gender || 'ذكر'),
    cleanSheetCell(c.Job),
    cleanSheetCell(c.Education),
    cleanSheetCell(c.Rating || 'لائق'),
    cleanSheetCell(c.ReferralSource),
    blockStatus,
    cleanSheetCell(c.CreatedAt || new Date().toISOString().split('T')[0]),
    cleanSheetCell(c.CreatedBy || 'الاستعلامات')
  ];
}

export function requestToSheetRow(r: Partial<OfficeRequest>): string[] {
  const deliveryStatus =
    r.DeliveryStatus === 'مستلم' || r.RequestStatus === 'مستلم'
      ? 'مستلم'
      : 'غير مستلم';
  const processingStatus = cleanSheetCell(r.ProcessingStatus || 'قيد التدقيق');
  const marginText = cleanSheetCell(r.Margin || r.DeputyNotes || r.DirectorNotes || '');
  const addressText = cleanSheetCell(r.Address || r.ResidentialArea || '');
  const deptLabel = resolveDepartmentArabicLabel(r.TargetDepartment || r.RegisteredVia);

  return [
    cleanSheetCell(r.Request_ID),
    cleanSheetCell(r.Citizen_ID),
    cleanSheetCell(r.CitizenName),
    cleanSheetCell(r.CitizenPhone),
    cleanSheetCell(r.Entity),
    cleanSheetCell(r.Details),
    cleanSheetCell(r.OutgoingNumber),
    cleanSheetCell(r.OutgoingDate),
    processingStatus,
    deliveryStatus,
    cleanSheetCell(r.Priority || 'عام'),
    addressText,
    cleanSheetCell(r.Education),
    cleanSheetCell(r.Job),
    cleanSheetCell(r.ReferralSource),
    marginText,
    deptLabel,
    cleanSheetCell(r.OtherNotes || r.ReceptionNotes || ''),
    cleanSheetCell(r.CreatedAt || new Date().toISOString().split('T')[0]),
    cleanSheetCell(r.CreatedBy || 'الإدارة')
  ];
}

export function interviewToSheetRow(i: Partial<Interview>): string[] {
  return [
    cleanSheetCell(i.Interview_ID),
    cleanSheetCell(i.Citizen_ID),
    cleanSheetCell(i.FullName),
    cleanSheetCell(i.Phone1),
    cleanSheetCell(i.Address),
    cleanSheetCell(i.Subject),
    cleanSheetCell(i.InterviewDate),
    cleanSheetCell(i.Priority || 'متوسط'),
    cleanSheetCell(i.Status || 'مكتملة'),
    cleanSheetCell(i.DeputyNotes),
    cleanSheetCell(i.Outcome),
    cleanSheetCell(i.Referrer)
  ];
}

export function organizationToSheetRow(o: Partial<OrganizationRecord>): string[] {
  return [
    cleanSheetCell(o.Citizen_ID || o.Org_ID),
    cleanSheetCell(o.FullName),
    cleanSheetCell(o.Phone1),
    cleanSheetCell(o.District),
    cleanSheetCell(o.SubDistrict),
    cleanSheetCell(o.OrgRating || 'مؤيد'),
    cleanSheetCell(o.InfluenceType || 'شخصية مؤثرة'),
    cleanSheetCell(o.ElectionCenter),
    cleanSheetCell(o.Notes),
    cleanSheetCell(o.UpdatedAt || (o as any).LastUpdated || new Date().toISOString().split('T')[0])
  ];
}

export function letterToSheetRow(l: Partial<OfficialLetter>): string[] {
  return [
    cleanSheetCell(l.Letter_ID),
    cleanSheetCell(l.LetterNumber || l.Letter_Number),
    cleanSheetCell(l.LetterDate || l.Letter_Date),
    cleanSheetCell(l.Recipient || l.To_Entity),
    cleanSheetCell(l.Subject),
    cleanSheetCell(l.Body),
    cleanSheetCell(l.CitizenName || l.Citizen_Name),
    cleanSheetCell(l.Status || 'صادر'),
    cleanSheetCell(l.ClerkName || 'قسم المكنة')
  ];
}

export function chequeToSheetRow(ch: Partial<ChequeRecord>): string[] {
  return [
    cleanSheetCell(ch.id),
    cleanSheetCell(ch.ChequeNumber),
    cleanSheetCell(ch.Citizen_ID),
    cleanSheetCell(ch.CitizenName),
    cleanSheetCell(ch.CitizenPhone),
    cleanSheetCell(ch.Amount ?? 0),
    cleanSheetCell(ch.BankName),
    cleanSheetCell(ch.Purpose),
    cleanSheetCell(ch.Status || 'مصروف'),
    cleanSheetCell(ch.IssueDate || ch.CreatedAt || new Date().toISOString().split('T')[0])
  ];
}

export function socialCareToSheetRow(rec: Partial<CustomSectionRecord> & Record<string, any>): string[] {
  const d = (rec && typeof rec.data === 'object' && rec.data) ? rec.data : (rec || {});
  return [
    cleanSheetCell(rec.id || d.id),
    cleanSheetCell(d.f_welf_name || d.citizen_name || d['اسم المواطن الرباعي'] || rec.CitizenName),
    cleanSheetCell(d.f_welf_phone || d.phone || d['رقم الهاتف']),
    cleanSheetCell(d.f_welf_code || d.welfare_code || d['رقم القيد / المعاملة الوزارية']),
    cleanSheetCell(d.f_welf_type || d.case_type || d['نوع الإعانة / الفئة']),
    cleanSheetCell(d.f_welf_researcher || d.researcher_status || d['حالة الباحث الاجتماعي']),
    cleanSheetCell(d.f_welf_district || d.district || d['القضاء / الناحية']),
    cleanSheetCell(d.f_welf_date || d.submission_date || d['تاريخ المراجعة'] || rec.createdAt),
    cleanSheetCell(d.f_welf_notes || d.notes || d['الملاحظات والتوجيهات']),
    cleanSheetCell(rec.createdBy || d['الموظف المسؤول'] || 'قسم الرعاية الاجتماعية')
  ];
}

export function userToSheetRow(u: Partial<User>): string[] {
  return [
    cleanSheetCell(u.User_ID),
    cleanSheetCell(u.FullName || u.Username),
    cleanSheetCell(u.Username),
    cleanSheetCell(u.Password),
    cleanSheetCell(u.RoleArabic || u.Role),
    cleanSheetCell(u.Department || u.RoleArabic),
    cleanSheetCell(u.Phone),
    cleanSheetCell(u.Status === 'frozen' ? 'مجمد' : 'نشط'),
    cleanSheetCell(u.UpdatedAt || u.CreatedAt || new Date().toISOString().split('T')[0])
  ];
}

function buildRowMap(headers: string[], row: string[]): Record<string, string> {
  const payload: Record<string, string> = {};
  for (let i = 0; i < headers.length; i++) {
    payload[headers[i]] = row[i] ?? '';
  }
  return payload;
}

const EXCLUDED_DYNAMIC_SHEET_KEYS = new Set([
  'PhotoUrl',
  'ScanAttachments',
  'WorkflowHistory',
  'AttachedRequestImage',
  'AttachmentRequest',
  'AttachmentResponse',
  'GeneratedAiDraft',
  'Permissions',
  'AllowedSections',
  'UpdatedAt',
  'updatedAt',
  'data',
  'CustomFields',
  'sectionId',
  'sectionTitle',
  'sectionColumns',
  'sheetName',
  'IsHistoricalImported',
  'BlockReason',
  'BlockedAt',
  'BlockedBy'
]);

/**
 * Schema-Less Dynamic Field Forwarder:
 * Automatically includes any extra scalar properties or `CustomFields` / `data` keys
 * added in future system updates so Google Apps Script can auto-create columns for them.
 */
function appendDynamicFieldsToPayload(
  source: any,
  base: Record<string, string>,
  knownKeys: string[] = []
): Record<string, string> {
  if (!source || typeof source !== 'object') return base;
  const out: Record<string, string> = { ...base };
  const skip = new Set<string>([...EXCLUDED_DYNAMIC_SHEET_KEYS, ...knownKeys]);

  const attachFromObject = (obj: any) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    for (const [key, rawVal] of Object.entries(obj)) {
      if (!key || skip.has(key) || out[key] !== undefined) continue;
      if (rawVal === null || rawVal === undefined || typeof rawVal === 'object') continue;
      const cleaned = cleanSheetCell(rawVal);
      if (cleaned !== '') {
        out[key] = cleaned;
      }
    }
  };

  attachFromObject(source.CustomFields);
  attachFromObject(source.data);
  attachFromObject(source);
  return out;
}

export function toCleanSheetCitizenPayload(c: Partial<Citizen>): Record<string, string> {
  const row = citizenToSheetRow(c);
  const map = buildRowMap(CITIZENS_SHEET_HEADERS, row);
  const phoneVal = cleanSheetCell(c.Phone1 || (c as any).Phone);
  const subDistVal = cleanSheetCell(c.SubDistrict || (c as any).Subdistrict || (c as any).ResidentialArea);
  const blockVal = c.IsBlocked
    ? cleanSheetCell(c.BlockReason ? `محظور - ${c.BlockReason}` : 'محظور')
    : 'نشط';
  const base: Record<string, string> = {
    ...map,
    Citizen_ID: cleanSheetCell(c.Citizen_ID),
    FullName: cleanSheetCell(c.FullName),
    FirstName: cleanSheetCell(c.FirstName),
    FatherName: cleanSheetCell(c.FatherName),
    GrandFatherName: cleanSheetCell(c.GrandFatherName),
    Surname: cleanSheetCell(c.Surname),
    Phone1: phoneVal,
    Phone: phoneVal,
    Phone2: cleanSheetCell(c.Phone2),
    District: cleanSheetCell(c.District),
    SubDistrict: subDistVal,
    Subdistrict: subDistVal,
    Gender: cleanSheetCell(c.Gender),
    Job: cleanSheetCell(c.Job),
    Education: cleanSheetCell(c.Education),
    Rating: cleanSheetCell(c.Rating),
    ReferralSource: cleanSheetCell(c.ReferralSource),
    IsBlocked: blockVal,
    CreatedAt: cleanSheetCell(c.CreatedAt),
    CreatedBy: cleanSheetCell(c.CreatedBy)
  };
  return appendDynamicFieldsToPayload(c, base, ['GreatGrandFatherName', 'ResidentialArea']);
}

export function toCleanSheetRequestPayload(r: Partial<OfficeRequest>): Record<string, string> {
  const row = requestToSheetRow(r);
  const map = buildRowMap(REQUESTS_SHEET_HEADERS, row);
  const phoneVal = cleanSheetCell(r.CitizenPhone || (r as any).Phone1 || (r as any).Phone);
  const deliveryVal = cleanSheetCell(r.DeliveryStatus || r.RequestStatus);
  const addressVal = cleanSheetCell(r.Address || r.ResidentialArea);
  const marginVal = cleanSheetCell(r.Margin || r.DeputyNotes);
  const directorDecisionVal = cleanSheetCell(r.DirectorDecision);
  const directorNotesVal = cleanSheetCell(r.DirectorNotes);
  const directorDecisionDateVal = cleanSheetCell(r.DirectorDecisionDate);
  const directorDecisionByVal = cleanSheetCell(r.DirectorDecisionBy);
  const currentStageVal = cleanSheetCell(r.CurrentStage);
  const registeredViaVal = cleanSheetCell(r.RegisteredVia);
  const receptionNotesVal = cleanSheetCell(r.ReceptionNotes);
  const rejectionReasonVal = cleanSheetCell(r.RejectionReason);

  const outgoingNumVal = cleanSheetCell(r.OutgoingNumber || (r as any).outgoing_number);
  const outgoingDateVal = cleanSheetCell(r.OutgoingDate || (r as any).outgoing_date);

  const base: Record<string, string> = {
    ...map,
    Request_ID: cleanSheetCell(r.Request_ID),
    Citizen_ID: cleanSheetCell(r.Citizen_ID),
    CitizenName: cleanSheetCell(r.CitizenName),
    CitizenPhone: phoneVal,
    Phone: phoneVal,
    Entity: cleanSheetCell(r.Entity),
    Details: cleanSheetCell(r.Details),
    OutgoingNumber: outgoingNumVal,
    OutgoingDate: outgoingDateVal,
    outgoing_number: outgoingNumVal,
    outgoing_date: outgoingDateVal,
    ProcessingStatus: cleanSheetCell(r.ProcessingStatus),
    DeliveryStatus: deliveryVal,
    RequestStatus: deliveryVal,
    Priority: cleanSheetCell(r.Priority),
    Address: addressVal,
    Education: cleanSheetCell(r.Education),
    Job: cleanSheetCell(r.Job),
    ReferralSource: cleanSheetCell(r.ReferralSource),
    Margin: marginVal,
    TargetDepartment: cleanSheetCell(r.TargetDepartment),
    OtherNotes: cleanSheetCell(r.OtherNotes),
    CreatedAt: cleanSheetCell(r.CreatedAt),
    CreatedBy: cleanSheetCell(r.CreatedBy),
    // Director & Reception workflow fields (synced instantaneously to Google Sheets)
    DirectorDecision: directorDecisionVal,
    'قرار المدير': directorDecisionVal,
    DirectorNotes: directorNotesVal,
    'ملاحظات المدير': directorNotesVal,
    CurrentStage: currentStageVal,
    'المرحلة الحالية': currentStageVal,
    RegisteredVia: registeredViaVal,
    'مصدر التسجيل': registeredViaVal,
    DirectorDecisionDate: directorDecisionDateVal,
    'تاريخ قرار المدير': directorDecisionDateVal,
    DirectorDecisionBy: directorDecisionByVal,
    'بواسطة المدير': directorDecisionByVal,
    ReceptionNotes: receptionNotesVal,
    'ملاحظات الاستعلامات': receptionNotesVal,
    RejectionReason: rejectionReasonVal,
    'سبب الرفض': rejectionReasonVal,
    pathType: cleanSheetCell(r.pathType || r.route || (r.DirectorDecision === 'خاص' ? 'private' : r.DirectorDecision === 'عام' ? 'public' : r.DirectorDecision === 'رفض' ? 'rejected' : '')),
    route: cleanSheetCell(r.route || r.pathType || (r.DirectorDecision === 'خاص' ? 'private' : r.DirectorDecision === 'عام' ? 'public' : r.DirectorDecision === 'رفض' ? 'rejected' : '')),
    department: cleanSheetCell(r.department || r.TargetDepartment || ''),
    ArchivedAt: cleanSheetCell(r.ArchivedAt || r.archivedAt || ''),
    ArchivedBy: cleanSheetCell(r.ArchivedBy || r.archivedBy || '')
  };
  return appendDynamicFieldsToPayload(r, base, ['ResidentialArea', 'DeputyNotes']);
}

export function toCleanSheetInterviewPayload(i: Partial<Interview>): Record<string, string> {
  const row = interviewToSheetRow(i);
  const map = buildRowMap(INTERVIEWS_SHEET_HEADERS, row);
  const phoneVal = cleanSheetCell(i.Phone1 || (i as any).Phone);
  const base: Record<string, string> = {
    ...map,
    Interview_ID: cleanSheetCell(i.Interview_ID),
    Citizen_ID: cleanSheetCell(i.Citizen_ID),
    FullName: cleanSheetCell(i.FullName),
    Phone1: phoneVal,
    Phone: phoneVal,
    Address: cleanSheetCell(i.Address),
    Subject: cleanSheetCell(i.Subject),
    InterviewDate: cleanSheetCell(i.InterviewDate),
    Priority: cleanSheetCell(i.Priority),
    Status: cleanSheetCell(i.Status),
    DeputyNotes: cleanSheetCell(i.DeputyNotes),
    Outcome: cleanSheetCell(i.Outcome),
    Referrer: cleanSheetCell(i.Referrer)
  };
  return appendDynamicFieldsToPayload(i, base, []);
}

export function toCleanSheetOrganizationPayload(o: Partial<OrganizationRecord>): Record<string, string> {
  const row = organizationToSheetRow(o);
  const map = buildRowMap(ORGANIZATION_SHEET_HEADERS, row);
  const phoneVal = cleanSheetCell(o.Phone1 || (o as any).Phone);
  const subDistVal = cleanSheetCell(o.SubDistrict || (o as any).Subdistrict);
  const ratingVal = cleanSheetCell(o.OrgRating || (o as any).Rating);
  const base: Record<string, string> = {
    ...map,
    Citizen_ID: cleanSheetCell(o.Citizen_ID || o.Org_ID),
    FullName: cleanSheetCell(o.FullName),
    Phone1: phoneVal,
    Phone: phoneVal,
    District: cleanSheetCell(o.District),
    SubDistrict: subDistVal,
    Subdistrict: subDistVal,
    OrgRating: ratingVal,
    Rating: ratingVal,
    InfluenceType: cleanSheetCell(o.InfluenceType),
    ElectionCenter: cleanSheetCell(o.ElectionCenter),
    Notes: cleanSheetCell(o.Notes),
    LastUpdated: cleanSheetCell((o as any).LastUpdated || (o as any).Last_Updated || (o as any).UpdatedAt)
  };
  return appendDynamicFieldsToPayload(o, base, ['Org_ID', 'Last_Updated', 'UpdatedAt']);
}

export function toCleanSheetLetterPayload(l: Partial<OfficialLetter>): Record<string, string> {
  const row = letterToSheetRow(l);
  const map = buildRowMap(LETTERS_SHEET_HEADERS, row);
  const base: Record<string, string> = {
    ...map,
    Letter_ID: cleanSheetCell(l.Letter_ID),
    LetterNumber: cleanSheetCell(l.LetterNumber || l.Letter_Number),
    LetterDate: cleanSheetCell(l.LetterDate || l.Letter_Date),
    Recipient: cleanSheetCell(l.Recipient || l.To_Entity),
    Subject: cleanSheetCell(l.Subject),
    Body: cleanSheetCell(l.Body),
    CitizenName: cleanSheetCell(l.CitizenName),
    Status: cleanSheetCell(l.Status),
    ClerkName: cleanSheetCell(l.ClerkName)
  };
  return appendDynamicFieldsToPayload(l, base, ['Letter_Number', 'Letter_Date', 'To_Entity']);
}

export function toCleanSheetChequePayload(ch: Partial<ChequeRecord>): Record<string, string> {
  const row = chequeToSheetRow(ch);
  const map = buildRowMap(CHEQUES_SHEET_HEADERS, row);
  const phoneVal = cleanSheetCell(ch.CitizenPhone || (ch as any).Phone);
  const base: Record<string, string> = {
    ...map,
    id: cleanSheetCell(ch.id),
    ChequeNumber: cleanSheetCell(ch.ChequeNumber),
    Citizen_ID: cleanSheetCell(ch.Citizen_ID),
    CitizenName: cleanSheetCell(ch.CitizenName),
    CitizenPhone: phoneVal,
    Phone: phoneVal,
    Amount: cleanSheetCell(ch.Amount),
    BankName: cleanSheetCell(ch.BankName),
    Purpose: cleanSheetCell(ch.Purpose),
    Status: cleanSheetCell(ch.Status),
    IssueDate: cleanSheetCell(ch.IssueDate || ch.CreatedAt)
  };
  return appendDynamicFieldsToPayload(ch, base, ['CreatedAt']);
}

export function toCleanSheetSocialCarePayload(rec: any): Record<string, string> {
  const row = socialCareToSheetRow(rec);
  const map = buildRowMap(SOCIAL_CARE_SHEET_HEADERS, row);
  const d = (rec && typeof rec.data === 'object' && rec.data) ? rec.data : (rec || {});
  const base: Record<string, string> = {
    ...map,
    id: cleanSheetCell(rec.id || d.id),
    f_welf_name: cleanSheetCell(d.f_welf_name || d.citizen_name || rec.CitizenName),
    f_welf_phone: cleanSheetCell(d.f_welf_phone || d.phone),
    f_welf_code: cleanSheetCell(d.f_welf_code || d.welfare_code),
    f_welf_type: cleanSheetCell(d.f_welf_type || d.case_type),
    f_welf_researcher: cleanSheetCell(d.f_welf_researcher || d.researcher_status),
    f_welf_district: cleanSheetCell(d.f_welf_district || d.district),
    f_welf_date: cleanSheetCell(d.f_welf_date || d.submission_date || rec.createdAt),
    f_welf_notes: cleanSheetCell(d.f_welf_notes || d.notes),
    createdBy: cleanSheetCell(rec.createdBy || d.createdBy)
  };
  return appendDynamicFieldsToPayload(rec, base, ['createdAt']);
}

export function toCleanSheetUserPayload(u: Partial<User>): Record<string, string> {
  const row = userToSheetRow(u);
  const map = buildRowMap(USERS_SHEET_HEADERS, row);
  const base: Record<string, string> = {
    ...map,
    User_ID: cleanSheetCell(u.User_ID),
    Username: cleanSheetCell(u.Username),
    Password: cleanSheetCell(u.Password),
    FullName: cleanSheetCell(u.FullName),
    Role: cleanSheetCell(u.Role),
    RoleArabic: cleanSheetCell(u.RoleArabic || u.Role),
    Department: cleanSheetCell(u.Department),
    Phone: cleanSheetCell(u.Phone),
    Status: cleanSheetCell(u.Status),
    UpdatedAt: cleanSheetCell(u.UpdatedAt || u.CreatedAt)
  };
  return appendDynamicFieldsToPayload(u, base, ['CreatedAt']);
}

export function mapSheetRowByHeaders(headers: string[], row: any[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < headers.length; i++) {
    const h = String(headers[i] || '').trim();
    if (!h) continue;
    out[h] = row[i] !== undefined && row[i] !== null ? String(row[i]).trim() : '';
  }
  return out;
}

/**
 * Generates a clean, valid, Arabic Google Sheet tab name for any custom section or sub-section.
 * Guarantees unique safe naming without ever colliding with legacy or invalid spreadsheet characters.
 */
export function buildCustomSectionSheetName(title: string, subTitle?: string): string {
  const sanitizePart = (raw: string) =>
    String(raw || '')
      .trim()
      .replace(/[:\\/?*\[\]'"]+/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');

  const cleanTitle = sanitizePart(title) || 'قسم_مخصص';
  const baseName = cleanTitle.startsWith('قسم_') ? cleanTitle : `قسم_${cleanTitle}`;
  if (subTitle && subTitle.trim()) {
    const cleanSub = sanitizePart(subTitle);
    if (cleanSub) {
      return `${baseName}_${cleanSub}`.slice(0, 90);
    }
  }
  return baseName.slice(0, 90);
}

/**
 * Builds ordered Arabic headers for any dynamic custom section sheet.
 */
export function buildCustomSectionHeaders(
  fields: { id: string; label: string; name?: string }[] = []
): string[] {
  const seen = new Set<string>(['معرف القيد', 'تاريخ الإنشاء', 'الموظف المسؤول']);
  const dynamicLabels: string[] = [];
  for (const f of fields) {
    const lbl = cleanSheetCell(f.label || f.name || f.id);
    if (lbl && !seen.has(lbl)) {
      seen.add(lbl);
      dynamicLabels.push(lbl);
    }
  }
  return ['معرف القيد', ...dynamicLabels, 'تاريخ الإنشاء', 'الموظف المسؤول'];
}

/**
 * Resolves a CustomSectionRecord to its exact custom sheet tab, ordered column definitions,
 * and flat payload keyed by both Arabic column labels and internal field IDs.
 */
export function toCleanCustomSectionRecordPayload(
  rec: Partial<CustomSectionRecord> & { sectionTitle?: string; sheetName?: string },
  customSections: {
    id: string;
    title: string;
    fields?: { id: string; name?: string; label: string; type?: string }[];
    isMultiSectionHub?: boolean;
    subSections?: { id: string; title: string; fields?: { id: string; name?: string; label: string; type?: string }[] }[];
  }[] = []
): {
  sectionId: string;
  sheetName: string;
  title: string;
  headers: string[];
  columns: { key: string; header: string }[];
  payload: Record<string, string>;
} {
  const sectionId = String(rec.sectionId || 'sec_social_welfare').trim();

  // Built-in Social Care standalone custom section keeps its canonical sheet name
  if (sectionId === 'sec_social_welfare') {
    const payload = toCleanSheetSocialCarePayload(rec);
    return {
      sectionId,
      sheetName: SOCIAL_CARE_SHEET_NAME,
      title: 'قسم الرعاية الاجتماعية',
      headers: SOCIAL_CARE_SHEET_HEADERS,
      columns: SOCIAL_CARE_SHEET_HEADERS.map((h) => ({ key: h, header: h })),
      payload
    };
  }

  let matchedSection: any = null;
  let matchedSub: any = null;

  if (sectionId.includes('__')) {
    const [parentId, subId] = sectionId.split('__');
    matchedSection = customSections.find((s) => s.id === parentId);
    if (matchedSection && Array.isArray(matchedSection.subSections)) {
      matchedSub = matchedSection.subSections.find((sub: any) => sub.id === subId);
    }
  } else {
    matchedSection = customSections.find((s) => s.id === sectionId);
  }

  const effectiveFields = matchedSub
    ? (matchedSub.fields || [])
    : (matchedSection?.fields || []);

  const title = matchedSub
    ? `${matchedSection?.title || ''} - ${matchedSub.title}`.trim()
    : (matchedSection?.title || rec.sectionTitle || sectionId);

  const sheetName =
    rec.sheetName ||
    (matchedSection
      ? buildCustomSectionSheetName(matchedSection.title, matchedSub?.title)
      : buildCustomSectionSheetName(title));

  const d = (rec && typeof rec.data === 'object' && rec.data) ? rec.data : {};
  const columns: { key: string; header: string }[] = [
    { key: 'id', header: 'معرف القيد' }
  ];

  const payload: Record<string, string> = {
    id: cleanSheetCell(rec.id),
    sectionId: cleanSheetCell(sectionId),
    'معرف القيد': cleanSheetCell(rec.id),
    createdAt: cleanSheetCell(rec.createdAt || new Date().toISOString().split('T')[0]),
    'تاريخ الإنشاء': cleanSheetCell(rec.createdAt || new Date().toISOString().split('T')[0]),
    createdBy: cleanSheetCell(rec.createdBy || 'موظف النظام'),
    'الموظف المسؤول': cleanSheetCell(rec.createdBy || 'موظف النظام')
  };

  const addedHeaders = new Set<string>(['معرف القيد', 'تاريخ الإنشاء', 'الموظف المسؤول']);

  for (const field of effectiveFields) {
    const label = cleanSheetCell(field.label || field.name || field.id);
    if (!label || addedHeaders.has(label)) continue;
    addedHeaders.add(label);
    const val = cleanSheetCell(d[field.id] ?? d[field.name] ?? d[label] ?? '');
    columns.push({ key: field.id, header: label });
    payload[label] = val;
    payload[field.id] = val;
  }

  // Also include any extra keys on rec.data not in field definitions (auto-register as dynamic columns!)
  for (const [k, rawVal] of Object.entries(d)) {
    if (payload[k] !== undefined || addedHeaders.has(k)) continue;
    const cleaned = cleanSheetCell(rawVal);
    if (!cleaned) continue;
    addedHeaders.add(k);
    columns.push({ key: k, header: k });
    payload[k] = cleaned;
  }

  columns.push(
    { key: 'createdAt', header: 'تاريخ الإنشاء' },
    { key: 'createdBy', header: 'الموظف المسؤول' }
  );

  return {
    sectionId,
    sheetName,
    title,
    headers: columns.map((c) => c.header),
    columns,
    payload
  };
}

