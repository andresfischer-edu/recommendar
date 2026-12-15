import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { compressAvatarToBlob } from '../../lib/imageUtils';
import { uploadAvatarAsset } from '../../lib/supabaseService';
import type { DocumentExtractionResult } from '../../lib/document-extraction';
import { dbg } from '../../lib/debugLog';
import { parseGeneralCVPDFText, ParsedCVData } from '../../lib/cvParser';
import { CameraCaptureModal } from '../ui/CameraCaptureModal';
import { Credential, Person, PersonIdentity, PersonVerificationDoc } from '../../types';
import {
  Globe,
  Lock,
  User,
  Camera,
  Loader2,
  Upload,
  Check,
  Phone,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  XCircle,
  Image as ImageIcon,
  FileText,
  Download,
  Sparkles,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=250&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1594824813627-2c938fcf8d01?w=250&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80',
];

export interface ProfileIdentityTabProps {
  currentPerson: Person;
  identity: PersonIdentity | undefined;
  avatarUrl: string;
  onAvatarChange: (url: string) => void;
  isPublic: boolean;
  onToggleVisibility: (nextVal: boolean) => void;
  isPremium: boolean;
  isIdentityVerified: boolean;
  hasPendingVerification: boolean;
  rejectedVerificationDocs: PersonVerificationDoc[];
  rejectedVerificationReasons: string;
  onOpenPlanTab: () => void;
  onProfileSavedSuccess: () => void;
}

