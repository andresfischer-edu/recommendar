/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Person, RefProfession, RefSpecialty } from '../../types';
import { X, Check, User, Sparkles, Phone, Instagram, Linkedin, Globe, Image as ImageIcon } from 'lucide-react';

interface EditProfileBasicModalProps {
  person: Person;
  professions: RefProfession[];
  specialties: RefSpecialty[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    first_name: string;
    last_name: string;
    bio: string;
    avatar_url: string;
    phones?: any[];
    social_links?: any;
    declared_specialties?: string[];
  }) => void;
}

export const EditProfileBasicModal: React.FC<EditProfileBasicModalProps> = ({
  person,
  professions,
  specialties,
  isOpen,
  onClose,
  onSave,
}) => {
  const [firstName, setFirstName] = useState(person.first_name || '');
  const [lastName, setLastName] = useState(person.last_name || '');
  const [bio, setBio] = useState(person.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(person.avatar_url || '');
  const [phone, setPhone] = useState(person.phones?.[0]?.number || '');
  const [instagram, setInstagram] = useState(person.social_links?.instagram || '');
  const [linkedin, setLinkedin] = useState(person.social_links?.linkedin || '');
  const [website, setWebsite] = useState(person.social_links?.website || '');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedPhones = person.phones && person.phones.length > 0
      ? [{ ...person.phones[0], number: phone, is_public: true }, ...person.phones.slice(1)]
      : [{ type: 'mobile' as const, number: phone, is_public: true, is_whatsapp: true }];

    const updatedSocial = {
      ...person.social_links,
      instagram: instagram.trim() || undefined,
      linkedin: linkedin.trim() || undefined,
      website: website.trim() || undefined,
    };

    onSave({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      bio: bio.trim(),
      avatar_url: avatarUrl.trim(),
      phones: updatedPhones,
      social_links: updatedSocial,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-[#131726] border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-[#7C3AED]/15 text-[#7C3AED] border border-[#7C3AED]/30">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Editar Datos Básicos del Perfil
              </h2>
              <p className="text-xs text-white/50">
                Actualiza tu presentación pública, foto y vías de contacto
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-white/70 font-semibold block">Nombre:</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#131726] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-white/70 font-semibold block">Apellido:</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#131726] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>

          {/* Avatar URL */}
          <div className="space-y-1.5">
            <label className="text-white/70 font-semibold flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>URL de Foto de Perfil (Avatar):</span>
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#131726] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <label className="text-white/70 font-semibold block">
              Biografía / Presentación Profesional:
            </label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Escribe una breve reseña de tu trayectoria, enfoque y experiencia..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#131726] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED] leading-relaxed"
            />
          </div>

          {/* Contact Phone / WhatsApp */}
          <div className="space-y-1.5">
            <label className="text-white/70 font-semibold flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Teléfono / WhatsApp de Contacto:</span>
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+54 9 376 412-3456"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#131726] border border-white/10 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Social Links */}
          <div className="space-y-2 pt-2 border-t border-white/5">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider block">
              Redes y Enlaces Web
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-white/60 flex items-center gap-1">
                  <Linkedin className="w-3 h-3 text-[#6366F1]" />
                  <span>LinkedIn:</span>
                </span>
                <input
                  type="text"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-[#6366F1]"
                />
              </div>
              <div className="space-y-1">
                <span className="text-white/60 flex items-center gap-1">
                  <Instagram className="w-3 h-3 text-[#06B6D4]" />
                  <span>Instagram:</span>
                </span>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="https://instagram.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-[#06B6D4]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-white/60 flex items-center gap-1">
                <Globe className="w-3 h-3 text-emerald-400" />
                <span>Sitio Web Oficial:</span>
              </span>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://midominio.com"
                className="w-full px-3 py-2 rounded-xl bg-[#131726] border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-semibold cursor-pointer transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-[#7C3AED]/20 cursor-pointer transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Cambios</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
