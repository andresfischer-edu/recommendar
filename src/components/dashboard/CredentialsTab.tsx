import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { uploadPrivateDocAsset } from '../../lib/supabaseService';
import { Credential, Person } from '../../types';
import {
  Plus,
  Award,
  MoveUp,
  MoveDown,
  Upload,
  Eye,
  EyeOff,
  Trash2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';

export interface CredentialsTabProps {
  currentPerson: Person;
  credentials: Credential[];
}

export const CredentialsTab: React.FC<CredentialsTabProps> = ({ currentPerson, credentials }) => {
  const { addCredential, updateCredential, attachCredentialDocument, deleteCredential, reorderCredentials } = useApp();

  const [isAddCredOpen, setIsAddCredOpen] = useState(false);
  const [credType, setCredType] = useState<Credential['type']>('certification');
  const [credTitle, setCredTitle] = useState('');
  const [credInstitution, setCredInstitution] = useState('');
  const [credYear, setCredYear] = useState(new Date().getFullYear());
  const [credFile, setCredFile] = useState<File | null>(null);
  const [credFileName, setCredFileName] = useState('');
  const [credFilePreview, setCredFilePreview] = useState<string | null>(null);
  const [isProcessingCred, setIsProcessingCred] = useState(false);
  const [credAutoVerified, setCredAutoVerified] = useState(false);
  const [credExtractedMetadata, setCredExtractedMetadata] = useState<Record<string, any> | null>(null);
  const [credFeedback, setCredFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const toggleCredentialVisibility = (id: string) => {
    const cred = credentials.find((c) => c.id === id);
    if (cred) {
      updateCredential(id, { is_visible: !cred.is_visible });
    }
  };

  const handleMoveCredential = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= credentials.length) return;
    const newCredentials = [...credentials];
    const [moved] = newCredentials.splice(index, 1);
    newCredentials.splice(targetIndex, 0, moved);
    reorderCredentials(newCredentials.map((c) => c.id));
  };

  const handleCredFileSelected = async (file: File) => {
    setCredFile(file);
    setCredFileName(file.name);
    const objectUrl = URL.createObjectURL(file);
    setCredFilePreview(objectUrl);
    setIsProcessingCred(true);

    try {
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const res = await processDocumentClientSide(file, {
        expectedType: credType === 'degree' ? 'university_degree' : 'training_certificate',
        declaredFullName: `${currentPerson.first_name} ${currentPerson.last_name}`,
      });

      if (res.fields?.degree || res.fields?.courseName) {
        setCredTitle(res.fields.degree || res.fields.courseName || '');
      }
      if (res.fields?.institution) {
        setCredInstitution(res.fields.institution);
      }
      if (res.fields?.year) {
        setCredYear(Number(res.fields.year));
      }

      const isHighConfidence = (res.confidence || 0) >= 65 && !res.requiresManualReview && res.warnings.length === 0;
      setCredAutoVerified(isHighConfidence);
      setCredExtractedMetadata({
        documentType: res.documentType,
        confidence: res.confidence,
        signatories: res.signatures,
        digitalSignature: res.digitalSignature,
        warnings: res.warnings,
        requiresManualReview: !isHighConfidence,
      });
    } catch (err) {
      console.warn('Silent cred client validation failed:', err);
      setCredAutoVerified(false);
    } finally {
      setIsProcessingCred(false);
    }
  };

  const handleAttachCredentialDoc = async (cred: Credential, file: File) => {
    try {
      setCredFeedback(null);
      const uploaded = await uploadPrivateDocAsset({
        personId: currentPerson.id,
        kind: 'credential_doc',
        subType: `cred_${cred.id}`,
        source: file,
      });
      const dataUrl: string =
        uploaded?.url ||
        (await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Error al leer el archivo en el navegador.'));
          reader.readAsDataURL(file);
        }));

      let changes: Parameters<typeof attachCredentialDocument>[1] = { file_url: dataUrl };
      try {
        const { processDocumentClientSide } = await import('../../lib/document-extraction');
        const res = await processDocumentClientSide(file, {
          expectedType: cred.type === 'degree' ? 'university_degree' : 'training_certificate',
          declaredFullName: `${currentPerson.first_name} ${currentPerson.last_name}`,
        });
        const metadata: Record<string, any> = {
          documentType: res.documentType,
          confidence: res.confidence,
          signatories: res.signatures,
          digitalSignature: res.digitalSignature,
          warnings: res.warnings,
          cv_source: Boolean(cred.extracted_metadata?.cv_source),
        };
        changes = { ...changes, extracted_metadata: metadata };
        if (res.fields?.degree || res.fields?.courseName) {
          changes.title = String(res.fields.degree || res.fields.courseName);
        }
        if (res.fields?.institution) {
          changes.institution = String(res.fields.institution);
        }
      } catch {
        // Extraction is best-effort; the document is still sent for manual review.
      }

      attachCredentialDocument(cred.id, changes);
      setCredFeedback({
        type: 'success',
        message: '¡Documento adjuntado! Tu credencial quedó en revisión para verificación.',
      });
    } catch (err: any) {
      setCredFeedback({
        type: 'error',
        message: err?.message || 'Error al adjuntar el documento a la credencial.',
      });
    }
  };

  const handleAddCredSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalFileUrl: string | undefined = credFileName ? `https://recommend.ar/docs/${credFileName}` : undefined;
    if (credFile) {
      const uploaded = await uploadPrivateDocAsset({
        personId: currentPerson.id,
        kind: 'credential_doc',
        subType: 'cred',
        source: credFile,
      });
      if (uploaded?.url) finalFileUrl = uploaded.url;
    } else if (credFilePreview) {
      finalFileUrl = credFilePreview;
    }

    if (credFilePreview && credFilePreview.startsWith('blob:')) {
      URL.revokeObjectURL(credFilePreview);
    }

    addCredential({
      person_id: currentPerson.id,
      type: credType,
      title: credTitle,
      institution: credInstitution,
      year: Number(credYear),
      file_url: finalFileUrl,
      is_visible: true,
      display_order: credentials.length + 1,
      auto_verified: credAutoVerified,
      extracted_metadata: credExtractedMetadata,
    });
    setIsAddCredOpen(false);
    setCredTitle('');
    setCredInstitution('');
    setCredFile(null);
    setCredFileName('');
    setCredFilePreview(null);
    setCredExtractedMetadata(null);
    setCredAutoVerified(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white">Títulos y Certificaciones</h3>
          <p className="text-xs text-white/50">
            Los títulos respaldan tu idoneidad y aumentan la confianza de los evaluadores.
          </p>
        </div>

        <button
          onClick={() => setIsAddCredOpen(true)}
          className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva Credencial
        </button>
      </div>

      {credFeedback && (
        <div
          className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs ${
            credFeedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-red-500/10 border-red-500/30 text-red-200'
          }`}
        >
          {credFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          <p className="flex-1">{credFeedback.message}</p>
          <button type="button" onClick={() => setCredFeedback(null)} className="text-white/40 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Credentials list */}
      <div className="space-y-3">
        {credentials.map((cred, idx) => (
          <div
            key={cred.id}
            className={`p-4 rounded-3xl bg-[#131726]/60 border backdrop-blur-md flex items-center justify-between gap-4 shadow-lg transition-all ${
              cred.is_visible ? 'border-white/10' : 'border-dashed border-white/10 opacity-60'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#7C3AED] shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white truncate">{cred.title}</h4>
                  {!cred.is_visible && (
                    <span className="text-[10px] text-amber-400 font-medium px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 shrink-0">
                      Oculto
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/50 truncate">
                  {cred.institution} • <span className="font-mono text-[#7C3AED]">{cred.year}</span>
                </p>
                {!cred.file_url && cred.verification_status !== 'verified' && (
                  <p className="text-[10px] text-amber-400/80 mt-0.5 truncate">
                    Precargada desde tu CV — adjuntá la foto o el PDF para enviarla a verificación.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {cred.verification_status === 'verified' ? (
                <span className="text-[10px] font-mono text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  Verificado
                </span>
              ) : cred.verification_status === 'pending' ? (
                <span className="text-[10px] font-mono text-amber-400 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                  En revisión
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
                  Sin verificar
                </span>
              )}

              <div className="flex items-center border border-white/10 rounded-xl bg-white/[0.03] overflow-hidden">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveCredential(idx, 'up')}
                  title="Subir posición"
                  className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                >
                  <MoveUp className="w-3.5 h-3.5" />
                </button>
                <div className="w-[1px] h-4 bg-white/10" />
                <button
                  type="button"
                  disabled={idx === credentials.length - 1}
                  onClick={() => handleMoveCredential(idx, 'down')}
                  title="Bajar posición"
                  className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                >
                  <MoveDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {!cred.file_url && cred.verification_status !== 'verified' && (
                <>
                  <label
                    htmlFor={`cred-attach-${cred.id}`}
                    title="Adjuntar documento para enviar a verificación"
                    className="p-2 rounded-xl border border-white/10 text-white/40 hover:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/20 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                  </label>
                  <input
                    id={`cred-attach-${cred.id}`}
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAttachCredentialDoc(cred, f);
                      e.target.value = '';
                    }}
                  />
                </>
              )}

              <button
                type="button"
                onClick={() => toggleCredentialVisibility(cred.id)}
                title={cred.is_visible ? 'Visible en perfil público (clic para ocultar)' : 'Oculto (clic para mostrar)'}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  cred.is_visible
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
                    : 'text-white/40 bg-white/5 border-white/10 hover:text-white'
                }`}
              >
                {cred.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => deleteCredential(cred.id)}
                title="Eliminar credencial"
                className="p-2 text-white/40 hover:text-rose-400 rounded-xl hover:bg-rose-950/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Credential Modal */}
      {isAddCredOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl text-white space-y-4 backdrop-blur-xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white">Agregar Título o Certificación</h3>
              <button onClick={() => setIsAddCredOpen(false)} className="text-white/40 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCredSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-white/80 block mb-1">
                  Adjuntar Foto o PDF del Documento / Certificado
                </label>
                <label
                  htmlFor="cred-file-input"
                  className="p-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-dashed border-white/20 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {credFilePreview ? (
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
                      <span className="text-xs text-emerald-300 font-medium truncate max-w-[220px]">
                        {credFileName || 'Documento seleccionado'}
                      </span>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-[#7C3AED]" />
                      <span className="text-xs text-white/70 font-medium">Subir Certificado, Título o Diploma</span>
                      <span className="text-[10px] text-white/40">PDF, JPG o PNG</span>
                    </>
                  )}
                </label>
                <input
                  id="cred-file-input"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleCredFileSelected(file);
                  }}
                  className="hidden"
                />
                {isProcessingCred && (
                  <p className="text-[10px] text-white/50 pt-1 text-center animate-pulse">Procesando documento...</p>
                )}
              </div>
              <div>
                <label className="font-semibold text-white/80 block mb-1">Tipo de Credencial</label>
                <select
                  value={credType}
                  onChange={(e) => setCredType(e.target.value as Credential['type'])}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#131726] border border-white/10 text-white focus:border-white/20 focus:outline-none"
                >
                  <option value="degree">Título de Grado / Posgrado</option>
                  <option value="certification">Certificación / Especialidad</option>
                  <option value="award">Premio / Reconocimiento</option>
                  <option value="publication">Publicación Científica / Libro</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-white/80 block mb-1">Nombre o Denominación *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Especialista en Cirugía General"
                  value={credTitle}
                  onChange={(e) => setCredTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div>
                <label className="font-semibold text-white/80 block mb-1">Universidad o Institución *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Universidad de Buenos Aires (UBA)"
                  value={credInstitution}
                  onChange={(e) => setCredInstitution(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/20 focus:outline-none placeholder:text-white/30"
                />
              </div>

              <div>
                <label className="font-semibold text-white/80 block mb-1">Año de Egreso / Emisión *</label>
                <input
                  type="number"
                  required
                  min={1960}
                  max={new Date().getFullYear() + 1}
                  value={credYear}
                  onChange={(e) => setCredYear(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-mono focus:border-white/20 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddCredOpen(false)}
                  className="px-4 py-2 rounded-full bg-white/10 text-white/70 hover:text-white text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold cursor-pointer"
                >
                  Guardar Credencial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
