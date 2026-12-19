import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { OfficeRequest, ProcessingStatus, RequestStatus, Priority, WorkflowStage, Citizen } from '../types';
import { 
  FolderKanban, 
  Search, 
  Plus, 
  Paperclip, 
  Clock, 
  Printer, 
  UserPlus, 
  Phone, 
  MapPin, 
  SendHorizontal, 
  Eye, 
  CheckCircle, 
  CheckCircle2,
  XCircle,
  Scan, 
  Users2, 
  ArrowLeft, 
  Sliders, 
  FileText, 
  AlertCircle,
  Trash2,
  AlertTriangle,
  Sparkles,
  FileImage,
  Users,
  Upload,
  LogIn,
  ShieldCheck,
  Maximize2,
  Download,
  BarChart2,
  Lock,
  ShieldAlert,
  Flame,
  Layers,
  Briefcase,
  Copy
} from 'lucide-react';
import { CustomSectionsManager } from './developer/CustomSectionsManager';
import { AiRequestDrafterModal } from './AiRequestDrafterModal';
import { SmartImageArchiveModule } from './SmartImageArchiveModule';
import { ReferrersStats } from './ReferrersStats';
import { OfficeIconTilesGrid, OfficeTileItem } from './OfficeIconTilesGrid';
import { DailyWorkAdminSection } from './DailyWorkAdminSection';
import { DataCrossMatchingModule } from './DataCrossMatchingModule';
import { BlacklistModule } from './BlacklistModule';
import { DepartmentAnalyticsDashboard } from './DepartmentAnalyticsDashboard';
import { SYSTEM_PERMISSIONS } from '../types';
import { exportUnifiedSystemExcel } from '../services/unifiedExcelExporter';
import { SmartExcelImporterModal } from './SmartExcelImporterModal';
import { SearchableSelect } from './SearchableSelect';
import { PlusCircle, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { printImageIsolated, printSingleOutgoingReceipt } from '../utils/printReceiptHelper';
import { computeNextOutgoingNumber, extractOutgoingSequence, MAX_VALID_OUTGOING_SEQ, normalizeDateForInput } from '../utils/outgoingNumberHelper';
import { getLocalTodayIsoDate } from '../utils/archiveHelper';

export const AdminModule: React.FC = () => {
  const { 
    requests, 
    addRequest, 
    updateRequest, 
    deleteRequest,
    citizens, 
    updateCitizen,
    deleteCitizen,
    interviews,
    cheques,
    organizationRecords,
    officialLetters,
    customSections,
    customRecords,
    systemSettings,
    updateSystemSettings,
    getDropdownOptions, 
    addDocument,
    currentUser,
    users,
    switchUser,
    setSelectedCitizenForHistory,
    setPrintableBadgeCitizen,
    setActiveSection,
    forwardCitizenWorkflow,
    forwardRequestWorkflow,
    exportToExcel,
    canDownloadDatabase,
    checkIfCitizenBlocked,
    loadFullRequestDetails
  } = useApp();

  const handleExportComprehensiveExcel = () => {
    exportUnifiedSystemExcel({
      citizens,
      requests,
      interviews,
      cheques,
      organizationRecords,
      officialLetters,
      customSections,
      customRecords,
      officeName: systemSettings.officeName || systemSettings.appName,
      exporterName: currentUser?.FullName || 'مدير الإدارة'
    });
  };

  const [activeTab, setActiveTab] = useState<'hub' | 'daily_work' | 'requests_list' | 'reception_citizens' | 'smart_images' | 'data_cross' | 'blacklist' | 'referrers' | 'department_staff' | 'manage_departments'>('hub');

  const [searchQuery, setSearchQuery] = useState('');
  const [receptionSearch, setReceptionSearch] = useState('');
  const [selectedEntityFilter, setSelectedEntityFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState('all');
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'مستلم' | 'غير مستلم'>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | 'personal' | 'men' | 'women' | 'independent' | 'dependent'>('all');
  const [directorDecisionFilter, setDirectorDecisionFilter] = useState<'all' | 'pending' | 'special' | 'general' | 'rejected'>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showAiDrafterModal, setShowAiDrafterModal] = useState(false);
  const [showExcelImporterModal, setShowExcelImporterModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<OfficeRequest | null>(null);
  const [requestToDelete, setRequestToDelete] = useState<OfficeRequest | null>(null);
  const [citizenToDelete, setCitizenToDelete] = useState<Citizen | null>(null);

  // Attached document image in Request state (حفظ صورة الوثيقة كما هي مع توثيق اسم الموظف والتاريخ)
  const [attachedScanImage, setAttachedScanImage] = useState<string | null>(null);
  const [scanUploadedBy, setScanUploadedBy] = useState<string>('');
  const [scanUploadedAt, setScanUploadedAt] = useState<string>('');
  const [fullPreviewScan, setFullPreviewScan] = useState<{
    url: string;
    uploadedBy: string;
    uploadedAt: string;
    requestTitle: string;
    citizenName: string;
  } | null>(null);

  // Attendance and Dependency form state
  const [attendanceType, setAttendanceType] = useState<string>('شخصياً');
  const [dependencyStatus, setDependencyStatus] = useState<string>('مستقل');
  const [visibleRequestsLimit, setVisibleRequestsLimit] = useState<number>(50);
  const [visibleReceptionLimit, setVisibleReceptionLimit] = useState<number>(50);

  // Referral Modal state
  const [referralTargetCitizen, setReferralTargetCitizen] = useState<Citizen | null>(null);
  const [referralTargetRequest, setReferralTargetRequest] = useState<OfficeRequest | null>(null);
  const [referralStage, setReferralStage] = useState<WorkflowStage>('مدير التنظيم');
  const [referralDirective, setReferralDirective] = useState('');
  const [showReferralModal, setShowReferralModal] = useState(false);

  // Form states
  const [selectedCitizenId, setSelectedCitizenId] = useState('');
  const [manualCitizenName, setManualCitizenName] = useState('');
  const [manualCitizenPhone, setManualCitizenPhone] = useState('');
  const [manualCitizenAddress, setManualCitizenAddress] = useState('');
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [entity, setEntity] = useState('وزارة العمل والشؤون الاجتماعية (شبكة الحماية)');
  const [customEntity, setCustomEntity] = useState('');
  const [requestStatus, setRequestStatus] = useState<RequestStatus>('مستلم');
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>('قيد التدقيق');
  const [priority, setPriority] = useState<Priority>('عام');
  const [details, setDetails] = useState('');
  const [attachmentReq, setAttachmentReq] = useState('');
  const [attachmentResp, setAttachmentResp] = useState('');
  const [deputyNotes, setDeputyNotes] = useState('');
  const [editableCitizenName, setEditableCitizenName] = useState('');
  const [editableCitizenPhone, setEditableCitizenPhone] = useState('');

  // Outgoing number & Official Outgoing Popup Card for "إنشاء طلب إداري فوري" (same experience as إكمال الطلب)
  const [formOutgoingNumber, setFormOutgoingNumber] = useState('');
  const [formOutgoingDate, setFormOutgoingDate] = useState(() => getLocalTodayIsoDate());
  const [copiedInstantOutgoing, setCopiedInstantOutgoing] = useState(false);
  const [savedInstantCard, setSavedInstantCard] = useState<{
    outgoingNumber: string;
    outgoingDate: string;
    citizenName: string;
    phone: string;
    entity: string;
    subject: string;
    address: string;
    status: string;
    deliveryStatus: 'مستلم' | 'غير مستلم';
    notes: string;
    attachedImage?: string;
  } | null>(null);

  const openInstantDirectRequestModal = () => {
    setEditingRequest(null);
    setManualCitizenName('');
    setManualCitizenPhone('');
    setManualCitizenAddress('');
    setCreateFormError(null);
    setDetails('');
    setCustomEntity('');
    setAttachmentReq('');
    setAttachmentResp('');
    setDeputyNotes('');
    setAttachedScanImage(null);
    setScanUploadedBy('');
    setScanUploadedAt('');
    setProcessingStatus('منجز');
    setRequestStatus('مستلم');
    setSelectedCitizenId(citizens[0]?.Citizen_ID || '');
    const computed = computeNextOutgoingNumber(requests, systemSettings, officialLetters, customRecords);
    setFormOutgoingNumber(computed.nextNumber);
    setFormOutgoingDate((systemSettings?.defaultOutgoingDate || '').trim() || getLocalTodayIsoDate());
    setShowAddModal(true);
  };

  const entitiesList = getDropdownOptions('Entity');
  const requestStatusOptions = ['مستلم', 'غير مستلم', 'معاد', 'غير مستوفي للشروط', 'خاص'];
  const processingStatusOptions = ['قيد التدقيق', 'مرسل إلى الوزارة/الهيئة', 'منجز', 'تم الطباعة', 'بانتظار الموافقة', 'مرفوض'];
  const priorityOptions = ['عام', 'عاجل', 'خاص جداً'];
  const attendanceTypeOptions = ['شخصياً', 'عبر معتمد', 'وكيل'];
  const dependencyStatusOptions = ['مستقل', 'غير مستقل'];

  const citizenMap = React.useMemo(() => {
    const map = new Map<string, Citizen>();
    (citizens || []).forEach(c => {
      if (c?.Citizen_ID) map.set(c.Citizen_ID, c);
    });
    return map;
  }, [citizens]);

  const filterCounts = React.useMemo(() => {
    let personal = 0;
    let men = 0;
    let women = 0;
    let independent = 0;
    let dependent = 0;
    let directorPending = 0;
    let directorRejected = 0;
    let directorSpecial = 0;
    let directorGeneral = 0;

    (requests || []).forEach(req => {
      const cit = citizenMap.get(req.Citizen_ID);
      const gender = cit?.Gender || 'ذكر';
      const att = req.AttendanceType || cit?.AttendanceType || 'شخصياً';
      const dep = req.DependencyStatus || cit?.DependencyStatus || 'مستقل';

      if (att === 'شخصياً') personal++;
      if (gender === 'ذكر') men++;
      if (gender === 'أنثى') women++;
      if (dep === 'مستقل') independent++;
      if (dep === 'غير مستقل') dependent++;

      // Director decisions counts (exclude historical Excel archive imports from pending queue)
      const isHist = Boolean(req.IsHistoricalImported || req.IsArchived || req.DirectorDecision === 'مؤرشف');
      const resolvedDec =
        req.DirectorDecision === 'حظر' || req.IsBlocked
          ? 'حظر'
          : req.DirectorDecision === 'خاص' || req.pathType === 'private' || req.route === 'private'
          ? 'خاص'
          : req.DirectorDecision === 'عام' || req.pathType === 'public' || req.route === 'public'
          ? 'عام'
          : req.DirectorDecision === 'رفض' || req.pathType === 'rejected' || req.route === 'rejected'
          ? 'رفض'
          : '';
      if (!isHist && !resolvedDec) directorPending++;
      else if (resolvedDec === 'رفض' || resolvedDec === 'حظر') directorRejected++;
      else if (resolvedDec === 'خاص') directorSpecial++;
      else if (resolvedDec === 'عام') directorGeneral++;
    });

    return {
      all: requests.length,
      personal,
      men,
      women,
      independent,
      dependent,
      directorPending,
      directorRejected,
      directorSpecial,
      directorGeneral
    };
  }, [requests, citizenMap]);

  const filteredRequests = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const parseTs = (r: OfficeRequest) => {
      const raw = String(r.UpdatedAt || r.CreatedAt || '').trim();
      if (!raw) return 0;
      let t = Date.parse(raw);
      if (isNaN(t) && /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)) {
        t = Date.parse(raw.replace(' ', 'T'));
      }
      return isNaN(t) ? 0 : t;
    };
    return (requests || []).filter(req => {
      if (!req) return false;
      const matchesSearch = !q || (
        (req.Request_ID && req.Request_ID.toLowerCase().includes(q)) ||
        (req.CitizenName && req.CitizenName.toLowerCase().includes(q)) ||
        (req.Details && req.Details.toLowerCase().includes(q)) ||
        (req.Entity && req.Entity.toLowerCase().includes(q)) ||
        (req.OutgoingNumber && req.OutgoingNumber.toLowerCase().includes(q))
      );

      const matchesEntity = selectedEntityFilter === 'all' || req.Entity === selectedEntityFilter;
      const matchesStatus = selectedStatusFilter === 'all' || req.ProcessingStatus === selectedStatusFilter;
      const matchesPriority = selectedPriorityFilter === 'all' || req.Priority === selectedPriorityFilter;

      const cit = citizenMap.get(req.Citizen_ID);
      const gender = cit?.Gender || 'ذكر';
      const att = req.AttendanceType || cit?.AttendanceType || 'شخصياً';
      const dep = req.DependencyStatus || cit?.DependencyStatus || 'مستقل';

      let matchesCategory = true;
      if (filterCategory === 'personal') matchesCategory = att === 'شخصياً';
      else if (filterCategory === 'men') matchesCategory = gender === 'ذكر';
      else if (filterCategory === 'women') matchesCategory = gender === 'أنثى';
      else if (filterCategory === 'independent') matchesCategory = dep === 'مستقل';
      else if (filterCategory === 'dependent') matchesCategory = dep === 'غير مستقل';

      const isHist = Boolean(req.IsHistoricalImported || req.IsArchived || req.DirectorDecision === 'مؤرشف');
      const resolvedDec =
        req.DirectorDecision === 'حظر' || req.IsBlocked
          ? 'حظر'
          : req.DirectorDecision === 'خاص' || req.pathType === 'private' || req.route === 'private'
          ? 'خاص'
          : req.DirectorDecision === 'عام' || req.pathType === 'public' || req.route === 'public'
          ? 'عام'
          : req.DirectorDecision === 'رفض' || req.pathType === 'rejected' || req.route === 'rejected'
          ? 'رفض'
          : '';
      let matchesDirector = true;
      if (directorDecisionFilter === 'pending') matchesDirector = !isHist && !resolvedDec;
      else if (directorDecisionFilter === 'special') matchesDirector = resolvedDec === 'خاص';
      else if (directorDecisionFilter === 'general') matchesDirector = resolvedDec === 'عام';
      else if (directorDecisionFilter === 'rejected') matchesDirector = resolvedDec === 'رفض' || resolvedDec === 'حظر';

      const isDelivered = req.DeliveryStatus === 'مستلم' || req.RequestStatus === 'مستلم';
      const matchesDelivery =
        deliveryFilter === 'all' ||
        (deliveryFilter === 'مستلم' && isDelivered) ||
        (deliveryFilter === 'غير مستلم' && !isDelivered);

      return matchesSearch && matchesEntity && matchesStatus && matchesPriority && matchesCategory && matchesDirector && matchesDelivery;
    }).sort((a, b) => parseTs(b) - parseTs(a));
  }, [requests, searchQuery, selectedEntityFilter, selectedStatusFilter, selectedPriorityFilter, filterCategory, directorDecisionFilter, deliveryFilter, citizenMap]);

  const filteredReceptionCitizens = React.useMemo(() => {
    const q = receptionSearch.toLowerCase().trim();
    const parseTs = (c: Citizen) => {
      const raw = String(c.UpdatedAt || c.CreatedAt || '').trim();
      if (!raw) return 0;
      let t = Date.parse(raw);
      if (isNaN(t) && /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)) {
        t = Date.parse(raw.replace(' ', 'T'));
      }
      return isNaN(t) ? 0 : t;
    };
    return (citizens || []).filter(c => {
      if (!c || c.IsHistoricalImported || c.IsArchived) return false;
      if (!q) return true;
      return (
        (c.FullName && c.FullName.toLowerCase().includes(q)) ||
        (c.Citizen_ID && c.Citizen_ID.toLowerCase().includes(q)) ||
        (c.Phone1 && c.Phone1.includes(q)) ||
        (c.District && c.District.toLowerCase().includes(q)) ||
        (c.Surname && c.Surname.toLowerCase().includes(q))
      );
    }).sort((a, b) => parseTs(b) - parseTs(a));
  }, [citizens, receptionSearch]);

  const openReferralForCitizen = (cit: Citizen) => {
    setReferralTargetCitizen(cit);
    setReferralTargetRequest(null);
    setReferralStage('مدير التنظيم');
    setReferralDirective(`تم استلام وتدقيق ملف المراجع (${cit.FullName}) في الإدارة وإحالته لقسم التنظيم للمتابعة الميدانية والانتخابية.`);
    setShowReferralModal(true);
  };

  const openReferralForRequest = (req: OfficeRequest, cit?: Citizen) => {
    setReferralTargetRequest(req);
    setReferralTargetCitizen(cit || null);
    setReferralStage('مدير التنظيم');
    setReferralDirective(`تم تسليم الطلب (${req.Request_ID}) للمراجع (${req.CitizenName}) وضبط الحالة على «مستلم» وإحالته لقسم التنظيم للمتابعة الميدانية.`);
    setShowReferralModal(true);
  };

  const isReferralRequestDelivered = referralTargetRequest
    ? referralTargetRequest.DeliveryStatus === 'مستلم' || referralTargetRequest.RequestStatus === 'مستلم'
    : true;
  const isOrgReferralBlockedByDelivery =
    referralStage === 'مدير التنظيم' && Boolean(referralTargetRequest) && !isReferralRequestDelivered;

  const handleConfirmReferral = () => {
    if (isOrgReferralBlockedByDelivery) return;

    if (referralTargetRequest) {
      forwardRequestWorkflow(
        referralTargetRequest.Request_ID,
        referralStage,
        referralDirective.trim()
      );
    } else if (referralTargetCitizen) {
      forwardCitizenWorkflow(
        referralTargetCitizen.Citizen_ID,
        referralStage,
        referralDirective.trim()
      );
    }
    setShowReferralModal(false);
    setReferralTargetCitizen(null);
    setReferralTargetRequest(null);
    setReferralDirective('');
  };

  const handleSaveRequest = (e: React.FormEvent) => {
    e.preventDefault();

    const finalEntity = entity === 'أخرى' && customEntity ? customEntity.trim() : entity;

    if (editingRequest) {
      const finalName = editableCitizenName.trim() || editingRequest.CitizenName;
      const finalPhone = editableCitizenPhone.trim() || editingRequest.CitizenPhone;
      const editedOutgoingNum = formOutgoingNumber.trim();
      const existingSavedDate = (editingRequest.OutgoingDate && String(editingRequest.OutgoingDate).trim()) || '';
      const resolvedOutgoingNum = editedOutgoingNum || editingRequest.OutgoingNumber;
      const resolvedOutgoingDate =
        formOutgoingDate.trim() ||
        existingSavedDate ||
        (resolvedOutgoingNum ? ((systemSettings?.defaultOutgoingDate || '').trim() || getLocalTodayIsoDate()) : '');

      updateRequest({
        ...editingRequest,
        CitizenName: finalName,
        CitizenPhone: finalPhone,
        Entity: finalEntity,
        OutgoingNumber: resolvedOutgoingNum || undefined,
        OutgoingDate: resolvedOutgoingDate || undefined,
        RequestStatus: requestStatus,
        ProcessingStatus: processingStatus,
        Priority: priority,
        Details: details,
        AttachmentRequest: attachmentReq || editingRequest.AttachmentRequest,
        AttachmentResponse: attachmentResp || editingRequest.AttachmentResponse,
        DeputyNotes: deputyNotes,
        AttendanceType: attendanceType,
        DependencyStatus: dependencyStatus,
        AttachedRequestImage: attachedScanImage || undefined,
        ScanUploadedBy: attachedScanImage ? (scanUploadedBy || currentUser?.FullName || 'موظف الإدارة') : undefined,
        ScanUploadedAt: attachedScanImage ? (scanUploadedAt || new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' })) : undefined,
        ScanAttachments: attachedScanImage && attachedScanImage !== editingRequest.AttachedRequestImage ? [
          ...(editingRequest.ScanAttachments || []),
          {
            id: `SCAN-${Date.now()}`,
            url: attachedScanImage,
            fileName: `مسح ضوئي: ${details.slice(0, 30)}`,
            uploadedBy: currentUser?.FullName || 'موظف الإدارة',
            uploadedAt: new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' })
          }
        ] : editingRequest.ScanAttachments
      });

      if (editedOutgoingNum) {
        const editedSeq = extractOutgoingSequence(editedOutgoingNum).seq;
        if (editedSeq > 0 && editedSeq <= MAX_VALID_OUTGOING_SEQ) {
          const preserveMode = systemSettings?.outgoingBaselineMode || 'auto';
          const nowIso = new Date().toISOString();
          if (systemSettings?.officeBranch === 'suq_al_shuyoukh') {
            const cur = Number(systemSettings?.lastOutgoingNumberSuq) || 0;
            if (cur > MAX_VALID_OUTGOING_SEQ || editedSeq >= cur) {
              updateSystemSettings({
                lastOutgoingNumberSuq: editedSeq,
                outgoingBaselineMode: preserveMode,
                outgoingBaselineSetAt: nowIso,
                lastRegisteredName: finalName,
                lastOutgoingRaw: editedOutgoingNum
              });
            }
          } else {
            const cur = Number(systemSettings?.lastOutgoingNumberNasiriyah) || 0;
            if (cur > MAX_VALID_OUTGOING_SEQ || editedSeq >= cur) {
              updateSystemSettings({
                lastOutgoingNumberNasiriyah: editedSeq,
                outgoingBaselineMode: preserveMode,
                outgoingBaselineSetAt: nowIso,
                lastRegisteredName: finalName,
                lastOutgoingRaw: editedOutgoingNum
              });
            }
          }
        }
      }

      // Also sync citizen master record if name or phone changed
      const targetCit = citizens.find(c => c.Citizen_ID === editingRequest.Citizen_ID);
      if (targetCit) {
        updateCitizen({
          ...targetCit,
          FullName: finalName,
          Phone1: finalPhone
        });
      }

      setEditingRequest(null);
    } else {
      setCreateFormError(null);
      const cleanName = manualCitizenName.trim();
      const cleanPhone = manualCitizenPhone.trim();
      if (!cleanName) {
        setCreateFormError('يرجى كتابة اسم صاحب الطلب (المراجع) أولاً.');
        return;
      }

      // Live Blacklist Check by typed name or phone
      const blockedCheck = checkIfCitizenBlocked(cleanName, cleanPhone);
      if (blockedCheck.isBlocked && blockedCheck.citizen) {
        setCreateFormError(
          `⛔ تنبيه فوري: المواطن "${blockedCheck.citizen.FullName}" مدرج في القائمة السوداء (سبب الحظر: ${blockedCheck.citizen.BlockReason || 'غير محدد'}) ولا يمكن تسجيل طلب جديد له.`
        );
        return;
      }

      // Link to existing Citizen_ID only if exact normalized match exists, otherwise create a standalone Admin Citizen_ID (does NOT clutter Reception)
      const normInput = cleanName.toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ');
      const existingMatch = citizens.find(c =>
        c &&
        (c.FullName || '').trim().toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ') === normInput
      );
      const resolvedCitizenId = existingMatch?.Citizen_ID || `ADM-CIT-${Date.now().toString(36).toUpperCase()}`;

      const nowStamp = new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' });
      const currentUploader = currentUser?.FullName || 'موظف الإدارة';
      const computedNext = computeNextOutgoingNumber(requests, systemSettings, officialLetters, customRecords);
      const todayIso = getLocalTodayIsoDate();
      const finalOutgoingNumber = formOutgoingNumber.trim() || computedNext.nextNumber;
      const finalOutgoingDate = formOutgoingDate.trim() || todayIso;
      const deliveryVal: 'مستلم' | 'غير مستلم' = requestStatus === 'مستلم' ? 'مستلم' : 'غير مستلم';
      const resolvedPhone = cleanPhone || existingMatch?.Phone1 || '';
      const resolvedAddress = manualCitizenAddress.trim() || existingMatch?.District || 'الناصرية';

      // Direct instant administrative request:
      // 1) Issues official outgoing number & date immediately
      // 2) Does NOT trigger any notifications to Director or anyone (skipNotification: true)
      // 3) Does NOT record in Oversight / Audit section (skipAuditLog: true, IsDirectInstantRequest: true)
      addRequest(
        {
          Citizen_ID: resolvedCitizenId,
          CitizenName: cleanName,
          CitizenPhone: resolvedPhone,
          CitizenAddress: manualCitizenAddress.trim() || existingMatch?.District || undefined,
          Address: resolvedAddress,
          Entity: finalEntity,
          OutgoingNumber: finalOutgoingNumber,
          OutgoingDate: finalOutgoingDate,
          RequestStatus: requestStatus,
          DeliveryStatus: deliveryVal,
          DeliveredAt: deliveryVal === 'مستلم' ? finalOutgoingDate : undefined,
          DeliveredBy: deliveryVal === 'مستلم' ? currentUploader : undefined,
          ProcessingStatus: processingStatus || 'منجز',
          Priority: priority,
          Details: details,
          AttachmentRequest: attachmentReq || undefined,
          AttachmentResponse: attachmentResp || undefined,
          DeputyNotes: deputyNotes || undefined,
          AttendanceType: attendanceType,
          DependencyStatus: dependencyStatus,
          CurrentStage: 'مكتمل',
          DirectorDecision: 'مؤرشف',
          IsDirectInstantRequest: true,
          RegisteredVia: 'إدارة',
          CreatedBy: currentUser ? currentUser.FullName : 'قسم الإدارة',
          AttachedRequestImage: attachedScanImage || undefined,
          ScanUploadedBy: attachedScanImage ? currentUploader : undefined,
          ScanUploadedAt: attachedScanImage ? nowStamp : undefined,
          ScanAttachments: attachedScanImage ? [
            {
              id: `DOC-${Date.now()}`,
              url: attachedScanImage,
              fileName: `وثيقة مرفقة: ${details.slice(0, 30)}`,
              uploadedBy: currentUploader,
              uploadedAt: nowStamp
            }
          ] : []
        },
        { skipAuditLog: true, skipNotification: true }
      );

      const nextSeq = extractOutgoingSequence(finalOutgoingNumber).seq;
      if (nextSeq > 0 && nextSeq <= MAX_VALID_OUTGOING_SEQ) {
        const preserveMode = systemSettings?.outgoingBaselineMode || 'auto';
        const nowIso = new Date().toISOString();
        if (systemSettings?.officeBranch === 'suq_al_shuyoukh') {
          const cur = Number(systemSettings?.lastOutgoingNumberSuq) || 0;
          if (cur > MAX_VALID_OUTGOING_SEQ || nextSeq >= cur) {
            updateSystemSettings({
              lastOutgoingNumberSuq: nextSeq,
              outgoingBaselineMode: preserveMode,
              outgoingBaselineSetAt: nowIso,
              lastRegisteredName: cleanName,
              lastOutgoingRaw: finalOutgoingNumber
            });
          }
        } else {
          const cur = Number(systemSettings?.lastOutgoingNumberNasiriyah) || 0;
          if (cur > MAX_VALID_OUTGOING_SEQ || nextSeq >= cur) {
            updateSystemSettings({
              lastOutgoingNumberNasiriyah: nextSeq,
              outgoingBaselineMode: preserveMode,
              outgoingBaselineSetAt: nowIso,
              lastRegisteredName: cleanName,
              lastOutgoingRaw: finalOutgoingNumber
            });
          }
        }
      }

      // If document attached, archive silently (without logging in Oversight/Audit)
      if (attachmentReq) {
        addDocument(
          {
            Citizen_ID: resolvedCitizenId,
            CitizenName: cleanName,
            Title: `مرفق طلب: ${details.slice(0, 30)}`,
            Category: 'طلب مقدم',
            FileUrl: 'https://images.unsplash.com/photo-1568667256549-094345857637?w=600&auto=format&fit=crop&q=80',
            FileType: 'pdf',
            FileSize: '1.5 MB',
            UploadedBy: currentUser?.FullName || 'موظف الإدارة'
          },
          { skipAuditLog: true }
        );
      }

      setShowAddModal(false);
      setCopiedInstantOutgoing(false);
      setSavedInstantCard({
        outgoingNumber: finalOutgoingNumber,
        outgoingDate: finalOutgoingDate,
        citizenName: cleanName,
        phone: resolvedPhone || 'غير مسجل',
        entity: finalEntity,
        subject: details,
        address: resolvedAddress,
        status: processingStatus || 'منجز',
        deliveryStatus: deliveryVal,
        notes: deputyNotes || '',
        attachedImage: attachedScanImage || undefined
      });
    }

    // Reset
    setManualCitizenName('');
    setManualCitizenPhone('');
    setManualCitizenAddress('');
    setSelectedCitizenId('');
    setCreateFormError(null);
    setDetails('');
    setCustomEntity('');
    setAttachmentReq('');
    setAttachmentResp('');
    setDeputyNotes('');
    setAttendanceType('شخصياً');
    setDependencyStatus('مستقل');
    setAttachedScanImage(null);
    setScanUploadedBy('');
    setScanUploadedAt('');
  };

  const handleUploadScanFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        setAttachedScanImage(result);
        const uploaderName = currentUser?.FullName || 'موظف الإدارة';
        const nowStamp = new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' });
        setScanUploadedBy(uploaderName);
        setScanUploadedAt(nowStamp);
      };
      reader.readAsDataURL(file);
    }
  };

  const openEditModal = (req: OfficeRequest) => {
    setEditingRequest(req);
    setSelectedCitizenId(req.Citizen_ID);
    setEditableCitizenName(req.CitizenName || '');
    setEditableCitizenPhone(req.CitizenPhone || '');
    setEntity(req.Entity);
    setFormOutgoingNumber((req.OutgoingNumber && String(req.OutgoingNumber).trim()) || '');
    setFormOutgoingDate(normalizeDateForInput(req.OutgoingDate));
    setRequestStatus(req.RequestStatus);
    setProcessingStatus(req.ProcessingStatus);
    setPriority(req.Priority);
    setDetails(req.Details);
    setAttachmentReq(req.AttachmentRequest || '');
    setAttachmentResp(req.AttachmentResponse || '');
    setDeputyNotes(req.DeputyNotes || '');
    const cit = citizenMap.get(req.Citizen_ID);
    setAttendanceType(req.AttendanceType || cit?.AttendanceType || 'شخصياً');
    setDependencyStatus(req.DependencyStatus || cit?.DependencyStatus || 'مستقل');
    setAttachedScanImage(req.AttachedRequestImage || null);
    setScanUploadedBy(req.ScanUploadedBy || '');
    setScanUploadedAt(req.ScanUploadedAt || '');

    // Hydrate full scan attachments/extra fields on demand when opening details/edit modal
    if (req.Request_ID) {
      const targetReqId = req.Request_ID;
      loadFullRequestDetails(targetReqId).then(fullReq => {
        if (!fullReq) return;
        setEditingRequest(prev => (prev && prev.Request_ID === targetReqId ? fullReq : prev));
        if (fullReq.AttachedRequestImage) {
          setAttachedScanImage(curr => curr || fullReq.AttachedRequestImage || null);
        }
        if (fullReq.AttachmentRequest) {
          setAttachmentReq(curr => curr || fullReq.AttachmentRequest || '');
        }
        if (fullReq.AttachmentResponse) {
          setAttachmentResp(curr => curr || fullReq.AttachmentResponse || '');
        }
        if (fullReq.ScanUploadedBy) {
          setScanUploadedBy(curr => curr || fullReq.ScanUploadedBy || '');
        }
        if (fullReq.ScanUploadedAt) {
          setScanUploadedAt(curr => curr || fullReq.ScanUploadedAt || '');
        }
      }).catch(() => {});
    }
  };

  const openCreateForCitizen = (citId: string) => {
    setEditingRequest(null);
    setSelectedCitizenId(citId);
    setDetails('');
    const cit = citizenMap.get(citId);
    setManualCitizenName(cit?.FullName || '');
    setManualCitizenPhone(cit?.Phone1 || '');
    setManualCitizenAddress(cit?.District || cit?.ResidentialArea || '');
    setCreateFormError(null);
    setProcessingStatus('منجز');
    setRequestStatus('مستلم');
    setAttendanceType(cit?.AttendanceType || 'شخصياً');
    setDependencyStatus(cit?.DependencyStatus || 'مستقل');
    setAttachedScanImage(null);
    setScanUploadedBy('');
    setScanUploadedAt('');
    const computed = computeNextOutgoingNumber(requests, systemSettings, officialLetters, customRecords);
    setFormOutgoingNumber(computed.nextNumber);
    setFormOutgoingDate((systemSettings?.defaultOutgoingDate || '').trim() || getLocalTodayIsoDate());
    setShowAddModal(true);
  };

  return (
    <div className="space-y-4 text-right">
      {/* HUB VIEW: Desktop Icon Grid for Administration */}
      {activeTab === 'hub' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">قسم الإدارة ومتابعة المعاملات الحكومية</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {requests.length} معاملة مسجلة
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                سلسلة الإحالات المتكاملة: الاستعلامات ← مدير المكتب ← مدير الإدارة ← مدير التنظيم مع أرشفة رقمية وإحصائيات مباشرة.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setActiveSection('dashboard')}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
                title="الانتقال إلى لوحة تحكم وإحصائيات قسم الإدارة والمعاملات"
              >
                <BarChart2 className="w-4 h-4 text-amber-600" />
                <span>لوحة إحصائيات الإدارة</span>
              </button>

              <button
                onClick={handleExportComprehensiveExcel}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                title="تصدير قاعدة بيانات المنظومة بالكامل بكافة الجداول والصور في ملف Excel واحد"
              >
                <Download className="w-4 h-4" />
                <span>تصدير Excel الشامل</span>
              </button>

              <button
                onClick={() => setShowAiDrafterModal(true)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
                title="توليد وصياغة طلب رسمي بالذكاء الاصطناعي"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>توليد طلب بالذكاء الاصطناعي</span>
              </button>
            </div>
          </div>

          <OfficeIconTilesGrid
          title="أيقونات ومهام قسم الإدارة والمعاملات"
          subtitle="انقر على أي أيقونة للدخول المباشر إلى محتواها وقسم العمل المخصص"
          columns={4}
          items={[
            {
              id: 'adm_direct_create_request',
              title: 'إنشاء طلب إداري فوري (مباشر)',
              subtitle: 'تسجيل طلب وكتاب إداري مباشرة دون الرجوع للاستعلامات أو مدير المكتب',
              icon: PlusCircle,
              iconColor: 'text-blue-600 dark:text-blue-400',
              iconBg: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
              badge: 'فوري ⚡',
              badgeColor: 'bg-blue-600 text-white font-bold',
              onClick: openInstantDirectRequestModal
            },
            {
              id: 'adm_smart_excel_import',
              title: 'استيراد وتصفية إكسل الشامل (حتى 2,000,000)',
              subtitle: 'تصفية الوزارات تلقائياً، تنظيف الهواتف، وتوليد أكواد ONA سحابية فورية',
              icon: FileSpreadsheet,
              iconColor: 'text-emerald-600 dark:text-emerald-400',
              iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
              badge: '2,000,000 سجل ⚡',
              badgeColor: 'bg-emerald-600 text-white font-black animate-pulse',
              onClick: () => setShowExcelImporterModal(true)
            },
            {
              id: 'adm_daily_work',
              title: 'العمل اليومي (الاستعلامات والمدير)',
              subtitle: 'إكمال الطلب، إخراج الصادر، التعديل والحظر',
              icon: Briefcase,
              iconColor: 'text-blue-600 dark:text-blue-400',
              iconBg: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
              badge: citizens.length,
              badgeColor: 'bg-blue-600 text-white font-bold',
              onClick: () => setActiveTab('daily_work')
            },
            {
              id: 'adm_smart_images',
              title: 'أرشيف البريد والصور (Google Drive)',
              subtitle: 'عرض والبحث المباشر في صور وملفات مجلد Drive والنظام',
              icon: FileImage,
              iconColor: 'text-teal-600 dark:text-teal-400',
              iconBg: 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800',
              onClick: () => setActiveTab('smart_images')
            },
            {
              id: 'adm_data_cross',
              title: 'مقاطعة البيانات (البحث الموحد والاستخراج)',
              subtitle: 'بحث حتى 1000 اسم، رعاية، مقابلات، إكسل، PDF وحظر',
              icon: Layers,
              iconColor: 'text-indigo-600 dark:text-indigo-400',
              iconBg: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800',
              badge: '1000 اسم ⚡',
              badgeColor: 'bg-indigo-600 text-white font-bold',
              onClick: () => setActiveTab('data_cross')
            },
            {
              id: 'adm_blacklist',
              title: 'القائمة السوداء (الأشخاص المحظورين)',
              subtitle: 'سجل المحظورين، أسباب الحظر، وإلغاء الحظر',
              icon: ShieldAlert,
              iconColor: 'text-red-600 dark:text-red-400',
              iconBg: 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800',
              badge: citizens.filter(c => c.IsBlocked).length || null,
              badgeColor: 'bg-red-600 text-white animate-pulse font-black',
              onClick: () => setActiveTab('blacklist')
            },
            {
              id: 'adm_all_reqs',
              title: 'كافة المعاملات والطلبات الحكومية',
              subtitle: 'السجل العام للطلبات والكتب مع التصفية والبحث',
              icon: FolderKanban,
              iconColor: 'text-slate-700 dark:text-slate-300',
              iconBg: 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700',
              badge: requests.length,
              badgeColor: 'bg-slate-700 text-white font-bold',
              onClick: () => {
                setActiveTab('requests_list');
                setSelectedStatusFilter('all');
                setSelectedPriorityFilter('all');
              }
            },
            {
              id: 'adm_reception_feed',
              title: 'وارد مراجعي الاستعلامات والإحالات',
              subtitle: 'المواطنون المحالون للإدارة ومسار المعاملة',
              icon: Users,
              iconColor: 'text-cyan-600 dark:text-cyan-400',
              iconBg: 'bg-cyan-50 dark:bg-cyan-950/50 border-cyan-200 dark:border-cyan-800',
              badge: citizens.length,
              badgeColor: 'bg-cyan-600 text-white font-bold',
              onClick: () => setActiveTab('reception_citizens')
            },
            {
              id: 'adm_referrers',
              title: 'إحصائيات التزكيات والمعرفين',
              subtitle: 'المصادر والجهات المحيلة وتزكيات المراجعين',
              icon: Users2,
              iconColor: 'text-indigo-600 dark:text-indigo-400',
              iconBg: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800',
              onClick: () => setActiveTab('referrers')
            },
            {
              id: 'adm_department_staff',
              title: 'كادر قسم الإدارة والصلاحيات',
              subtitle: 'موظفي قسم الإدارة والصلاحيات الممنوحة لهم',
              icon: Users,
              iconColor: 'text-amber-600 dark:text-amber-400',
              iconBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
              badge: users.filter(u => u.Role === 'admin' || u.Department?.includes('الإدارة')).length,
              badgeColor: 'bg-amber-600 text-white font-bold',
              onClick: () => setActiveTab('department_staff')
            },
            {
              id: 'adm_manage_departments',
              title: 'إدارة وتطوير أقسام المكتب',
              subtitle: 'تطوير وتخصيص الأقسام والجهات والبيانات',
              icon: Layers,
              iconColor: 'text-purple-600 dark:text-purple-400',
              iconBg: 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800',
              badge: customSections.length,
              badgeColor: 'bg-purple-600 text-white font-bold',
              onClick: () => setActiveTab('manage_departments')
            },
            ...(canDownloadDatabase(currentUser?.Role) ? [{
              id: 'adm_export',
              title: 'تصدير قاعدة البيانات الشاملة Excel',
              subtitle: 'سحب كشف كامل لكافة الجداول والصور والمرفقات',
              icon: Download,
              iconColor: 'text-teal-600 dark:text-teal-400',
              iconBg: 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800',
              badge: 'شامل Excel 📥',
              badgeColor: 'bg-teal-600 text-white',
              onClick: handleExportComprehensiveExcel
            }] : []),
            {
              id: 'adm_ai_drafter',
              title: 'صياغة بالذكاء الاصطناعي',
              subtitle: 'صياغة الكتب الرسمية والمخاطبات',
              icon: Sparkles,
              iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
              iconBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/50 border-fuchsia-200 dark:border-fuchsia-800',
              onClick: () => setShowAiDrafterModal(true)
            }
          ]}
        />
        </div>
      )}

      {/* SUBVIEW HEADER: Displayed when inside a specific icon/tool */}
      {activeTab !== 'hub' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('hub')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 rotate-180" />
              <span>رجوع إلى لوحة الأيقونات الرئيسية</span>
            </button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-slate-900 dark:text-white">
                {activeTab === 'daily_work' && '💼 العمل اليومي (معاملات الاستعلامات والمدير)'}
                {activeTab === 'smart_images' && '🖼️ أرشيف صور المعاملات والطلبات'}
                {activeTab === 'data_cross' && '🔍 مقاطعة البيانات (البحث الموحد والاستخراج)'}
                {activeTab === 'blacklist' && '🚫 القائمة السوداء (الأشخاص المحظورين)'}
                {activeTab === 'requests_list' && '📁 جدول المعاملات والطلبات الحكومية'}
                {activeTab === 'reception_citizens' && '👥 وارد مراجعي الاستعلامات والإحالات'}
                {activeTab === 'referrers' && '👥 قسم المعرفين وتزكيات المراجعين'}
                {activeTab === 'department_staff' && '👥 كادر قسم الإدارة والصلاحيات'}
                {activeTab === 'manage_departments' && '⚡ إدارة وتطوير أقسام المكتب'}
              </span>
            </div>
          </div>

          {/* Quick Jump Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold">
            <button
              onClick={() => setActiveTab('daily_work')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'daily_work' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              العمل اليومي
            </button>
            <button
              onClick={() => setActiveTab('smart_images')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'smart_images' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              أرشيف الصور
            </button>
            <button
              onClick={() => setActiveTab('data_cross')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'data_cross' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              مقاطعة البيانات
            </button>
            <button
              onClick={() => setActiveTab('blacklist')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'blacklist' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              القائمة السوداء ({citizens.filter(c => c.IsBlocked).length})
            </button>
            <button
              onClick={() => setActiveTab('requests_list')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'requests_list' ? 'bg-slate-800 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              جدول المعاملات
            </button>
          </div>
        </div>
      )}

      {/* Tab: Daily Work (العمل اليومي) */}
      {activeTab === 'daily_work' && (
        <DailyWorkAdminSection
          onOpenSmartArchive={() => setActiveTab('smart_images')}
        />
      )}

      {/* Tab: Data Cross-Matching (مقاطعة البيانات) */}
      {activeTab === 'data_cross' && (
        <DataCrossMatchingModule />
      )}

      {/* Tab: Blacklist (القائمة السوداء) */}
      {activeTab === 'blacklist' && (
        <BlacklistModule />
      )}

      {/* Tab 1: Requests List */}
      {activeTab === 'requests_list' && (
        <>
          {/* Filter Bar */}
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث برقم الطلب، الصادر، الاسم..."
                  className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <select
                  value={selectedEntityFilter}
                  onChange={(e) => setSelectedEntityFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="all">-- تصفية حسب الجهة المعنية (الكل) --</option>
                  {entitiesList.map((ent, idx) => (
                    <option key={idx} value={ent}>{ent}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="all">-- تصفية حسب المسار الإداري (الكل) --</option>
                  <option value="قيد التدقيق">قيد التدقيق</option>
                  <option value="مرسل إلى الوزارة/الهيئة">مرسل إلى الوزارة/الهيئة</option>
                  <option value="منجز">منجز</option>
                  <option value="تم الطباعة">تم الطباعة</option>
                  <option value="بانتظار الموافقة">بانتظار الموافقة</option>
                  <option value="مرفوض">مرفوض</option>
                </select>
              </div>

              <div>
                <select
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value as 'all' | 'مستلم' | 'غير مستلم')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold text-right focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="all">-- حالة الاستلام (الكل) --</option>
                  <option value="مستلم">مستلم ✓ (تم التسليم)</option>
                  <option value="غير مستلم">غير مستلم (بانتظار المواطن)</option>
                </select>
              </div>

              <div>
                <select
                  value={selectedPriorityFilter}
                  onChange={(e) => setSelectedPriorityFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="all">-- تصفية حسب الأولوية (الكل) --</option>
                  <option value="عاجل">عاجل</option>
                  <option value="خاص جداً">خاص جداً</option>
                  <option value="عام">عام</option>
                </select>
              </div>
            </div>

            {/* Quick Category Filter Tabs */}
            <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100 flex-wrap">
              <span className="text-[11px] font-bold text-slate-500">تصنيف المراجعين:</span>
              
              <button
                onClick={() => setFilterCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>الكل</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">{filterCounts.all}</span>
              </button>

              <button
                onClick={() => setFilterCategory('personal')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'personal'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200/60'
                }`}
              >
                <span>حضور شخصي</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-200/50">{filterCounts.personal}</span>
              </button>

              <button
                onClick={() => setFilterCategory('men')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'men'
                    ? 'bg-cyan-700 text-white shadow-xs'
                    : 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border border-cyan-200/60'
                }`}
              >
                <span>رجال فقط</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-cyan-200/50">{filterCounts.men}</span>
              </button>

              <button
                onClick={() => setFilterCategory('women')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'women'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200/60'
                }`}
              >
                <span>نساء فقط</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-200/50">{filterCounts.women}</span>
              </button>

              <button
                onClick={() => setFilterCategory('independent')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'independent'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/60'
                }`}
              >
                <span>مستقلين</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-200/50">{filterCounts.independent}</span>
              </button>

              <button
                onClick={() => setFilterCategory('dependent')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === 'dependent'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'
                }`}
              >
                <span>غير مستقلين</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200/50">{filterCounts.dependent}</span>
              </button>
            </div>

            {/* Quick Director Decision Filter Tabs: Orange, Red, Special, General */}
            <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex-wrap">
              <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <span>تصفية موقف المدير:</span>
              </span>

              <button
                type="button"
                onClick={() => setDirectorDecisionFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  directorDecisionFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <span>الكل ({filterCounts.all})</span>
              </button>

              <button
                type="button"
                onClick={() => setDirectorDecisionFilter('pending')}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  directorDecisionFilter === 'pending'
                    ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100 border border-amber-300 dark:border-amber-700'
                }`}
                title="الطلبات التي لم يُعدل عليها المدير بعد (تظهر بلون برتقالي)"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                <span>قيد مراجعة المدير (برتقالي)</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200/80 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-mono">{filterCounts.directorPending}</span>
              </button>

              <button
                type="button"
                onClick={() => setDirectorDecisionFilter('rejected')}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  directorDecisionFilter === 'rejected'
                    ? 'bg-red-600 text-white shadow-md ring-2 ring-red-400'
                    : 'bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200 hover:bg-red-100 border border-red-300 dark:border-red-700'
                }`}
                title="الطلبات المرفوضة من قبل مدير المكتب (تظهر بلون أحمر)"
              >
                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                <span>مرفوض من المدير (أحمر)</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-200/80 dark:bg-red-900 text-red-950 dark:text-red-100 font-mono">{filterCounts.directorRejected}</span>
              </button>

              <button
                type="button"
                onClick={() => setDirectorDecisionFilter('special')}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  directorDecisionFilter === 'special'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'bg-purple-50 dark:bg-purple-950/50 text-purple-900 dark:text-purple-200 hover:bg-purple-100 border border-purple-300 dark:border-purple-700'
                }`}
              >
                <span>معتمد (مسار خاص)</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-200/80 dark:bg-purple-900 text-purple-950 dark:text-purple-100 font-mono">{filterCounts.directorSpecial}</span>
              </button>

              <button
                type="button"
                onClick={() => setDirectorDecisionFilter('general')}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  directorDecisionFilter === 'general'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-700'
                }`}
              >
                <span>معتمد (مسار عام)</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-200/80 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-100 font-mono">{filterCounts.directorGeneral}</span>
              </button>
            </div>
          </div>

          {/* Requests Table */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-850">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                  جدول المعاملات الإدارية ({filteredRequests.length})
                </span>
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded font-bold border border-amber-300 dark:border-amber-800">
                  البرتقالي: بانتظار المدير • الأحمر: مرفوض من المدير
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                تنعكس ملاحظات وتوجيهات المدير التنفيذي فوراً في هذا الجدول لكل معاملة
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase">
                  <tr>
                    <th className="p-3">رقم الطلب</th>
                    <th className="p-3">اسم المواطن والمعلومات</th>
                    <th className="p-3">الجهة المعنية</th>
                    <th className="p-3">موقف وتوجيه مدير المكتب</th>
                    <th className="p-3">تفاصيل وملاحظات الاستعلامات</th>
                    <th className="p-3">المسار الإداري</th>
                    <th className="p-3">حالة الاستلام</th>
                    <th className="p-3">المرحلة</th>
                    <th className="p-3">الأسبقية</th>
                    <th className="p-3">المرفقات</th>
                    <th className="p-3 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-500">
                        لا توجد طلبات إدارية مطابقة لخيارات البحث والتصفية.
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.slice(0, visibleRequestsLimit).map((req, idx) => {
                      const linkedCit = citizenMap.get(req.Citizen_ID);
                      const isHistImported = Boolean(req.IsHistoricalImported || req.IsArchived || req.DirectorDecision === 'مؤرشف');
                      const isBlockedByDirector = Boolean(req.IsBlocked || linkedCit?.IsBlocked || req.DirectorDecision === 'حظر');
                      const isPendingDirector = !isHistImported && !isBlockedByDirector && !req.DirectorDecision;
                      const isRejectedByDirector = req.DirectorDecision === 'رفض';
                      const isSpecialDirector = req.DirectorDecision === 'خاص' || req.pathType === 'private' || req.route === 'private';
                      const isGeneralDirector = req.DirectorDecision === 'عام' || req.pathType === 'public' || req.route === 'public';

                      return (
                      <tr 
                        key={`${req.Request_ID}-${idx}`} 
                        className={`transition-colors border-b ${
                          isBlockedByDirector
                            ? 'bg-red-100/90 dark:bg-red-950/60 hover:bg-red-100 border-r-4 border-r-red-900 border-red-300 dark:border-red-800'
                            : isPendingDirector
                            ? 'bg-amber-50/90 dark:bg-amber-950/40 hover:bg-amber-100/80 border-r-4 border-r-amber-500 border-amber-200 dark:border-amber-800/60'
                            : isRejectedByDirector
                            ? 'bg-red-50/90 dark:bg-red-950/40 hover:bg-red-100/80 border-r-4 border-r-red-600 border-red-200 dark:border-red-800/60'
                            : isSpecialDirector
                            ? 'bg-purple-50/60 dark:bg-purple-950/30 hover:bg-purple-100/60 border-r-4 border-r-purple-600 border-purple-200 dark:border-purple-800/60'
                            : isGeneralDirector
                            ? 'bg-emerald-50/60 dark:bg-emerald-950/30 hover:bg-emerald-100/60 border-r-4 border-r-emerald-600 border-emerald-200 dark:border-emerald-800/60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-100 dark:border-slate-800'
                        }`}
                      >
                        <td className="p-3 font-mono font-bold text-blue-700 dark:text-blue-400 text-[11px] whitespace-nowrap">
                          {req.Request_ID}
                          <div className="text-[10px] text-slate-400 font-normal">{req.CreatedAt}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">{req.CitizenName}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span>{req.Citizen_ID}</span>
                            {(() => {
                              const cit = linkedCit;
                              const gender = cit?.Gender || 'ذكر';
                              const att = req.AttendanceType || cit?.AttendanceType || 'شخصياً';
                              const dep = req.DependencyStatus || cit?.DependencyStatus || 'مستقل';
                              return (
                                <>
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${gender === 'ذكر' ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800' : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'}`}>
                                    {gender}
                                  </span>
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${att === 'شخصياً' ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800' : 'bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'}`}>
                                    {att}
                                  </span>
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${dep === 'مستقل' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'}`}>
                                    {dep}
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                          {req.AttendanceType === 'بيد شخص آخر (معتمد)' && req.ProxyName && (
                            <div className="text-[10px] text-purple-700 dark:text-purple-300 font-bold mt-1">
                              المعتمد: {req.ProxyName} ({req.ProxyPhone})
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">{req.Entity}</td>
                        
                        {/* Director's Decision Status & Notes Column */}
                        <td className="p-3 min-w-[200px] max-w-xs">
                          {isBlockedByDirector && (
                            <div className="space-y-1 mb-1">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-900 text-white shadow-2xs inline-flex items-center gap-1">
                                <span>🚫 محظور (القائمة السوداء)</span>
                              </span>
                              {(req.BlockReason || linkedCit?.BlockReason) && (
                                <div className="text-[10px] font-bold text-red-950 dark:text-red-200 bg-red-100 dark:bg-red-950/80 p-1.5 rounded-lg border border-red-300 dark:border-red-800 leading-relaxed">
                                  سبب الحظر: {req.BlockReason || linkedCit?.BlockReason}
                                </div>
                              )}
                            </div>
                          )}

                          {isPendingDirector && (
                            <div className="space-y-1">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 shadow-2xs animate-pulse inline-flex items-center gap-1">
                                <span>⚠️ قيد مراجعة المدير (لم يتم التعديل بعد)</span>
                              </span>
                              <div className="text-[10px] text-amber-800 dark:text-amber-300 font-medium">
                                معروض على شاشة مدير المكتب للاعتماد والتوجيه
                              </div>
                            </div>
                          )}

                          {isRejectedByDirector && (
                            <div className="space-y-1">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white shadow-2xs inline-flex items-center gap-1">
                                <span>⛔ مرفوض من قبل مدير المكتب</span>
                              </span>
                              {(req.DirectorNotes || req.DeputyNotes) && (
                                <div className="text-[10px] font-bold text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/60 p-1.5 rounded-lg border border-red-200 dark:border-red-900 mt-1 leading-relaxed">
                                  سبب الرفض: {req.DirectorNotes || req.DeputyNotes}
                                </div>
                              )}
                              {req.DirectorDecisionDate && (
                                <div className="text-[10px] text-red-700 dark:text-red-400 font-mono">
                                  بتاريخ: {req.DirectorDecisionDate}
                                </div>
                              )}
                            </div>
                          )}

                          {isSpecialDirector && (
                            <div className="space-y-1">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-600 text-white shadow-2xs inline-flex items-center gap-1">
                                <span>⭐ معتمد - مسار خاص (المدير)</span>
                              </span>
                            </div>
                          )}

                          {isGeneralDirector && (
                            <div className="space-y-1">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs inline-flex items-center gap-1">
                                <span>✓ معتمد - مسار عام (المدير)</span>
                              </span>
                            </div>
                          )}

                          {/* Director's Written Notes prominently shown */}
                          {req.DirectorNotes && (
                            <div className="mt-1.5 p-2 rounded-xl bg-amber-100/95 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 text-xs font-bold shadow-2xs space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] text-amber-800 dark:text-amber-300 font-black">
                                <span>📝 ملاحظات وتوجيه المدير:</span>
                              </div>
                              <p className="text-xs font-bold leading-relaxed">{req.DirectorNotes}</p>
                            </div>
                          )}
                        </td>

                        {/* Request Details & Reception Inputs */}
                        <td className="p-3 max-w-xs">
                          <p className="line-clamp-2 text-slate-700 dark:text-slate-200 font-medium">{req.Details}</p>
                          {(req.ReceptionNotes || citizenMap.get(req.Citizen_ID)?.ReferralSource) && (
                            <div className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 mt-1 inline-block">
                              ملاحظات الاستعلامات: {req.ReceptionNotes || citizenMap.get(req.Citizen_ID)?.ReferralSource}
                            </div>
                          )}
                          {req.DeputyNotes && !req.DirectorNotes && (
                            <div className="text-[10px] text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded mt-1 border border-amber-200 inline-block">
                              توجيه: {req.DeputyNotes}
                            </div>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            req.ProcessingStatus === 'منجز'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : req.ProcessingStatus === 'مرسل إلى الوزارة/الهيئة'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : req.ProcessingStatus === 'مرفوض' || isRejectedByDirector
                              ? 'bg-red-600 text-white font-black'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {isRejectedByDirector ? 'مرفوض' : req.ProcessingStatus}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {(() => {
                            const isDelivered = req.DeliveryStatus === 'مستلم' || req.RequestStatus === 'مستلم';
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  const next: 'مستلم' | 'غير مستلم' = isDelivered ? 'غير مستلم' : 'مستلم';
                                  updateRequest({
                                    ...req,
                                    DeliveryStatus: next,
                                    RequestStatus: next,
                                    DeliveredAt: next === 'مستلم' ? new Date().toISOString().split('T')[0] : undefined,
                                    DeliveredBy: next === 'مستلم' ? (currentUser?.FullName || 'موظف الإدارة') : undefined
                                  });
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-colors cursor-pointer ${
                                  isDelivered
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300'
                                }`}
                                title="انقر لتحديث حالة استلام المواطن بعد الإنجاز (مستلم / غير مستلم)"
                              >
                                {isDelivered ? 'مستلم ✓' : 'غير مستلم'}
                              </button>
                            );
                          })()}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            {req.CurrentStage || 'مدير الإدارة'}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            req.Priority === 'عاجل' || req.Priority === 'خاص جداً'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            {req.Priority}
                          </span>
                        </td>
                        <td className="p-3">
                          {req.AttachedRequestImage ? (
                            <div 
                              onClick={() => setFullPreviewScan({
                                url: req.AttachedRequestImage!,
                                uploadedBy: req.ScanUploadedBy || 'موظف الإدارة',
                                uploadedAt: req.ScanUploadedAt || req.CreatedAt,
                                requestTitle: req.Details,
                                citizenName: req.CitizenName
                              })}
                              className="p-1 rounded bg-blue-50/80 border border-blue-200 hover:bg-blue-100/90 transition-all flex items-center gap-1.5 cursor-pointer max-w-[170px]"
                              title="انقر لمعاينة صورة المعاملة المرفقة مع اسم الموظف والتاريخ"
                            >
                              <img 
                                src={req.AttachedRequestImage} 
                                alt="مرفق" 
                                className="w-7 h-9 object-cover rounded shadow-2xs border border-slate-200 shrink-0" 
                              />
                              <div className="text-[10px] text-right leading-tight min-w-0">
                                <span className="font-bold text-blue-900 block truncate" title={req.ScanUploadedBy}>
                                  {req.ScanUploadedBy || 'موظف الإدارة'}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500 block truncate">
                                  {req.ScanUploadedAt || req.CreatedAt}
                                </span>
                              </div>
                            </div>
                          ) : (req.AttachmentRequest || req.AttachmentResponse) ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                              <Paperclip className="w-3 h-3" />
                              <span>مرفق</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">لا يوجد</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1">

                            <button
                              onClick={() => {
                                const cit = citizens.find(c => c.Citizen_ID === req.Citizen_ID);
                                openReferralForRequest(req, cit);
                              }}
                              className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              title="إحالة للتنظيم (بعد ضبط حالة الاستلام على مستلم)"
                            >
                              <SendHorizontal className="w-3 h-3" />
                              <span>إحالة للتنظيم</span>
                            </button>

                            <button
                              onClick={() => openEditModal(req)}
                              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                            >
                              تعديل
                            </button>

                            <button
                              onClick={() => setRequestToDelete(req)}
                              className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold cursor-pointer"
                              title="حذف هذا الطلب رسمياً"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
                </tbody>
              </table>
            </div>
            {filteredRequests.length > visibleRequestsLimit && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center bg-slate-50/70 dark:bg-slate-900/50">
                <button
                  type="button"
                  onClick={() => setVisibleRequestsLimit(prev => prev + 50)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  عرض المزيد ({filteredRequests.length - visibleRequestsLimit} معاملة متبقية)
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Tab 2: Reception Citizens Feed & Workflow Pipeline */}
      {activeTab === 'reception_citizens' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={receptionSearch}
                onChange={(e) => setReceptionSearch(e.target.value)}
                placeholder="بحث في مراجعي الاستعلامات (الاسم، رقم ID، الهاتف، القضاء)..."
                className="w-full h-9 pr-9 pl-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-right"
              />
            </div>
            <span className="text-xs text-slate-500 font-semibold px-2">
              إجمالي مراجعي الاستعلامات: {filteredReceptionCitizens.length} مراجع
            </span>
          </div>

          <div className="space-y-3">
            {filteredReceptionCitizens.length === 0 ? (
              <div className="p-8 rounded-xl bg-white border border-slate-200 text-center text-slate-500 text-xs shadow-xs">
                لا توجد سجلات مطابقة للبحث في وارد الاستعلامات.
              </div>
            ) : (
              filteredReceptionCitizens.slice(0, visibleReceptionLimit).map((cit) => {
                const citRequests = requests.filter(r => r.Citizen_ID === cit.Citizen_ID);

                return (
                  <div
                    key={cit.Citizen_ID}
                    className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 shadow-xs space-y-3 transition-all text-right"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {cit.Citizen_ID}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{cit.FullName}</h4>
                        {cit.Surname && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            عشيرة: {cit.Surname}
                          </span>
                        )}
                        
                        {/* Current Workflow Stage Badge */}
                        <div className="flex items-center gap-1 bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded border border-indigo-200 text-[10px] font-bold">
                          <span>المرحلة الحالية:</span>
                          <span className="text-indigo-950 font-black">{cit.CurrentStage || 'الاستعلامات'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{cit.CreatedAt}</span>
                        </span>
                        <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-semibold text-slate-600">
                          مسجل بواسطة: {cit.CreatedBy || 'الاستعلامات'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCitizenToDelete(cit)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف هذا المراجع نهائياً من قاعدة البيانات والمنظومة"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        </button>
                      </div>
                    </div>

                    {/* Workflow Pipeline Breadcrumbs */}
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] flex-wrap gap-2">
                      <span className="text-slate-500 font-bold text-[10px]">مسار المعاملة:</span>
                      <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          (cit.CurrentStage === 'الاستعلامات' || !cit.CurrentStage)
                            ? 'bg-blue-600 text-white'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          1. الاستعلامات ✓
                        </span>
                        <span className="text-slate-400">←</span>
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          cit.CurrentStage === 'مدير المكتب'
                            ? 'bg-blue-600 text-white'
                            : (cit.CurrentStage === 'مدير الإدارة' || cit.CurrentStage === 'مدير التنظيم')
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          2. مدير المكتب
                        </span>
                        <span className="text-slate-400">←</span>
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          cit.CurrentStage === 'مدير الإدارة'
                            ? 'bg-blue-600 text-white'
                            : cit.CurrentStage === 'مدير التنظيم'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          3. مدير الإدارة
                        </span>
                        <span className="text-slate-400">←</span>
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          cit.CurrentStage === 'مدير التنظيم'
                            ? 'bg-indigo-700 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          4. مدير التنظيم 👥
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs text-slate-700 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px] mb-0.5">رقم الهاتف</span>
                        <span className="font-mono font-bold text-slate-900 flex items-center gap-1" dir="ltr">
                          <Phone className="w-3 h-3 text-emerald-600 inline" />
                          {cit.Phone1}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] mb-0.5">السكن والموقع</span>
                        <span className="font-semibold text-slate-900 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-blue-600 inline" />
                          {cit.District} {cit.SubDistrict ? `(${cit.SubDistrict})` : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] mb-0.5">المهنة والتحصيل</span>
                        <span className="font-semibold text-slate-900">{cit.Job || 'كاسب'} - {cit.Education || 'إعدادية'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] mb-0.5">المعرّف / التزكية</span>
                        <span className="font-semibold text-slate-900">{cit.ReferralSource || 'مباشر بدون معرف'}</span>
                      </div>
                    </div>

                    {/* Associated Requests */}
                    {citRequests.length > 0 && (
                      <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between text-[11px] font-black text-slate-800 dark:text-slate-200">
                          <span>المعاملات المربوطة ({citRequests.length}):</span>
                          <span className="text-[10px] text-slate-500 font-normal">موقف وتوجيه المدير منعكس هنا تلقائياً</span>
                        </div>
                        {citRequests.map((r, idx) => {
                          const isPend = !r.DirectorDecision;
                          const isRej = r.DirectorDecision === 'رفض';
                          const isSpec = r.DirectorDecision === 'خاص';
                          const isGen = r.DirectorDecision === 'عام';

                          return (
                            <div 
                              key={`${r.Request_ID}-${idx}`} 
                              className={`p-2.5 rounded-lg border text-xs space-y-1 transition-all ${
                                isPend
                                  ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700'
                                  : isRej
                                  ? 'bg-red-50/90 dark:bg-red-950/40 border-red-300 dark:border-red-700'
                                  : isSpec
                                  ? 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-300 dark:border-purple-700'
                                  : isGen
                                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{r.Request_ID}</span>
                                  <span className="font-black text-slate-900 dark:text-white">[{r.Entity}]</span>
                                  <span className="text-slate-700 dark:text-slate-200 font-medium">- {r.Details}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isPend && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-500 text-slate-950 shadow-2xs animate-pulse">
                                      🟠 بانتظار المدير
                                    </span>
                                  )}
                                  {isRej && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-600 text-white shadow-2xs">
                                      🔴 مرفوض من المدير
                                    </span>
                                  )}
                                  {isSpec && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-600 text-white">
                                      🟣 مسار خاص
                                    </span>
                                  )}
                                  {isGen && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-600 text-white">
                                      🟢 مسار عام
                                    </span>
                                  )}
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                    {isRej ? 'مرفوض' : r.ProcessingStatus}
                                  </span>
                                </div>
                              </div>

                              {/* Director Notes in Citizen Tab */}
                              {r.DirectorNotes && (
                                <div className="p-2 rounded bg-amber-100/90 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 text-xs font-bold mt-1">
                                  <span>📝 توجيه وملاحظات مدير المكتب: {r.DirectorNotes}</span>
                                  {r.DirectorDecisionDate && (
                                    <span className="text-[10px] text-amber-700 mr-2 font-mono">({r.DirectorDecisionDate})</span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Admin Actions for Citizen */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2 flex-wrap">

                      <button
                        onClick={() => openReferralForCitizen(cit)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <SendHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                        <span>إحالة لمدير التنظيم 👥</span>
                      </button>

                      <button
                        onClick={() => setPrintableBadgeCitizen(cit)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        title="طباعة باج"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>طباعة الباج</span>
                      </button>

                      <button
                        onClick={() => setSelectedCitizenForHistory(cit)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-blue-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>الأرشيف والسجل</span>
                      </button>

                      <button
                        onClick={() => openCreateForCitizen(cit.Citizen_ID)}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ كتاب رسمي / معاملة</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            {filteredReceptionCitizens.length > visibleReceptionLimit && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleReceptionLimit(prev => prev + 50)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  عرض المزيد ({filteredReceptionCitizens.length - visibleReceptionLimit} مراجع متبقي)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Smart Images Archive (أرشفة واستخراج صور المعاملات 1000 - 2000 صورة) */}
      {activeTab === 'smart_images' && (
        <SmartImageArchiveModule onOpenCitizenHistory={(cid) => {
          const cit = citizens.find(c => c.Citizen_ID === cid);
          if (cit) setSelectedCitizenForHistory(cit);
        }} />
      )}

      {/* Tab 5: Referrers Section in Admin (قسم المعرفين والتزكيات ومتابعة الطلبات) */}
      {activeTab === 'referrers' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-l from-[#0B192C] via-[#13294B] to-[#0B192C] text-white rounded-2xl p-5 border border-slate-700/60 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                <Users2 className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-base font-black text-white">
                  إحصائيات المعرفين والمنسقين ومتابعة طلباتهم والتزكيات
                </h3>
                <p className="text-xs text-slate-300">
                  لوحة تحليل ومتابعة شاملة للمعرفين والمزكين، نسب الإنجاز والاستلام، مع طباعة رسمية A4 وتصدير Excel فوري.
                </p>
              </div>
            </div>
          </div>
          <ReferrersStats />
        </div>
      )}

      {/* Tab 6: Department Staff & Permissions Management (كادر موظفي قسم الإدارة والصلاحيات) */}
      {activeTab === 'department_staff' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-l from-blue-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-blue-800/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2 text-white">
                    <span>كادر موظفي قسم الإدارة والمعاملات ({users.filter(u => u.Role === 'admin' || u.Department?.includes('الإدارة')).length} موظفين)</span>
                  </h3>
                  <p className="text-xs text-blue-200">
                    استعراض كادر موظفي القسم والصلاحيات الممنوحة. كل موظف موثق بحسابه الشخصي ورمزه السري، وتُسجل كافة حركات المسح الضوئي وإجراءات المعاملات باسمه حصراً.
                  </p>
                </div>
              </div>
            </div>

            {currentUser?.Role === 'developer' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSection('master_admin')}
                  className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>إدارة وتعديل الصلاحيات بالكامل (Master Admin)</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Workstation Banner */}
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-xs">
                <span className="text-emerald-900 font-bold">الموظف المسجل حالياً في هذا الجهاز: </span>
                <span className="text-emerald-950 font-extrabold text-sm">{currentUser?.FullName}</span>
                <span className="text-emerald-700 mx-2">({currentUser?.RoleArabic} - {currentUser?.Department})</span>
              </div>
            </div>
            <span className="text-[11px] text-emerald-800 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 font-bold">
              أي عملية رفع وأرشفة ستوثّق باسم: {currentUser?.FullName}
            </span>
          </div>

          {/* Security & Access Protection Notice */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900 text-xs">
            <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0 text-amber-700 font-bold">
              <Lock className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 leading-relaxed">
              <p className="font-bold">
                🔒 نظام حماية الحسابات وتوثيق العمليات:
              </p>
              <p className="text-[11px] text-amber-800">
                أنت مسجل حالياً باسم الموظف <strong>{currentUser?.FullName}</strong>. تم تأمين النظام بحيث لا يمكن لأي موظف التبديل إلى حساب زميل له في القسم بدون تسجيل الخروج وإدخال الرمز السري الشخصي، وذلك لضمان موثوقية الأرشفة وسلامة سجل المعاملات.
              </p>
            </div>
          </div>

          {/* Department Staff Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users
              .filter(u => u.Role === 'admin' || u.Department?.includes('الإدارة'))
              .map((staffMember, idx) => {
                const isCurrent = currentUser?.User_ID === staffMember.User_ID;
                const staffPerms = staffMember.Permissions || [];
                return (
                  <div
                    key={staffMember.User_ID || idx}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      isCurrent
                        ? 'bg-blue-50/70 border-blue-300 ring-2 ring-blue-400/40 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{staffMember.FullName}</h4>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            {staffMember.RoleArabic}
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                              ✓ الحساب النشط الآن
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-mono flex items-center gap-2">
                          <span>اسم الدخول: <strong className="text-slate-700">{staffMember.Username}</strong></span>
                          <span>•</span>
                          <span>القسم: {staffMember.Department}</span>
                          <span>•</span>
                          <span className={staffMember.Status === 'frozen' ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                            {staffMember.Status === 'frozen' ? 'مجمّد' : 'نشط'}
                          </span>
                        </div>
                      </div>

                      {!isCurrent && (
                        currentUser?.Role === 'developer' ? (
                          <button
                            type="button"
                            onClick={() => switchUser(staffMember)}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors shrink-0"
                            title="تفعيل هذا الموظف (صلاحية المطور)"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>تفعيل الموظف</span>
                          </button>
                        ) : (
                          <div 
                            className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold flex items-center gap-1.5 border border-slate-200 shrink-0 select-none shadow-2xs"
                            title="الحساب محمي بالرمز السري الشخصي. لا يمكن التبديل بدون تسجيل الخروج."
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                            <span>مؤمن برمز المرور</span>
                          </div>
                        )
                      )}
                    </div>

                    {/* Permissions list */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                        <span>الصلاحيات المخصصة لهذا الموظف ({staffPerms.length})</span>
                        <span className="text-[10px] text-blue-700 font-mono">ID: {staffMember.User_ID}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {staffPerms.map(pid => {
                          const pDef = SYSTEM_PERMISSIONS.find(p => p.id === pid);
                          return (
                            <span
                              key={pid}
                              className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 transition-colors font-medium flex items-center gap-1"
                            >
                              <CheckCircle className="w-2.5 h-2.5 text-emerald-600" />
                              <span>{pDef?.name || pid}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Tab 7: Manage & Develop Dynamic Sections */}
      {activeTab === 'manage_departments' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white p-5 rounded-2xl border border-purple-800/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 text-right">
              <h3 className="font-black text-base flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-300" />
                <span>إدارة واستحداث أقسام المكتب وتطوير المنظومة</span>
              </h3>
              <p className="text-xs text-purple-200">
                إضافة أقسام جديدة أو حقول مخصصة ترتبط مباشرة بقاعدة البيانات وتظهر فوراً لكافة الموظفين
              </p>
            </div>
          </div>
          <CustomSectionsManager />
        </div>
      )}

      {/* Referral Modal */}
      {showReferralModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white text-slate-800 rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <SendHorizontal className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">إحالة مسار المعاملة والمراجع</h3>
              </div>
              <button
                onClick={() => setShowReferralModal(false)}
                className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-right">
              {(referralTargetRequest || referralTargetCitizen) && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">المراجع:</span>
                    <strong className="text-slate-900 font-bold">
                      {referralTargetRequest?.CitizenName || referralTargetCitizen?.FullName}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">الرقم التعريفي:</span>
                    <span className="font-mono text-blue-700 font-bold">
                      {referralTargetRequest?.Request_ID ? `${referralTargetRequest.Request_ID} • ` : ''}
                      {referralTargetRequest?.Citizen_ID || referralTargetCitizen?.Citizen_ID}
                    </span>
                  </div>
                  {referralTargetRequest && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                      <span className="text-slate-500">حالة الاستلام الحالية:</span>
                      <span
                        className={`px-2 py-0.5 rounded font-black text-[11px] ${
                          isReferralRequestDelivered
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {isReferralRequestDelivered ? 'مستلم ✓' : 'غير مستلم'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {isOrgReferralBlockedByDelivery && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold leading-relaxed">
                  ⚠️ لإحالة هذه المعاملة وظهورها في قسم التنظيم، يجب أولاً ضبط حالة الاستلام على «مستلم» في جدول كافة المعاملات ثم إعادة الضغط على «إحالة للتنظيم».
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المرحلة / القسم المحال إليه:</label>
                <select
                  value={referralStage}
                  onChange={(e) => setReferralStage(e.target.value as WorkflowStage)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-indigo-900 focus:bg-white outline-none"
                >
                  <option value="مدير التنظيم">مدير التنظيم (قسم العلاقات والتنظيم والموقف الجماهيري)</option>
                  <option value="مدير المكتب">مدير المكتب التنفيذي</option>
                  <option value="مدير الإدارة">مدير الإدارة والمعاملات</option>
                  <option value="الاستعلامات">الاستعلامات والاستقبال</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الهامش / توجيه الإحالة:</label>
                <textarea
                  value={referralDirective}
                  onChange={(e) => setReferralDirective(e.target.value)}
                  rows={3}
                  placeholder="اكتب التوجيه أو الهامش المرفق مع الإحالة..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReferralModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isOrgReferralBlockedByDelivery}
                onClick={handleConfirmReferral}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <SendHorizontal className="w-4 h-4" />
                <span>تأكيد الإحالة الفورية</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Request Modal */}
      {(showAddModal || editingRequest) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white text-slate-800 rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <FolderKanban className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingRequest ? `تعديل ومتابعة الطلب (${editingRequest.Request_ID})` : 'إنشاء وتوثيق طلب إداري جديد'}
                  </h3>
                  <p className="text-xs text-slate-500">تحديث الجهة المعنية، المسار، الأولوية، والمرفقات</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingRequest(null);
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRequest} className="space-y-3.5 text-right">
              {/* Free-Text Applicant Entry (if creating new — independent from Reception!) */}
              {!editingRequest ? (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800">بيانات صاحب الطلب (إدخال مباشر ومستقل عن الاستعلامات)</span>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      كتابة حرة
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم صاحب الطلب / المراجع *</label>
                      <input
                        type="text"
                        value={manualCitizenName}
                        onChange={(e) => {
                          setManualCitizenName(e.target.value);
                          setCreateFormError(null);
                        }}
                        placeholder="اكتب الاسم الكامل لصاحب الطلب..."
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-bold text-right focus:ring-2 focus:ring-blue-500 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">رقم الهاتف (اختياري)</label>
                      <input
                        type="tel"
                        value={manualCitizenPhone}
                        onChange={(e) => {
                          setManualCitizenPhone(e.target.value);
                          setCreateFormError(null);
                        }}
                        placeholder="07800000000"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:ring-2 focus:ring-blue-500"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">عنوان السكن / القضاء (اختياري)</label>
                    <input
                      type="text"
                      value={manualCitizenAddress}
                      onChange={(e) => setManualCitizenAddress(e.target.value)}
                      placeholder="مثال: الناصرية - حي الشهداء..."
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs text-right focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  {createFormError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold">
                      {createFormError}
                    </div>
                  )}

                  {/* Immediate Blacklist Alert while typing name or phone */}
                  {(() => {
                    const liveBlock = checkIfCitizenBlocked(manualCitizenName, manualCitizenPhone);
                    if (!liveBlock.isBlocked || !liveBlock.citizen) return null;
                    const selCit = liveBlock.citizen;
                    return (
                      <div className="mt-2 p-3 rounded-xl bg-red-50 border-2 border-red-500 text-red-950 space-y-1 shadow-sm animate-in fade-in">
                        <div className="flex items-center gap-2">
                          <span className="text-base">⛔</span>
                          <h4 className="font-black text-xs text-red-900">
                            تنبيه فوري: المواطن «{selCit.FullName}» مدرج في «القائمة السوداء» (الأشخاص المحظورين)!
                          </h4>
                        </div>
                        <p className="text-[11px] text-red-800 font-bold">
                          سبب الحظر: {selCit.BlockReason || 'غير محدد'}
                          {selCit.BlockedAt ? ` • بتاريخ: ${selCit.BlockedAt}` : ''}
                          {selCit.BlockedBy ? ` • جهة الحظر: ${selCit.BlockedBy}` : ''}
                        </p>
                        <p className="text-[10px] text-red-700 font-black">
                          🚫 تم قفل إمكانية إتمام العملية لهذا المراجع حتى يتم إلغاء الحظر رسمياً.
                        </p>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">تعديل بيانات صاحب الطلب:</span>
                    <span className="font-mono text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {editingRequest.Citizen_ID}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">الاسم الرباعي واللقب</label>
                      <input
                        type="text"
                        value={editableCitizenName}
                        onChange={(e) => setEditableCitizenName(e.target.value)}
                        placeholder="اسم المواطن..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">رقم الهاتف</label>
                      <input
                        type="tel"
                        value={editableCitizenPhone}
                        onChange={(e) => setEditableCitizenPhone(e.target.value)}
                        placeholder="07800000000"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-mono outline-none focus:ring-2 focus:ring-blue-500"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Entity (Searchable + Instant Add & Persist) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الجهة المعنية / الوزارة *</label>
                <SearchableSelect
                  id="admin-req-entity"
                  category="Entity"
                  options={entitiesList}
                  value={entity}
                  onChange={(val) => {
                    setEntity(val);
                    setCustomEntity('');
                  }}
                  placeholder="اختر الوزارة أو اكتب مختصراً مثل: الداخلية..."
                  searchPlaceholder="اكتب كلمة مختصرة (مثلاً: الداخلية، الصحة، التربية) أو أضف وزارة جديدة..."
                  allowCustom={true}
                  required
                />
              </div>

              {/* Official Outgoing Number & Date (Editable for both creating and editing requests; empty date defaults to today) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-amber-50/80 border border-amber-300">
                <div>
                  <label className="block text-xs font-black text-amber-900 mb-1">
                    رقم الصادر / العدد الرسمي (تلقائي وقابل للتعديل)
                  </label>
                  <input
                    type="text"
                    value={formOutgoingNumber}
                    onChange={(e) => setFormOutgoingNumber(e.target.value)}
                    placeholder="ن / 12 / 3345"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-amber-400 text-amber-950 text-xs font-mono font-black text-center focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-amber-900">
                      تاريخ الصادر (تلقائياً اليوم وقابل للتعديل)
                    </label>
                    {formOutgoingDate !== getLocalTodayIsoDate() && (
                      <button
                        type="button"
                        onClick={() => setFormOutgoingDate(getLocalTodayIsoDate())}
                        className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                      >
                        تاريخ اليوم
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={formOutgoingDate}
                    onChange={(e) => setFormOutgoingDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-amber-400 text-slate-900 text-xs font-mono font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              {/* Statuses & Priority (ALL Searchable + Instant Add & Persist) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">حالة الاستلام</label>
                  <SearchableSelect
                    id="admin-req-status"
                    category="RequestStatus"
                    options={requestStatusOptions}
                    value={requestStatus}
                    onChange={(val) => setRequestStatus((val || 'مستلم') as RequestStatus)}
                    placeholder="اختر أو ابحث عن حالة الاستلام..."
                    searchPlaceholder="ابحث أو أضف حالة استلام جديدة..."
                    allowCustom={true}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المسار الإداري</label>
                  <SearchableSelect
                    id="admin-req-processing"
                    category="ProcessingStatus"
                    options={processingStatusOptions}
                    value={processingStatus}
                    onChange={(val) => setProcessingStatus((val || 'قيد التدقيق') as ProcessingStatus)}
                    placeholder="اختر أو ابحث عن المسار الإداري..."
                    searchPlaceholder="ابحث أو أضف مساراً إدارياً جديداً..."
                    allowCustom={true}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">درجة الأولوية</label>
                  <SearchableSelect
                    id="admin-req-priority"
                    category="Priority"
                    options={priorityOptions}
                    value={priority}
                    onChange={(val) => setPriority((val || 'عام') as Priority)}
                    placeholder="اختر أو ابحث عن الأولوية..."
                    searchPlaceholder="ابحث أو أضف درجة أولوية جديدة..."
                    allowCustom={true}
                  />
                </div>
              </div>

              {/* Attendance & Dependency classification (Searchable + Instant Add & Persist) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">طريقة الحضور والتسجيل</label>
                  <SearchableSelect
                    id="admin-req-attendance"
                    category="AttendanceType"
                    options={attendanceTypeOptions}
                    value={attendanceType}
                    onChange={(val) => setAttendanceType(val || 'شخصياً')}
                    placeholder="اختر أو ابحث عن طريقة الحضور..."
                    searchPlaceholder="ابحث أو أضف طريقة حضور جديدة..."
                    allowCustom={true}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">حالة التبعية والشمول</label>
                  <SearchableSelect
                    id="admin-req-dependency"
                    category="DependencyStatus"
                    options={dependencyStatusOptions}
                    value={dependencyStatus}
                    onChange={(val) => setDependencyStatus(val || 'مستقل')}
                    placeholder="اختر أو ابحث عن حالة التبعية..."
                    searchPlaceholder="ابحث أو أضف تصنيفاً جديداً..."
                    allowCustom={true}
                  />
                </div>
              </div>

              {/* Details */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">شرح وتفاصيل المعاملة *</label>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  placeholder="موضوع الطلب والإجراء والمتابعة مع الوزارة..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>

              {/* Attachments / Files */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم/رابط الطلب المقدم</label>
                  <input
                    type="text"
                    value={attachmentReq}
                    onChange={(e) => setAttachmentReq(e.target.value)}
                    placeholder="طلب_مقدم_2026.pdf"
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم/رابط كتاب الإجابة أو الأمر</label>
                  <input
                    type="text"
                    value={attachmentResp}
                    onChange={(e) => setAttachmentResp(e.target.value)}
                    placeholder="كتاب_الإجابة_الرسمي.pdf"
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-right focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Document Image Attachment Section */}
              <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-blue-700" />
                    <span>إرفاق صورة المعاملة / الوثيقة الرسمية (مع توثيق اسم الموظف والتاريخ)</span>
                  </label>
                  <span className="text-[10px] text-blue-800 bg-white px-2 py-0.5 rounded font-mono border border-blue-200 font-bold">
                    الموظف الموثق: {currentUser?.FullName || 'موظف الإدارة'}
                  </span>
                </div>

                {attachedScanImage ? (
                  <div className="p-2.5 bg-white rounded-lg border border-blue-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img 
                        src={attachedScanImage} 
                        alt="معاينة المرفق" 
                        className="w-14 h-16 object-cover rounded border border-slate-200 shadow-xs" 
                      />
                      <div className="text-xs space-y-0.5">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>تم إرفاق صورة المعاملة بنجاح</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          بواسطة الموظف: <strong className="text-blue-900">{scanUploadedBy || currentUser?.FullName}</strong>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          التاريخ: {scanUploadedAt || new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFullPreviewScan({
                          url: attachedScanImage,
                          uploadedBy: scanUploadedBy || currentUser?.FullName || 'موظف الإدارة',
                          uploadedAt: scanUploadedAt || new Date().toLocaleString('ar-IQ', { dateStyle: 'short', timeStyle: 'short' }),
                          requestTitle: details || 'معاينة الوثيقة المرفقة',
                          citizenName: editableCitizenName || 'المواطن'
                        })}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold"
                        title="معاينة بالحجم الكامل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachedScanImage(null);
                          setScanUploadedBy('');
                          setScanUploadedAt('');
                        }}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold"
                        title="إلغاء المرفق"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <label className="flex-1 border-2 border-dashed border-blue-300 hover:border-blue-500 bg-white rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors group">
                      <Upload className="w-5 h-5 text-blue-600 mb-1 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-bold text-blue-900">انقر لاختيار صورة الوثيقة أو الطلب الرسمي</span>
                      <span className="text-[10px] text-slate-500">تُحفظ الصورة الأصلية ويُسجل اسم الموظف والتاريخ تلقائياً</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleUploadScanFile} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Deputy Notes */}
              <div>
                <label className="block text-xs font-bold text-amber-800 mb-1">توجيه وقرار النائب (إن وجد)</label>
                <input
                  type="text"
                  value={deputyNotes}
                  onChange={(e) => setDeputyNotes(e.target.value)}
                  placeholder="مثال: مفاتحة معالي الوزير مباشرة، إحالة للمتابعة الشخصية..."
                  className="w-full px-3 py-1.5 rounded-lg bg-amber-50/50 border border-amber-300 text-slate-900 text-xs text-right focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              {/* Submit buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                {editingRequest ? (
                  <button
                    type="button"
                    onClick={() => {
                      const toDel = editingRequest;
                      setShowAddModal(false);
                      setEditingRequest(null);
                      setRequestToDelete(toDel);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف هذا الطلب</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingRequest(null);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  {(() => {
                    const liveBlock = !editingRequest ? checkIfCitizenBlocked(manualCitizenName, manualCitizenPhone) : { isBlocked: false };
                    const isBlocked = Boolean(liveBlock.isBlocked);
                    return (
                      <button
                        type="submit"
                        disabled={isBlocked}
                        className={`px-4 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                          isBlocked
                            ? 'bg-red-500 text-white opacity-70 cursor-not-allowed shadow-xs'
                            : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs'
                        }`}
                      >
                        {isBlocked ? '⛔ محظور بالقائمة السوداء - لا يمكن الإتمام' : (editingRequest ? 'حفظ التعديلات' : 'حفظ وإصدار العدد الصادر الرسمي')}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Outgoing Card Popup Modal for Instant Direct Administrative Request (نفس بطاقة الصادر في إكمال الطلب) */}
      {savedInstantCard && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-400 dark:border-amber-500 max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-4 text-right relative animate-in zoom-in-95 my-8">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setSavedInstantCard(null)}
              className="absolute top-4 left-4 w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              ✕
            </button>

            {/* Header with Crest */}
            <div className="flex flex-col sm:flex-row items-center justify-between border-b-2 border-amber-300 dark:border-amber-500/40 pb-4 text-center sm:text-right gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shadow-inner shrink-0">
                  🦅
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    جمهورية العراق - مجلس النواب
                  </h3>
                  <p className="text-xs font-bold text-amber-800 dark:text-amber-400">
                    {systemSettings.officeName || systemSettings.appName || 'مكتب مجلس النواب العراقي'} - قسم الإدارة والمتابعة
                  </p>
                </div>
              </div>

              <div className="bg-amber-100 dark:bg-amber-950/80 px-5 py-2.5 rounded-2xl border-2 border-amber-500 text-center shadow-xs">
                <span className="block text-[11px] font-black text-amber-900 dark:text-amber-300">العدد الصادر الرسمي</span>
                <span className="text-lg font-black font-mono text-amber-950 dark:text-amber-100 tracking-wider">
                  {savedInstantCard.outgoingNumber}
                </span>
                <span className="block text-xs font-mono font-bold text-amber-800 dark:text-amber-400 mt-0.5">
                  التاريخ: {savedInstantCard.outgoingDate}
                </span>
              </div>
            </div>

            {/* Highlighted Employee Paper Document Alert Badge */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-500/20 border-2 border-amber-400/80 dark:border-amber-500/70 text-slate-900 dark:text-amber-100 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-2 rounded-xl bg-amber-400/30 text-amber-900 dark:text-amber-200 shrink-0">✍️</span>
                <div className="text-right">
                  <strong className="block text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
                    تنبيه للموظف: يرجى تثبيت رقم الصادر والتاريخ على أصل المعاملة الورقية الآن
                  </strong>
                  <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    قم بكتابة العدد الصادر وتاريخ اليوم بخط واضح في الترويسة المخصصة على الطلب الورقي قبل تسليمه للمراجع أو إرساله للجهة المعنية.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="px-3 py-1.5 bg-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-xs font-mono border border-amber-500">
                  العدد: {savedInstantCard.outgoingNumber}
                </div>
                <div className="px-3 py-1.5 bg-slate-900 text-white font-black rounded-xl text-xs shadow-xs font-mono border border-slate-700">
                  التاريخ: {savedInstantCard.outgoingDate}
                </div>
              </div>
            </div>

            {/* Details Body */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] mb-0.5 font-bold">اسم صاحب الطلب:</span>
                <span className="font-black text-slate-900 dark:text-white text-sm">{savedInstantCard.citizenName}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] mb-0.5 font-bold">الجهة الموجه إليها الكتاب:</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{savedInstantCard.entity}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] mb-0.5 font-bold">رقم الهاتف والتواصل:</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200" dir="ltr">{savedInstantCard.phone}</span>
              </div>
              <div className="md:col-span-2">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] mb-0.5 font-bold">موضوع المعاملة:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{savedInstantCard.subject}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] mb-0.5 font-bold">عنوان السكن:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{savedInstantCard.address}</span>
              </div>
            </div>

            {/* Attached Image if available */}
            {savedInstantCard.attachedImage && (
              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={savedInstantCard.attachedImage}
                    alt="صورة الطلب"
                    className="w-12 h-12 object-cover rounded-xl border border-blue-300 shadow-2xs"
                  />
                  <div>
                    <span className="text-xs font-bold text-blue-950 dark:text-blue-200 block">صورة الطلب الورقي المرفق</span>
                    <span className="text-[10px] text-emerald-600 font-bold">تمت الأرشفة والحفظ بنجاح</span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(savedInstantCard.outgoingNumber);
                    setCopiedInstantOutgoing(true);
                    setTimeout(() => setCopiedInstantOutgoing(false), 2000);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>{copiedInstantOutgoing ? 'تم النسخ ✓' : 'نسخ الرقم'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    printSingleOutgoingReceipt({
                      outgoingNumber: savedInstantCard.outgoingNumber,
                      outgoingDate: savedInstantCard.outgoingDate,
                      citizenName: savedInstantCard.citizenName,
                      phone: savedInstantCard.phone,
                      entity: savedInstantCard.entity,
                      subject: savedInstantCard.subject,
                      address: savedInstantCard.address,
                      processingStatus: savedInstantCard.status,
                      deliveryStatus: savedInstantCard.deliveryStatus,
                      notes: savedInstantCard.notes,
                      attachedImage: savedInstantCard.attachedImage,
                      officeName: systemSettings.officeName || systemSettings.appName,
                      deputyName: systemSettings.deputyName,
                      emblemUrl: systemSettings.parliamentEmblemUrl || systemSettings.logoUrl
                    });
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-transform"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>طباعة وصل الصادر الرسمي</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSavedInstantCard(null);
                  openInstantDirectRequestModal();
                }}
                className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/30 transition-transform active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>إنشاء طلب فوري آخر ⏎</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog for Admin Requests */}
      {requestToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4 text-right">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">تأكيد حذف المعاملة / الطلب</h3>
                <p className="text-xs text-rose-600 font-semibold">إجراء إداري رسمي موثق</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
              <div className="text-slate-800">
                <span className="font-bold text-slate-500">رقم الطلب: </span>
                <span className="font-mono text-blue-700 font-bold">{requestToDelete.Request_ID}</span>
              </div>
              <div className="text-slate-800">
                <span className="font-bold text-slate-500">صاحب الطلب: </span>
                <span className="font-bold text-slate-900">{requestToDelete.CitizenName}</span>
              </div>
              <div className="text-slate-800">
                <span className="font-bold text-slate-500">الجهة المعنية: </span>
                <span>{requestToDelete.Entity}</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                ⚠️ تنبيه: سيتم حذف هذا الطلب نهائياً وتوثيق هوية الموظف في سجل الرقابة والتدقيق الداخلي.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRequestToDelete(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                تراجع وإلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRequest(requestToDelete.Request_ID);
                  setRequestToDelete(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>تأكيد حذف الطلب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Citizen Permanent Delete Confirmation Modal for Admin Manager */}
      {citizenToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-rose-100 p-5 space-y-4 text-right animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-rose-100">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900">تأكيد الحذف النهائي الشامل للمراجع</h3>
                <p className="text-[11px] text-slate-500 font-medium">سيتم مسحه نهائياً من قاعدة البيانات والسحابة وجميع الأقسام</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/80 text-xs text-rose-900 space-y-2">
              <p className="font-bold">هل أنت متأكد من الحذف النهائي لسجل المراجع التالي؟</p>
              <div className="font-semibold text-slate-800 bg-white p-2 rounded-lg border border-rose-100 space-y-0.5">
                <div>الاسم الكامل: <span className="text-blue-800 font-bold">{citizenToDelete.FullName}</span></div>
                <div>الرقم التعريفي: <span className="font-mono text-slate-600 font-bold">{citizenToDelete.Citizen_ID}</span></div>
                {citizenToDelete.Phone1 && <div>الهاتف: <span className="font-mono text-slate-600">{citizenToDelete.Phone1}</span></div>}
              </div>
              <p className="text-[11px] text-rose-700 leading-relaxed font-bold">
                ⚠️ تحذير: الحذف نهائي وشامل من قاعدة البيانات السحابية والمنظومة وكافة المعاملات والطلبات والمقابلات التابعة له ولا يمكن التراجع عنه.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCitizenToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
              >
                تراجع وإلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCitizen(citizenToDelete.Citizen_ID);
                  setCitizenToDelete(null);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-rose-600/25 active:scale-95 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>تأكيد الحذف النهائي الشامل</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Preview Scan Modal */}
      {fullPreviewScan && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl text-right">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-amber-400" />
                  <span>معاينة صورة المعاملة المرفقة</span>
                </h3>
                <p className="text-[11px] text-slate-300">
                  {fullPreviewScan.citizenName} • {fullPreviewScan.requestTitle}
                </p>
              </div>
              <button
                onClick={() => setFullPreviewScan(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-100 flex-1 overflow-auto flex items-center justify-center min-h-[300px]">
              <img 
                src={fullPreviewScan.url} 
                alt="Original Scan" 
                className="max-h-[60vh] max-w-full object-contain rounded-lg shadow-md border border-slate-300" 
              />
            </div>

            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs flex-wrap gap-2">
              <div className="space-y-0.5">
                <div className="text-slate-800 font-bold">
                  الموظف الموثق: <span className="text-blue-900 font-extrabold">{fullPreviewScan.uploadedBy}</span>
                </div>
                <div className="text-slate-500 font-mono text-[11px]">
                  تاريخ وتوقيت المسح: {fullPreviewScan.uploadedAt}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={fullPreviewScan.url}
                  download={`scan-${Date.now()}.png`}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1.5 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل الصورة</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    printImageIsolated(
                      fullPreviewScan.url,
                      'طباعة صورة المسح الضوئي',
                      `الموظف الموثق: ${fullPreviewScan.uploadedBy || ''} | ${fullPreviewScan.uploadedAt || ''}`
                    );
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة فورية</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Request Drafter Modal */}
      <AiRequestDrafterModal
        isOpen={showAiDrafterModal}
        onClose={() => setShowAiDrafterModal(false)}
      />

      {/* Smart Excel Massive Dataset Importer Modal */}
      <SmartExcelImporterModal
        isOpen={showExcelImporterModal}
        onClose={() => setShowExcelImporterModal(false)}
      />
    </div>
  );
};