export const ProfileIdentityTab: React.FC<ProfileIdentityTabProps> = ({
  currentPerson,
  identity,
  avatarUrl,
  onAvatarChange,
  isPublic,
  onToggleVisibility,
  isPremium,
  isIdentityVerified,
  hasPendingVerification,
  rejectedVerificationDocs,
  rejectedVerificationReasons,
  onOpenPlanTab,
  onProfileSavedSuccess,
}) => {
  const {
    updateBasicInfo,
    updateIdentityFields,
    updatePhones,
    updateQuoteRequestsEnabled,
    submitIdentityVerification,
    getCredentialsByPerson,
    addCredential,
    isAuthorizedForPerson,
  } = useApp();

  const [firstName, setFirstName] = useState(currentPerson.first_name);
  const [lastName, setLastName] = useState(currentPerson.last_name);
  const [bio, setBio] = useState(currentPerson.bio);
  const [ctaPref, setCtaPref] = useState(currentPerson.cta_preference);
  const [allowAppointments, setAllowAppointments] = useState(currentPerson.allow_appointments !== false);
  const [allowQuotes, setAllowQuotes] = useState(currentPerson.allow_quote_requests !== false);
  const [contactPhone, setContactPhone] = useState(
    currentPerson.phones?.[0]?.number || currentPerson.phones?.[0]?.phone || ''
  );

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [avatarUploadMsg, setAvatarUploadMsg] = useState<string | null>(null);
  const [localSuccessMsg, setLocalSuccessMsg] = useState(false);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Identity Validation State (Level 2)
  const [idDniNumber, setIdDniNumber] = useState(identity?.national_id_raw || '');
  const [idDniFrontFile, setIdDniFrontFile] = useState<File | null>(null);
  const [idDniFrontPreview, setIdDniFrontPreview] = useState<string | null>(null);
  const [idDniFrontResult, setIdDniFrontResult] = useState<DocumentExtractionResult | null>(null);
  const [isProcessingFront, setIsProcessingFront] = useState(false);

  const [idDniBackFile, setIdDniBackFile] = useState<File | null>(null);
  const [idDniBackPreview, setIdDniBackPreview] = useState<string | null>(null);
  const [idDniBackResult, setIdDniBackResult] = useState<DocumentExtractionResult | null>(null);
  const [isProcessingBack, setIsProcessingBack] = useState(false);

  const [cameraModalFor, setCameraModalFor] = useState<'front' | 'back' | null>(null);
  const [idVerificationSuccess, setIdVerificationSuccess] = useState<string | null>(null);
  const [idVerificationError, setIdVerificationError] = useState<string | null>(null);
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);

  // Fiscal Identity
  const [taxId, setTaxId] = useState(identity?.tax_id_raw || '');
  const [taxIdPublic, setTaxIdPublic] = useState(identity?.tax_id_is_public || false);
  const [birthday, setBirthday] = useState(identity?.birthday || '');

  // CV Attachment
  const [cvAttachment, setCvAttachment] = useState<Person['cv_attachment']>(currentPerson.cv_attachment || null);
  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [cvFeedback, setCvFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setFirstName(currentPerson.first_name);
    setLastName(currentPerson.last_name);
    setBio(currentPerson.bio);
    setCtaPref(currentPerson.cta_preference);
    setAllowAppointments(currentPerson.allow_appointments !== false);
    setAllowQuotes(currentPerson.allow_quote_requests !== false);
    setContactPhone(currentPerson.phones?.[0]?.number || currentPerson.phones?.[0]?.phone || '');
    setCvAttachment(currentPerson.cv_attachment || null);
  }, [currentPerson]);

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 12 * 1024 * 1024) {
      setAvatarUploadMsg('La imagen supera el límite de 12MB. Por favor sube una imagen más liviana.');
      return;
    }

    try {
      setIsUploadingPhoto(true);
      setAvatarUploadMsg('Optimizando y guardando imagen...');

      if (!isAuthorizedForPerson(currentPerson.id)) {
        setAvatarUploadMsg(
          'No se pudo guardar la foto: tu sesión no está vinculada a este perfil. Cerrá sesión y volvé a entrar.'
        );
        return;
      }

      const { blob, dataUrl } = await compressAvatarToBlob(file, 360, 0.85);
      const savedAvatarUrl = await uploadAvatarAsset(currentPerson.id, blob, dataUrl);

      onAvatarChange(savedAvatarUrl);
      updateBasicInfo(currentPerson.id, {
        first_name: firstName || currentPerson.first_name,
        last_name: lastName || currentPerson.last_name,
        bio: bio ?? currentPerson.bio,
        avatar_url: savedAvatarUrl,
        cta_preference: ctaPref,
        allow_appointments: allowAppointments,
        is_public: isPublic,
      });

      setAvatarUploadMsg('¡Foto de perfil actualizada y guardada correctamente!');
      setTimeout(() => setAvatarUploadMsg(null), 4000);
    } catch (err: any) {
      console.error(err);
      setAvatarUploadMsg(err?.message || 'Error al procesar la foto de perfil.');
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSelectPreset = (preset: string) => {
    if (!isAuthorizedForPerson(currentPerson.id)) {
      setAvatarUploadMsg('No se pudo guardar la foto: tu sesión no está vinculada a este perfil.');
      return;
    }
    onAvatarChange(preset);
    updateBasicInfo(currentPerson.id, {
      first_name: firstName || currentPerson.first_name,
      last_name: lastName || currentPerson.last_name,
      bio: bio ?? currentPerson.bio,
      avatar_url: preset,
      cta_preference: ctaPref,
      allow_appointments: allowAppointments,
      is_public: isPublic,
    });
    setAvatarUploadMsg('¡Foto de perfil actualizada y guardada!');
    setTimeout(() => setAvatarUploadMsg(null), 3500);
  };

  const handleRemovePhoto = () => {
    if (!isAuthorizedForPerson(currentPerson.id)) {
      setAvatarUploadMsg('No se pudo actualizar la foto: tu sesión no está vinculada a este perfil.');
      return;
    }
    onAvatarChange('');
    updateBasicInfo(currentPerson.id, {
      first_name: firstName || currentPerson.first_name,
      last_name: lastName || currentPerson.last_name,
      bio: bio ?? currentPerson.bio,
      avatar_url: '',
      cta_preference: ctaPref,
      allow_appointments: allowAppointments,
      is_public: isPublic,
    });
    setAvatarUploadMsg('Foto de perfil eliminada.');
    setTimeout(() => setAvatarUploadMsg(null), 3000);
  };

  const handleSaveBasicInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErrorMsg(null);

    if (!isAuthorizedForPerson(currentPerson.id)) {
      setProfileErrorMsg(
        'No se pudieron guardar los cambios: tu sesión no está vinculada a este perfil. Cerrá sesión y volvé a entrar.'
      );
      return;
    }

    updateBasicInfo(currentPerson.id, {
      first_name: firstName,
      last_name: lastName,
      bio,
      avatar_url: avatarUrl,
      cta_preference: ctaPref,
      allow_appointments: allowAppointments,
      allow_quote_requests: allowQuotes,
      is_public: isPublic,
      cv_attachment: cvAttachment,
    });
    const existing = currentPerson.phones || [];
    const trimmedPhone = contactPhone.trim();
    if (trimmedPhone) {
      const primary = existing[0]
        ? { ...existing[0], number: trimmedPhone, phone: trimmedPhone }
        : { number: trimmedPhone, phone: trimmedPhone, type: 'whatsapp' as const, is_public: true };
      updatePhones(currentPerson.id, [primary, ...existing.slice(1)]);
    } else {
      updatePhones(currentPerson.id, existing.slice(1));
    }
    setLocalSuccessMsg(true);
    setTimeout(() => setLocalSuccessMsg(false), 3000);
    onProfileSavedSuccess();
  };

  const preloadCredentialsFromCV = (parsedCv: ParsedCVData): number => {
    try {
      const existingCredentials = getCredentialsByPerson(currentPerson.id);
      const existingTitles = new Set(existingCredentials.map((c) => c.title.trim().toLowerCase()));
      const currentYear = new Date().getFullYear();
      let added = 0;

      const addPreload = (type: Credential['type'], title: string, institution: string, year: number) => {
        const normalized = title.trim().toLowerCase();
        if (title.trim().length < 3 || existingTitles.has(normalized)) return;
        addCredential({
          person_id: currentPerson.id,
          type,
          title: title.trim(),
          institution: institution.trim(),
          year,
          file_url: undefined,
          is_visible: false,
          display_order: existingCredentials.length + 1 + added,
          extracted_metadata: {
            cv_source: true,
            source_file: cvAttachment?.file_name || '',
          },
        });
        existingTitles.add(normalized);
        added += 1;
      };

      for (const cert of parsedCv.certifications || []) {
        if (cert.trim()) addPreload('certification', cert, '', currentYear);
      }

      let lastInstitution = '';
      for (const edu of parsedCv.education || []) {
        const raw = edu.trim();
        if (!raw) continue;
        const looksLikeDegree =
          /·|licentiate|bachelor|master|doctora|doctor|ingenier|licenciatur|tecnolog|t[eí]tulo|diploma/i.test(raw);
        if (!looksLikeDegree) {
          lastInstitution = raw;
          continue;
        }
        let title = raw;
        const yearMatch = title.match(/\((\d{4})\s*[-–—]\s*\d{4}\)/);
        let year = currentYear;
        if (yearMatch) year = Number(yearMatch[1]);
        const sep = title.indexOf(' · ');
        if (sep > -1) title = title.slice(0, sep).trim();
        const institution = lastInstitution || '';
        lastInstitution = '';
        if (title) addPreload('degree', title, institution, year);
      }

      return added;
    } catch (err) {
      console.warn('CV credential preload failed:', err);
      return 0;
    }
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setCvFeedback(null);

    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      setCvFeedback({
        type: 'error',
        message: 'Formato no admitido. Por favor, adjunta únicamente archivos en formato PDF (.pdf).',
      });
      return;
    }

    const MAX_CV_BYTES = 3 * 1024 * 1024;
    if (file.size > MAX_CV_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setCvFeedback({
        type: 'error',
        message: `El archivo es demasiado pesado (${sizeMb} MB). Aceptamos únicamente PDFs chicos/livianos de hasta 3 MB.`,
      });
      return;
    }

    setIsUploadingCv(true);
    try {
      const reader = new FileReader();
      reader.onerror = () => {
        setIsUploadingCv(false);
        setCvFeedback({
          type: 'error',
          message: 'Ocurrió un error al leer el archivo PDF en el navegador.',
        });
      };

      reader.onload = async () => {
        const dataUrl = reader.result as string;
        const newAttachment: NonNullable<Person['cv_attachment']> = {
          file_name: file.name,
          file_size_kb: Math.round(file.size / 1024),
          file_url: dataUrl,
          uploaded_at: new Date().toISOString(),
        };

        setCvAttachment(newAttachment);

        let updatedBio = bio;
        let bioAutofilled = false;
        let detectedDetails = '';
        let preloadedCreds = 0;
        try {
          const { extractPDFTextLayer } = await import('../../lib/document-extraction/pdf/textLayer');
          const textResult = await extractPDFTextLayer(file);
          if (textResult?.fullText) {
            const parsedCv = parseGeneralCVPDFText(textResult.fullText);
            const details = [
              parsedCv.skills?.length ? `${parsedCv.skills.length} aptitudes` : '',
              parsedCv.languages?.length ? `${parsedCv.languages.length} idiomas` : '',
              parsedCv.certifications?.length ? `${parsedCv.certifications.length} certificaciones` : '',
              parsedCv.experience?.length ? `${parsedCv.experience.length} puestos` : '',
            ]
              .filter(Boolean)
              .join(', ');
            if (details) detectedDetails = ` Detectamos ${details}.`;
            if (parsedCv.summary && (!bio || bio.length < 25)) {
              updatedBio = parsedCv.summary.slice(0, 500);
              setBio(updatedBio);
              bioAutofilled = true;
            }
            if ((parsedCv.certifications?.length || 0) > 0 || (parsedCv.education?.length || 0) > 0) {
              preloadedCreds = preloadCredentialsFromCV(parsedCv);
            }
          }
        } catch {
          // ignore extraction failure
        }

        updateBasicInfo(currentPerson.id, {
          first_name: firstName,
          last_name: lastName,
          bio: updatedBio,
          avatar_url: avatarUrl,
          cta_preference: ctaPref,
          allow_appointments: allowAppointments,
          allow_quote_requests: allowQuotes,
          is_public: isPublic,
          cv_attachment: newAttachment,
        });

        const preloadNote =
          preloadedCreds > 0
            ? ` Precargamos ${preloadedCreds} credencial${preloadedCreds === 1 ? '' : 'es'} de tu CV como pendientes de verificación: adjuntá la foto del documento para enviarlas a revisión.`
            : '';

        setIsUploadingCv(false);
        setCvFeedback({
          type: 'success',
          message: bioAutofilled
            ? `¡CV "${file.name}" cargado exitosamente (${newAttachment.file_size_kb} KB)! Se completó tu biografía automáticamente con el extracto de tu CV.${detectedDetails}${preloadNote}`
            : `¡CV "${file.name}" cargado exitosamente (${newAttachment.file_size_kb} KB)!${detectedDetails}${preloadNote}`,
        });
      };

      reader.readAsDataURL(file);
    } catch (err: any) {
      setIsUploadingCv(false);
      setCvFeedback({
        type: 'error',
        message: err?.message || 'Error al subir el CV.',
      });
    }
  };

  const handleExtractBioFromExistingCv = async () => {
    if (!cvAttachment?.file_url) return;
    setCvFeedback(null);
    setIsUploadingCv(true);

    try {
      const response = await fetch(cvAttachment.file_url);
      const blob = await response.blob();
      const { extractPDFTextLayer } = await import('../../lib/document-extraction/pdf/textLayer');
      const textResult = await extractPDFTextLayer(blob);
      if (!textResult || !textResult.fullText) {
        throw new Error('No se pudo leer el contenido de texto de este PDF.');
      }

      const parsed = parseGeneralCVPDFText(textResult.fullText);
      if (parsed.summary) {
        const newBio = parsed.summary.slice(0, 500);
        setBio(newBio);
        updateBasicInfo(currentPerson.id, {
          first_name: firstName,
          last_name: lastName,
          bio: newBio,
          avatar_url: avatarUrl,
          cta_preference: ctaPref,
          allow_appointments: allowAppointments,
          allow_quote_requests: allowQuotes,
          is_public: isPublic,
          cv_attachment: cvAttachment,
        });
        const details = [
          parsed.skills?.length ? `${parsed.skills.length} aptitudes` : '',
          parsed.languages?.length ? `${parsed.languages.length} idiomas` : '',
          parsed.certifications?.length ? `${parsed.certifications.length} certificaciones` : '',
          parsed.experience?.length ? `${parsed.experience.length} puestos` : '',
        ]
          .filter(Boolean)
          .join(', ');
        let note = '';
        if ((parsed.certifications?.length || 0) > 0 || (parsed.education?.length || 0) > 0) {
          const preloaded = preloadCredentialsFromCV(parsed);
          if (preloaded > 0) {
            note = ` Precargamos ${preloaded} credencial${preloaded === 1 ? '' : 'es'} de tu CV como pendientes de verificación (adjuntá la foto del documento para enviarlas a revisión).`;
          }
        }
        setCvFeedback({
          type: 'success',
          message: details
            ? `¡Biografía actualizada con el extracto de tu CV! Además detectamos ${details}.${note}`
            : `¡Biografía actualizada con éxito usando el resumen extraído de tu CV!${note}`,
        });
      } else {
        setCvFeedback({
          type: 'error',
          message: 'No pudimos identificar automáticamente un párrafo de perfil o extracto en este documento.',
        });
      }
    } catch (err: any) {
      setCvFeedback({
        type: 'error',
        message: err?.message || 'Error al procesar el CV adjunto.',
      });
    } finally {
      setIsUploadingCv(false);
    }
  };

  const handleRemoveCv = () => {
    setCvAttachment(null);
    updateBasicInfo(currentPerson.id, {
      first_name: firstName,
      last_name: lastName,
      bio,
      avatar_url: avatarUrl,
      cta_preference: ctaPref,
      allow_appointments: allowAppointments,
      allow_quote_requests: allowQuotes,
      is_public: isPublic,
      cv_attachment: null,
    });
    setCvFeedback({
      type: 'success',
      message: 'El archivo de CV ha sido eliminado de tu expediente.',
    });
    setTimeout(() => setCvFeedback(null), 3500);
  };

  const handleFrontFileSelected = async (file: File) => {
    dbg('picked:dni_front');
    setIdDniFrontFile(file);
    const objectUrl = URL.createObjectURL(file);
    setIdDniFrontPreview(objectUrl);
    setIsProcessingFront(true);
    setIdVerificationError(null);

    try {
      dbg('process:front_start');
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const result = await processDocumentClientSide(file, {
        expectedType: 'dni_argentina',
        declaredDni: idDniNumber,
        declaredFullName: `${currentPerson.first_name} ${currentPerson.last_name}`,
      });
      setIdDniFrontResult(result);
      if (result.fields?.documentNumber && !idDniNumber.trim()) {
        setIdDniNumber(result.fields.documentNumber);
      }
      if (typeof result.fields?.taxId === 'string' && result.fields.taxId) {
        setTaxId(result.fields.taxId);
      }
      if (typeof result.fields?.birthDate === 'string' && result.fields.birthDate) {
        setBirthday(result.fields.birthDate);
      }
    } catch (e) {
      console.warn('Silent client-side front validation error:', e);
      setIdDniFrontResult(null);
    } finally {
      setIsProcessingFront(false);
      dbg('process:front_done');
    }
  };

  const handleBackFileSelected = async (file: File) => {
    dbg('picked:dni_back');
    setIdDniBackFile(file);
    const objectUrl = URL.createObjectURL(file);
    setIdDniBackPreview(objectUrl);
    setIsProcessingBack(true);
    setIdVerificationError(null);

    try {
      dbg('process:back_start');
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const result = await processDocumentClientSide(file, {
        expectedType: 'dni_argentina',
        declaredDni: idDniNumber,
        declaredFullName: `${currentPerson.first_name} ${currentPerson.last_name}`,
      });
      setIdDniBackResult(result);
      if (result.fields?.documentNumber && !idDniNumber.trim()) {
        setIdDniNumber(result.fields.documentNumber);
      }
      if (typeof result.fields?.taxId === 'string' && result.fields.taxId) {
        setTaxId(result.fields.taxId);
      }
      if (typeof result.fields?.birthDate === 'string' && result.fields.birthDate) {
        setBirthday(result.fields.birthDate);
      }
    } catch (e) {
      console.warn('Silent client-side back validation error:', e);
      setIdDniBackResult(null);
    } finally {
      setIsProcessingBack(false);
      dbg('process:back_done');
    }
  };

  const handleCameraCapture = (target: 'front' | 'back') => (file: File) => {
    if (target === 'front') void handleFrontFileSelected(file);
    else void handleBackFileSelected(file);
  };

  const handleSubmitIdentityVerification = (e: React.FormEvent) => {
    e.preventDefault();
    dbg('submit:dni_verification');
    setIdVerificationError(null);
    setIdVerificationSuccess(null);

    if (!idDniNumber.trim()) {
      setIdVerificationError('Por favor ingresa tu número de DNI para validar tu identidad.');
      return;
    }

    if (!idDniFrontPreview && !idDniBackPreview) {
      setIdVerificationError('Por favor adjuntá al menos una foto de tu DNI (frente y dorso requeridos).');
      return;
    }

    setIsSubmittingVerification(true);

    const cleanDeclaredDni = idDniNumber.trim().replace(/\D/g, '');
    const frontDni = idDniFrontResult?.fields?.documentNumber?.replace(/\D/g, '');
    const backDni = idDniBackResult?.fields?.documentNumber?.replace(/\D/g, '');

    const frontMatches = !!(frontDni && cleanDeclaredDni && frontDni === cleanDeclaredDni);
    const backMatches = !!(backDni && cleanDeclaredDni && backDni === cleanDeclaredDni);
    const hasPdf417 = !!idDniBackResult?.barcodes?.some((b) => b.format === 'PDF_417');

    const isAutoVerified =
      ((frontMatches && (idDniFrontResult?.confidence || 0) >= 60) ||
        (backMatches && hasPdf417) ||
        (frontMatches && backMatches)) &&
      !(idDniFrontResult?.requiresManualReview || idDniBackResult?.requiresManualReview);

    const extractionMetadata = (result: DocumentExtractionResult | null): Record<string, any> | null =>
      result
        ? {
            document_type: result.documentType,
            confidence: result.confidence ?? null,
            requires_manual_review: result.requiresManualReview,
            warnings: result.warnings || [],
            fields: result.fields || {},
            evaluated_fields: result.evaluatedFields || {},
            barcodes: result.barcodes || [],
          }
        : null;

    setTimeout(async () => {
      const res = await submitIdentityVerification(currentPerson.id, {
        national_id: idDniNumber.trim(),
        id_front_url: idDniFrontPreview || undefined,
        id_back_url: idDniBackPreview || undefined,
        auto_verified: isAutoVerified,
        front_metadata: extractionMetadata(idDniFrontResult),
        back_metadata: extractionMetadata(idDniBackResult),
      });

      setIsSubmittingVerification(false);
      if (res.success) {
        if (res.auto_verified) {
          setIdVerificationSuccess('¡Identidad validada con éxito! Tu cuenta ha sido elevada a Nivel 2 Verificado.');
        } else {
          setIdVerificationSuccess(
            'Tus documentos fueron recibidos con éxito. Quedaron registrados y enviados a nuestro equipo de administración para su verificación manual.'
          );
        }
      } else {
        setIdVerificationError(res.message || 'Error al validar identidad.');
      }
    }, 600);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    void updateIdentityFields(currentPerson.id, {
      tax_id: taxId,
      tax_id_is_public: taxIdPublic,
      birthday,
    });
    onProfileSavedSuccess();
  };

  return (
    <div className="space-y-8">
      {/* Public Profile Visibility Switch Banner */}
      <div className="p-6 rounded-3xl bg-[#131726]/70 border border-white/10 backdrop-blur-md shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`p-3 rounded-2xl border shrink-0 ${
              isPublic
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
          >
            {isPublic ? <Globe className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Estado de Visibilidad de tu Perfil</h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                  isPublic ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {isPublic ? 'PÚBLICO' : 'PRIVADO / OCULTO'}
              </span>
            </div>
            <p className="text-xs text-white/60 mt-1 max-w-2xl">
              {isPublic
                ? 'Tu perfil está activo y visible en el buscador general de recommend.ar, en los directorios de tu ciudad y accesible a través de tu enlace público.'
                : 'Tu perfil está oculto del directorio público. Puedes completar todos tus datos, lugares y horarios con tranquilidad antes de activarlo.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-white/70 font-medium hidden sm:inline">
            {isPublic ? 'Perfil Activo' : 'Perfil Oculto'}
          </span>
          <button
            type="button"
            onClick={() => onToggleVisibility(!isPublic)}
            className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors cursor-pointer ${
              isPublic ? 'bg-emerald-500' : 'bg-white/20'
            }`}
            title="Alternar visibilidad pública"
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                isPublic ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="w-full">
        {/* Card 1: Photo & Basic Info */}
        <form onSubmit={handleSaveBasicInfo} className="p-6 rounded-3xl bg-[#131726]/70 border border-white/10 shadow-xl backdrop-blur-md space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-[#7C3AED]" />
              Foto de Perfil y Datos Personales
            </h3>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
            <label className="text-xs font-semibold text-white/80 block">Foto de Perfil Profesional</label>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative group shrink-0">
                <img
                  src={avatarUrl || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=250&auto=format&fit=crop&q=80'}
                  alt="Avatar Preview"
                  className="w-20 h-20 rounded-2xl object-cover ring-2 ring-white/10"
                />
                <label
                  htmlFor="avatar-file-input"
                  className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-semibold transition-opacity cursor-pointer"
                >
                  <Camera className="w-5 h-5 mb-0.5" />
                  <span>Cambiar</span>
                </label>
              </div>

              <div className="space-y-2 flex-1 w-full text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <label
                    htmlFor="avatar-file-input"
                    className={`px-3.5 py-2 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10 cursor-pointer ${
                      isUploadingPhoto ? 'bg-white/20 opacity-80 pointer-events-none' : 'bg-white/10 hover:bg-white/15'
                    }`}
                  >
                    {isUploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#7C3AED] animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#7C3AED]" />
                    )}
                    <span>{isUploadingPhoto ? 'Subiendo...' : 'Cargar Foto'}</span>
                  </label>
                  <input
                    id="avatar-file-input"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileUpload}
                    className="hidden"
                    disabled={isUploadingPhoto}
                  />

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300 text-xs transition-colors border border-white/5 cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>

                <div className="text-[11px] text-white/40">
                  Formatos: JPG, PNG o WebP. Se optimiza y guarda automáticamente.
                </div>

                <div className="pt-1">
                  <span className="text-[10px] text-white/50 block mb-1.5 font-medium">O elige un avatar sugerido:</span>
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {AVATAR_PRESETS.map((preset, idx) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        className={`w-7 h-7 rounded-lg overflow-hidden border transition-transform cursor-pointer shrink-0 ${
                          avatarUrl === preset ? 'ring-2 ring-[#7C3AED] scale-105 border-white' : 'border-white/10 hover:opacity-80'
                        }`}
                      >
                        <img src={preset} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {avatarUploadMsg && (
              <p className="text-[11px] text-[#7C3AED] font-medium pt-1 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {avatarUploadMsg}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-white/80 block mb-1">Nombre *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-white/80 block mb-1">Apellido *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-white/80 mb-1">
              <span>Biografía y Trayectoria</span>
              <span className="text-[10px] text-white/40 font-mono">{bio.length} / 500</span>
            </div>
            <textarea
              rows={4}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe tu experiencia, especialidad, enfoque de atención y valores profesionales..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none leading-relaxed placeholder:text-white/30"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 flex items-center gap-1.5 mb-1">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              Teléfono / WhatsApp de Contacto
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+54 9 376 412-3456"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-emerald-500/50 focus:outline-none placeholder:text-white/30"
            />
            <p className="text-[11px] text-white/40 mt-1">
              El número que se usa para el botón de WhatsApp y la tarjeta de contacto digital.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">
              Preferencia de Botón de Contacto (CTA Principal)
            </label>
            <select
              value={ctaPref}
              onChange={(e) => setCtaPref(e.target.value as Person['cta_preference'])}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none"
            >
              <option value="whatsapp">Enviar Mensaje de WhatsApp Directo</option>
              <option value="phone">Llamar por Teléfono</option>
            </select>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-semibold text-white block">Recepción de Turnos Online</label>
                <p className="text-[11px] text-white/50">
                  Permite que pacientes registrados soliciten citas online en tus sedes.
                </p>
              </div>
              {isPremium ? (
                <button
                  type="button"
                  onClick={() => setAllowAppointments(!allowAppointments)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    allowAppointments ? 'bg-emerald-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      allowAppointments ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPlanTab}
                  className="px-3 py-1.5 rounded-full bg-[#7C3AED]/10 border border-[#7C3AED]/30 text-[#A78BFA] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:bg-[#7C3AED]/20 transition-colors"
                  title="El turnero online se habilita con el plan Premium"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Premium</span>
                </button>
              )}
            </div>
            <div className="text-[11px] flex items-center gap-1.5 pt-1">
              {!isPremium ? (
                <span className="text-[#7C3AED]/80 font-medium flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  El turnero online es una funcionalidad del plan Premium. Tocá para verlo.
                </span>
              ) : allowAppointments ? (
                <span className="text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Turnos online habilitados en tu perfil público.
                </span>
              ) : (
                <span className="text-amber-300 font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Turnos pausados: solo se mostrarán tus canales de contacto directo.
                </span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-semibold text-white block">Solicitudes de Presupuesto y Proformas</label>
                <p className="text-[11px] text-white/50">
                  Permite que clientes registrados soliciten cotizaciones formales desde tu perfil público.
                </p>
              </div>
              {isPremium ? (
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !allowQuotes;
                    setAllowQuotes(nextVal);
                    updateQuoteRequestsEnabled(currentPerson.id, nextVal);
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    allowQuotes ? 'bg-purple-600' : 'bg-white/20'
                  }`}
                  title="Prender o apagar recepción de solicitudes de presupuesto"
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      allowQuotes ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPlanTab}
                  className="px-3 py-1.5 rounded-full bg-[#7C3AED]/10 border border-[#7C3AED]/30 text-[#A78BFA] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:bg-[#7C3AED]/20 transition-colors"
                  title="Las solicitudes de presupuesto se habilitan con el plan Premium"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Premium</span>
                </button>
              )}
            </div>
            <div className="text-[11px] flex items-center gap-1.5 pt-1">
              {!isPremium ? (
                <span className="text-[#7C3AED]/80 font-medium flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Las solicitudes de presupuesto son parte del plan Premium. Tocá para verlo.
                </span>
              ) : allowQuotes ? (
                <span className="text-purple-300 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Presupuestos habilitados: los clientes verán el botón "Solicitar Presupuesto".
                </span>
              ) : (
                <span className="text-amber-300 font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Presupuestos pausados: el botón no se mostrará en tu perfil.
                </span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
          >
            Guardar Información de Perfil
          </button>

          {localSuccessMsg && (
            <p className="text-[11px] text-emerald-400 font-medium flex items-center justify-center gap-1.5 pt-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Cambios guardados correctamente.
            </p>
          )}
          {profileErrorMsg && (
            <p className="text-[11px] text-red-400 font-medium flex items-center justify-center gap-1.5 pt-1 text-center">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {profileErrorMsg}
            </p>
          )}
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Card 3: Identity Verification (DNI Frente & Dorso) */}
        <form onSubmit={handleSubmitIdentityVerification} className="p-6 rounded-3xl bg-[#131726]/70 border border-white/10 shadow-xl backdrop-blur-md space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Validación de Identidad (Nivel 2)
            </h3>
            {isIdentityVerified ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                Verificado
              </span>
            ) : rejectedVerificationDocs.length > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30">
                Validación rechazada
              </span>
            ) : hasPendingVerification ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                En revisión por administración
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                Nivel 1 Básico
              </span>
            )}
          </div>

          {isIdentityVerified ? (
            <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Tus documentos fueron validados con éxito. Tu cuenta está en Nivel 2 Verificado.</span>
            </div>
          ) : rejectedVerificationDocs.length > 0 ? (
            <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Tu validación de identidad fue rechazada.</span>
                <p className="mt-1">{rejectedVerificationReasons}</p>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2 text-center">
              <span className="text-[11px] font-semibold text-white/80 block">Foto DNI Frente *</span>
              <div className="p-4 rounded-xl bg-white/5 border border-dashed border-white/20 flex flex-col items-center justify-center gap-2">
                {idDniFrontPreview ? (
                  <div className="flex flex-col items-center gap-1">
                    <img
                      src={idDniFrontPreview}
                      alt="DNI Frente"
                      className="h-16 w-28 object-cover rounded-lg border border-white/20 shadow-sm"
                    />
                    <span className="text-[10px] text-emerald-400 font-medium truncate max-w-[140px]">
                      {idDniFrontFile?.name || 'Frente cargado'}
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-[#7C3AED]" />
                    <span className="text-[11px] font-medium text-white/70">Subir Foto de Frente</span>
                    <span className="text-[10px] text-white/40">PNG, JPG o WebP</span>
                  </>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      dbg('tap:front_camera');
                      setCameraModalFor('front');
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 border border-[#7C3AED]/40 text-[#A78BFA] text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Sacar foto
                  </button>
                  <label
                    htmlFor="dni-front-input"
                    onClick={() => dbg('tap:front_gallery')}
                    className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white/80 text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Galería
                  </label>
                </div>
              </div>
              <input
                id="dni-front-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFrontFileSelected(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {isProcessingFront && <p className="text-[10px] text-white/50 animate-pulse">Procesando archivo...</p>}
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2 text-center">
              <span className="text-[11px] font-semibold text-white/80 block">Foto DNI Dorso *</span>
              <div className="p-4 rounded-xl bg-white/5 border border-dashed border-white/20 flex flex-col items-center justify-center gap-2">
                {idDniBackPreview ? (
                  <div className="flex flex-col items-center gap-1">
                    <img
                      src={idDniBackPreview}
                      alt="DNI Dorso"
                      className="h-16 w-28 object-cover rounded-lg border border-white/20 shadow-sm"
                    />
                    <span className="text-[10px] text-emerald-400 font-medium truncate max-w-[140px]">
                      {idDniBackFile?.name || 'Dorso cargado'}
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-[#7C3AED]" />
                    <span className="text-[11px] font-medium text-white/70">Subir Foto de Dorso</span>
                    <span className="text-[10px] text-white/40">PNG, JPG o WebP</span>
                  </>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      dbg('tap:back_camera');
                      setCameraModalFor('back');
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#7C3AED]/20 hover:bg-[#7C3AED]/30 border border-[#7C3AED]/40 text-[#A78BFA] text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Sacar foto
                  </button>
                  <label
                    htmlFor="dni-back-input"
                    onClick={() => dbg('tap:back_gallery')}
                    className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white/80 text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Galería
                  </label>
                </div>
              </div>
              <input
                id="dni-back-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBackFileSelected(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {isProcessingBack && <p className="text-[10px] text-white/50 animate-pulse">Procesando archivo...</p>}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">
              Documento Nacional de Identidad (DNI) *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: 32456789"
              value={idDniNumber}
              onChange={(e) => setIdDniNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-mono text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
            />
          </div>

          {idVerificationError && (
            <div className="p-3 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{idVerificationError}</span>
            </div>
          )}

          {idVerificationSuccess && (
            <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{idVerificationSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmittingVerification}
            className="w-full py-3 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isSubmittingVerification ? 'Validando Documentos...' : 'Validar Identidad y Solicitar Nivel 2'}</span>
          </button>
        </form>

        {/* Card 4: Fiscal Identity & Private Data */}
        <form onSubmit={handleSaveIdentity} className="p-6 rounded-3xl bg-[#131726]/70 border border-white/10 shadow-xl backdrop-blur-md space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-white/70" />
              Identidad Fiscal y Datos Protegidos
            </h3>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">CUIT / CUIL Tributario</label>
            <input
              type="text"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="Ej: 20324567894"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-mono text-xs focus:border-white/20 focus:outline-none placeholder:text-white/30"
            />
            <label className="flex items-center gap-2 mt-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={taxIdPublic}
                onChange={(e) => setTaxIdPublic(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-white/10 border-white/20 text-[#7C3AED]"
              />
              <span className="text-[11px] text-white/60">Mostrar CUIT en mi perfil público</span>
            </label>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/80 block mb-1">
              Fecha de Nacimiento (Uso interno de verificación)
            </label>
            <input
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs focus:border-white/20 focus:outline-none"
            />
            <span className="text-[10px] text-white/40 block mt-0.5">Nunca se comparte públicamente.</span>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors border border-white/10 cursor-pointer"
          >
            Actualizar Datos Fiscales
          </button>
        </form>
      </div>

      {/* Card: Curriculum Vitae */}
      <div className="p-6 rounded-3xl bg-[#131726]/80 border border-white/10 shadow-xl backdrop-blur-md space-y-4">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-white">Curriculum Vitae (CV) en Formato Propio</h4>
              <span className="text-[10px] font-semibold font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Solo PDF liviano (máx. 3 MB)
              </span>
            </div>
            <span className="text-[11px] text-white/50">
              Adjunta tu CV en formato PDF para respaldar tu perfil o extraer tu extracto biográfico
            </span>
          </div>

          {cvAttachment ? (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate max-w-xs md:max-w-md">
                      {cvAttachment.file_name}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                      {cvAttachment.file_size_kb} KB
                    </span>
                  </div>
                  <p className="text-[11px] text-white/50 mt-0.5">
                    Subido el{' '}
                    {new Date(cvAttachment.uploaded_at).toLocaleDateString('es-AR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    • Documento PDF verificado
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={cvAttachment.file_url}
                  download={cvAttachment.file_name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
                >
                  <Download className="w-3.5 h-3.5 text-white/70" />
                  <span>Descargar / Ver</span>
                </a>

                <button
                  type="button"
                  onClick={handleExtractBioFromExistingCv}
                  disabled={isUploadingCv}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  title="Analiza el texto de este CV para actualizar tu biografía"
                >
                  {isUploadingCv ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-300" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  )}
                  <span>Extraer a Bio</span>
                </button>

                <label
                  htmlFor="cv-replace-input"
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reemplazar</span>
                </label>
                <input
                  id="cv-replace-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleCvUpload}
                  disabled={isUploadingCv}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={handleRemoveCv}
                  className="p-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-300 transition-colors border border-white/5 cursor-pointer"
                  title="Eliminar CV"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="cv-upload-input"
                className={`p-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                  isUploadingCv
                    ? 'bg-amber-500/5 border-amber-500/30 opacity-70 pointer-events-none'
                    : 'bg-white/[0.01] border-white/10 hover:border-amber-400/40 hover:bg-amber-500/[0.02]'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-2">
                  {isUploadingCv ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                </div>
                <span className="text-xs font-bold text-white">
                  {isUploadingCv ? 'Procesando y validando CV...' : 'Haz clic o arrastra tu Curriculum Vitae (CV)'}
                </span>
                <p className="text-[11px] text-white/50 mt-1 max-w-sm">
                  Solo se aceptan archivos en formato PDF (.pdf) livianos de hasta 3 MB de tamaño.
                </p>
              </label>
              <input
                id="cv-upload-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleCvUpload}
                disabled={isUploadingCv}
                className="hidden"
              />
            </div>
          )}

          {cvFeedback && (
            <div
              className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs animate-in fade-in duration-200 ${
                cvFeedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-200'
              }`}
            >
              {cvFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <p className="flex-1">{cvFeedback.message}</p>
              <button type="button" onClick={() => setCvFeedback(null)} className="text-white/40 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {cameraModalFor && (
        <CameraCaptureModal
          title={cameraModalFor === 'front' ? 'Foto DNI Frente' : 'Foto DNI Dorso'}
          onCapture={handleCameraCapture(cameraModalFor)}
          onClose={() => setCameraModalFor(null)}
        />
      )}
    </div>
  );
};
