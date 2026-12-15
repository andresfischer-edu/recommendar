import type React from 'react';
import { AppState, saveState, secureId, isDateBlockedForProfessional } from '../../lib/storage';
import {
  persistAppointment,
  persistBlockedAvailability,
  deleteBlockedAvailability as deleteSupabaseBlockedAvailability,
  persistEvaluationRequest,
  persistQuoteRequest,
} from '../../lib/supabaseService';
import type {
  AppointmentRequest,
  AppointmentStatus,
  BlockedAvailability,
  EvaluationRequest,
  QuoteProforma,
  QuoteRequest,
  RelationshipType,
  VerificationSource,
} from '../../types';

export interface AppointmentsQuotesDeps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  isAuthorizedForPerson: (personId?: string) => boolean;
}

export function createAppointmentsAndQuotesActions({
  state,
  setState,
  isAuthorizedForPerson,
}: AppointmentsQuotesDeps) {
  // Evaluation Requests (Camino B: Solicitud y confirmación de relación)
  const createEvaluationRequest = (data: {
    requester_id: string;
    invited_evaluator_id: string;
    invited_email?: string;
    invited_name?: string;
    relationship_type?: RelationshipType | string;
    organization_or_place?: string;
    role_at_time?: string;
    message?: string;
  }): { success: boolean; error?: string; requestId?: string } => {
    if (!isAuthorizedForPerson(data.requester_id)) {
      return {
        success: false,
        error: 'No tienes autorización para enviar solicitudes en nombre de este profesional.',
      };
    }
    if (data.requester_id === data.invited_evaluator_id) {
      return { success: false, error: 'No puedes enviarte una solicitud de evaluación a ti mismo.' };
    }

    const existingPending = (state.evaluationRequests || []).find(
      (r) =>
        r.requester_id === data.requester_id &&
        r.invited_evaluator_id === data.invited_evaluator_id &&
        r.status === 'pending'
    );
    if (existingPending) {
      return {
        success: false,
        error: 'Ya existe una solicitud pendiente de confirmación enviada a este usuario.',
      };
    }

    const newRequest: EvaluationRequest = {
      id: `eval_req_${Date.now()}_${secureId('ev_')}`,
      requester_id: data.requester_id,
      invited_evaluator_id: data.invited_evaluator_id,
      invited_email: data.invited_email,
      invited_name: data.invited_name,
      relationship_type: data.relationship_type || 'colega',
      organization_or_place: data.organization_or_place,
      role_at_time: data.role_at_time,
      message: data.message,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      evaluationRequests: [newRequest, ...(prev.evaluationRequests || [])],
    }));

    persistEvaluationRequest(newRequest);

    return { success: true, requestId: newRequest.id };
  };

  const confirmEvaluationRequest = (id: string): { success: boolean; error?: string } => {
    const req = (state.evaluationRequests || []).find((r) => r.id === id);
    if (!req) {
      return { success: false, error: 'Solicitud no encontrada.' };
    }
    if (!isAuthorizedForPerson(req.invited_evaluator_id)) {
      return { success: false, error: 'No tienes autorización para responder a esta solicitud.' };
    }

    const updatedReq = {
      ...req,
      status: 'confirmed' as const,
      confirmed_at: new Date().toISOString(),
    };
    const updatedRequests = (state.evaluationRequests || []).map((r) =>
      r.id === id ? updatedReq : r
    );

    setState((prev) => ({
      ...prev,
      evaluationRequests: updatedRequests,
    }));

    persistEvaluationRequest(updatedReq);

    return { success: true };
  };

  const declineEvaluationRequest = (id: string): { success: boolean; error?: string } => {
    const req = (state.evaluationRequests || []).find((r) => r.id === id);
    if (!req) {
      return { success: false, error: 'Solicitud no encontrada.' };
    }
    if (!isAuthorizedForPerson(req.invited_evaluator_id)) {
      return { success: false, error: 'No tienes autorización para responder a esta solicitud.' };
    }

    const updatedReq = {
      ...req,
      status: 'declined' as const,
      declined_at: new Date().toISOString(),
    };
    const updatedRequests = (state.evaluationRequests || []).map((r) =>
      r.id === id ? updatedReq : r
    );

    setState((prev) => ({
      ...prev,
      evaluationRequests: updatedRequests,
    }));

    persistEvaluationRequest(updatedReq);

    return { success: true };
  };

  const getEvaluationEligibility = (
    voterPersonId: string,
    professionalPersonId: string
  ): {
    hasApprovedAppointment: boolean;
    appointment?: AppointmentRequest;
    hasConfirmedRequest: boolean;
    evaluationRequest?: EvaluationRequest;
    hasPendingRequest: boolean;
    pendingRequest?: EvaluationRequest;
    recommendedVerificationSource: VerificationSource;
  } => {
    const apt = (state.appointments || []).find(
      (a) =>
        a.professional_person_id === professionalPersonId &&
        a.requester_person_id === voterPersonId &&
        (a.status === 'approved' || (a as any).status === 'completed')
    );

    const confirmedReq = (state.evaluationRequests || []).find(
      (r) =>
        r.requester_id === professionalPersonId &&
        r.invited_evaluator_id === voterPersonId &&
        r.status === 'confirmed'
    );

    const pendingReq = (state.evaluationRequests || []).find(
      (r) =>
        r.requester_id === professionalPersonId &&
        r.invited_evaluator_id === voterPersonId &&
        r.status === 'pending'
    );

    let recommendedSource: VerificationSource = 'none';
    if (apt) {
      recommendedSource = 'appointment';
    } else if (confirmedReq) {
      recommendedSource = 'confirmed_relationship';
    }

    return {
      hasApprovedAppointment: !!apt,
      appointment: apt,
      hasConfirmedRequest: !!confirmedReq,
      evaluationRequest: confirmedReq,
      hasPendingRequest: !!pendingReq,
      pendingRequest: pendingReq,
      recommendedVerificationSource: recommendedSource,
    };
  };

  // Appointment Booking & Management
  const createAppointmentRequest = (data: {
    professional_person_id: string;
    role_id?: string;
    place_id: string;
    place_name: string;
    profession_id: string;
    date: string;
    time: string;
    notes?: string;
  }): { success: boolean; error?: string; appointmentId?: string } => {
    if (state.currentUser.role === 'guest' || !state.currentUser.person_id) {
      return {
        success: false,
        error: 'Debes iniciar sesión o registrarte para solicitar un turno.',
      };
    }

    if (!data.date || !data.time || !data.place_id) {
      return {
        success: false,
        error: 'Fecha, hora y lugar de atención son obligatorios.',
      };
    }

    const profPerson = state.persons.find((p) => p.id === data.professional_person_id);
    if (!profPerson || (profPerson.plan || 'free') !== 'premium') {
      return {
        success: false,
        error: 'El turnero online está disponible solo para profesionales con plan Premium.',
      };
    }
    if (profPerson && profPerson.allow_appointments === false) {
      return {
        success: false,
        error: 'Este profesional ha pausado temporalmente la recepción de turnos online.',
      };
    }

    const blockCheck = isDateBlockedForProfessional(
      data.professional_person_id,
      data.date,
      state.blockedAvailabilities || []
    );
    if (blockCheck.isBlocked) {
      return {
        success: false,
        error: `La fecha seleccionada no está disponible: ${blockCheck.reason || 'Bloqueada por el profesional'}.`,
      };
    }

    const activeAppointment = (state.appointments || []).find(
      (a) =>
        a.requester_person_id === state.currentUser.person_id &&
        a.professional_person_id === data.professional_person_id &&
        (a.status === 'pending' || a.status === 'rescheduled')
    );
    if (activeAppointment) {
      return {
        success: false,
        error: `Ya tienes una solicitud de turno pendiente con este profesional (${activeAppointment.date} a las ${activeAppointment.time} hs). No puedes solicitar múltiples turnos en simultáneo hasta que esta solicitud sea aprobada, rechazada o la canceles.`,
      };
    }

    const requesterPerson = state.persons.find((p) => p.id === state.currentUser.person_id);
    const requesterPhone = requesterPerson?.phones[0]?.number || undefined;

    const newAppointment: AppointmentRequest = {
      id: `apt_${Date.now()}_${secureId('apt_')}`,
      professional_person_id: data.professional_person_id,
      requester_person_id: state.currentUser.person_id,
      requester_name: state.currentUser.name,
      requester_email: state.currentUser.email,
      requester_phone: requesterPhone,
      role_id: data.role_id,
      place_id: data.place_id,
      place_name: data.place_name,
      profession_id: data.profession_id,
      date: data.date,
      time: data.time,
      notes: data.notes?.trim() || undefined,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      appointments: [newAppointment, ...(prev.appointments || [])],
    }));

    persistAppointment(newAppointment);

    return { success: true, appointmentId: newAppointment.id };
  };

  const approveAppointment = (id: string, responseNote?: string): { success: boolean; error?: string } => {
    const apt = (state.appointments || []).find((a) => a.id === id);
    if (!apt) return { success: false, error: 'Turno no encontrado.' };
    if (!isAuthorizedForPerson(apt.professional_person_id)) {
      return {
        success: false,
        error: 'No tienes autorización para confirmar turnos de este profesional.',
      };
    }

    const updatedApt = {
      ...apt,
      status: 'approved' as const,
      response_note: responseNote || 'Turno confirmado por el profesional.',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      appointments: (prev.appointments || []).map((a) => (a.id === id ? updatedApt : a)),
    }));

    persistAppointment(updatedApt);

    return { success: true };
  };

  const rejectAppointment = (id: string, responseNote?: string): { success: boolean; error?: string } => {
    const apt = (state.appointments || []).find((a) => a.id === id);
    if (!apt) return { success: false, error: 'Turno no encontrado.' };
    if (!isAuthorizedForPerson(apt.professional_person_id)) {
      return {
        success: false,
        error: 'No tienes autorización para gestionar turnos de este profesional.',
      };
    }

    const updatedApt = {
      ...apt,
      status: 'rejected' as const,
      response_note: responseNote || 'Turno no disponible en este momento.',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      appointments: (prev.appointments || []).map((a) => (a.id === id ? updatedApt : a)),
    }));

    persistAppointment(updatedApt);

    return { success: true };
  };

  const rescheduleAppointment = (
    id: string,
    proposedDate: string,
    proposedTime: string,
    responseNote?: string,
    proposedPlaceId?: string
  ): { success: boolean; error?: string } => {
    const apt = (state.appointments || []).find((a) => a.id === id);
    if (!apt) return { success: false, error: 'Turno no encontrado.' };
    if (!isAuthorizedForPerson(apt.professional_person_id)) {
      return {
        success: false,
        error: 'No tienes autorización para reprogramar turnos de este profesional.',
      };
    }

    if (!proposedDate || !proposedTime) {
      return { success: false, error: 'Debes indicar una nueva fecha y hora propuesta.' };
    }

    const updatedApt = {
      ...apt,
      status: 'rescheduled' as const,
      proposed_date: proposedDate,
      proposed_time: proposedTime,
      proposed_place_id: proposedPlaceId || apt.place_id,
      response_note: responseNote || 'El profesional propone una nueva fecha u horario para la consulta.',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      appointments: (prev.appointments || []).map((a) => (a.id === id ? updatedApt : a)),
    }));

    persistAppointment(updatedApt);

    return { success: true };
  };

  const getAppointmentsForProfessional = (professionalPersonId: string): AppointmentRequest[] => {
    return (state.appointments || []).filter(
      (apt) => apt.professional_person_id === professionalPersonId
    );
  };

  const getAppointmentsForRequester = (requesterPersonId: string): AppointmentRequest[] => {
    return (state.appointments || []).filter(
      (apt) => apt.requester_person_id === requesterPersonId
    );
  };

  const cancelAppointment = (id: string, cancelReason?: string): { success: boolean; error?: string } => {
    const appointment = (state.appointments || []).find((a) => a.id === id);
    if (!appointment) {
      return { success: false, error: 'Turno no encontrado.' };
    }
    if (
      !isAuthorizedForPerson(appointment.requester_person_id) &&
      !isAuthorizedForPerson(appointment.professional_person_id)
    ) {
      return { success: false, error: 'No tienes autorización para cancelar este turno.' };
    }

    const updatedApt = {
      ...appointment,
      status: 'cancelled' as AppointmentStatus,
      response_note: cancelReason || 'Cancelado por el solicitante.',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextAppointments = (prev.appointments || []).map((apt) =>
        apt.id === id ? updatedApt : apt
      );
      const nextState: AppState = {
        ...prev,
        appointments: nextAppointments,
      };
      saveState(nextState);
      return nextState;
    });

    persistAppointment(updatedApt);

    return { success: true };
  };

  const hasActiveAppointmentWithProfessional = (
    requesterPersonId: string,
    professionalPersonId: string
  ): { hasActive: boolean; appointment?: AppointmentRequest } => {
    const active = (state.appointments || []).find(
      (a) =>
        a.requester_person_id === requesterPersonId &&
        a.professional_person_id === professionalPersonId &&
        (a.status === 'pending' || a.status === 'rescheduled')
    );
    return {
      hasActive: !!active,
      appointment: active,
    };
  };

  // Blocked Availability Methods
  const addBlockedAvailability = (
    data: Omit<BlockedAvailability, 'id' | 'created_at'>
  ): { success: boolean; error?: string; blockId?: string } => {
    if (!data.person_id || !data.type) {
      return { success: false, error: 'Datos de bloqueo incompletos.' };
    }
    if (!isAuthorizedForPerson(data.person_id)) {
      return {
        success: false,
        error: 'No tienes autorización para bloquear fechas de este profesional.',
      };
    }
    if (data.type === 'date' && !data.date) {
      return { success: false, error: 'Debes seleccionar una fecha específica para bloquear.' };
    }
    if (data.type === 'date_range' && (!data.start_date || !data.end_date)) {
      return { success: false, error: 'Debes especificar fecha de inicio y fecha de fin.' };
    }
    if (data.type === 'date_range' && data.start_date! > data.end_date!) {
      return {
        success: false,
        error: 'La fecha de inicio debe ser anterior o igual a la de fin.',
      };
    }
    if (data.type === 'day_of_week' && data.day_of_week === undefined) {
      return { success: false, error: 'Debes seleccionar qué día de la semana deseas bloquear.' };
    }
    if (data.type === 'month' && !data.month) {
      return { success: false, error: 'Debes seleccionar qué mes deseas bloquear.' };
    }

    const newBlock: BlockedAvailability = {
      ...data,
      id: `block_${Date.now()}_${secureId('b_')}`,
      created_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        blockedAvailabilities: [newBlock, ...(prev.blockedAvailabilities || [])],
      };
      saveState(nextState);
      return nextState;
    });

    persistBlockedAvailability(newBlock);

    return { success: true, blockId: newBlock.id };
  };

  const removeBlockedAvailability = (id: string): { success: boolean; error?: string } => {
    const block = (state.blockedAvailabilities || []).find((b) => b.id === id);
    if (!block) return { success: false, error: 'Bloqueo no encontrado.' };
    if (!isAuthorizedForPerson(block.person_id)) {
      return { success: false, error: 'No tienes autorización para eliminar este bloqueo.' };
    }

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        blockedAvailabilities: (prev.blockedAvailabilities || []).filter((b) => b.id !== id),
      };
      saveState(nextState);
      return nextState;
    });

    deleteSupabaseBlockedAvailability(id);

    return { success: true };
  };

  const checkDateAvailability = (personId: string, dateStr: string) => {
    return isDateBlockedForProfessional(personId, dateStr, state.blockedAvailabilities || []);
  };

  // Quote Requests & Proformas
  const createQuoteRequest = (data: {
    professional_person_id: string;
    title: string;
    description: string;
    urgency?: 'low' | 'normal' | 'high' | 'urgent';
    preferred_deadline?: string;
    estimated_budget_range?: string;
    requester_phone?: string;
  }): { success: boolean; error?: string; quoteRequestId?: string } => {
    if (state.currentUser.role === 'guest' || !state.currentUser.person_id) {
      return {
        success: false,
        error: 'Debes iniciar sesión o registrarte para solicitar un presupuesto.',
      };
    }

    if (data.professional_person_id === state.currentUser.person_id) {
      return {
        success: false,
        error: 'No puedes enviarte una solicitud de presupuesto a ti mismo.',
      };
    }

    if (!data.title?.trim() || !data.description?.trim()) {
      return {
        success: false,
        error: 'El título o servicio y la descripción detallada son obligatorios.',
      };
    }

    const profPerson = state.persons.find((p) => p.id === data.professional_person_id);
    if (!profPerson || (profPerson.plan || 'free') !== 'premium') {
      return {
        success: false,
        error: 'Las solicitudes de presupuesto están disponibles solo para profesionales con plan Premium.',
      };
    }
    if (profPerson && profPerson.allow_quote_requests === false) {
      return {
        success: false,
        error: 'Este profesional ha pausado temporalmente la recepción de solicitudes de presupuesto.',
      };
    }

    const requesterPerson = state.persons.find((p) => p.id === state.currentUser.person_id);
    const requesterPhone = data.requester_phone || requesterPerson?.phones[0]?.number || undefined;

    const newQuote: QuoteRequest = {
      id: `quote_${Date.now()}_${secureId('q_')}`,
      professional_person_id: data.professional_person_id,
      requester_person_id: state.currentUser.person_id,
      requester_name: state.currentUser.name,
      requester_email: state.currentUser.email,
      requester_phone: requesterPhone,
      title: data.title.trim(),
      description: data.description.trim(),
      urgency: data.urgency || 'normal',
      preferred_deadline: data.preferred_deadline || undefined,
      estimated_budget_range: data.estimated_budget_range || undefined,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        quoteRequests: [newQuote, ...(prev.quoteRequests || [])],
      };
      saveState(nextState);
      return nextState;
    });

    persistQuoteRequest(newQuote);

    return { success: true, quoteRequestId: newQuote.id };
  };

  const answerQuoteRequestWithProforma = (
    quoteRequestId: string,
    proformaData: Omit<QuoteProforma, 'id' | 'quote_request_id' | 'created_at'>
  ): { success: boolean; error?: string } => {
    const existing = (state.quoteRequests || []).find((q) => q.id === quoteRequestId);
    if (!existing) {
      return { success: false, error: 'Solicitud de presupuesto no encontrada.' };
    }

    if (
      existing.professional_person_id !== state.currentUser.person_id &&
      state.currentUser.role !== 'admin'
    ) {
      return {
        success: false,
        error: 'No tienes autorización para responder este presupuesto.',
      };
    }

    if (!proformaData.items || proformaData.items.length === 0) {
      return {
        success: false,
        error: 'Debes incluir al menos un ítem o concepto en el detalle de la proforma.',
      };
    }

    const newProforma: QuoteProforma = {
      ...proformaData,
      id: `prof_${Date.now()}_${secureId('pr_')}`,
      quote_request_id: quoteRequestId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const updatedQuote: QuoteRequest = {
      ...existing,
      status: 'answered',
      proforma: newProforma,
      updated_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        quoteRequests: (prev.quoteRequests || []).map((q) =>
          q.id === quoteRequestId ? updatedQuote : q
        ),
      };
      saveState(nextState);
      return nextState;
    });

    persistQuoteRequest(updatedQuote);

    return { success: true };
  };

  const rejectQuoteRequest = (
    quoteRequestId: string,
    rejectionReason?: string
  ): { success: boolean; error?: string } => {
    const existing = (state.quoteRequests || []).find((q) => q.id === quoteRequestId);
    if (!existing) {
      return { success: false, error: 'Solicitud no encontrada.' };
    }
    const canReject =
      isAuthorizedForPerson(existing.professional_person_id) ||
      isAuthorizedForPerson(existing.requester_person_id);
    if (!canReject) {
      return {
        success: false,
        error: 'No tienes autorización para rechazar o cancelar esta solicitud.',
      };
    }

    const updatedQuote: QuoteRequest = {
      ...existing,
      status: 'rejected',
      rejection_reason:
        rejectionReason ||
        'El profesional no dispone de disponibilidad técnica o de agenda para este requerimiento.',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        quoteRequests: (prev.quoteRequests || []).map((q) =>
          q.id === quoteRequestId ? updatedQuote : q
        ),
      };
      saveState(nextState);
      return nextState;
    });

    persistQuoteRequest(updatedQuote);

    return { success: true };
  };

  const acceptQuoteProforma = (
    quoteRequestId: string
  ): { success: boolean; error?: string } => {
    const existing = (state.quoteRequests || []).find((q) => q.id === quoteRequestId);
    if (!existing) {
      return { success: false, error: 'Solicitud no encontrada.' };
    }
    if (!isAuthorizedForPerson(existing.requester_person_id)) {
      return {
        success: false,
        error: 'Solo el solicitante del presupuesto puede aceptar la proforma.',
      };
    }

    const updatedQuote: QuoteRequest = {
      ...existing,
      status: 'accepted',
      updated_at: new Date().toISOString(),
    };

    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        quoteRequests: (prev.quoteRequests || []).map((q) =>
          q.id === quoteRequestId ? updatedQuote : q
        ),
      };
      saveState(nextState);
      return nextState;
    });

    persistQuoteRequest(updatedQuote);

    return { success: true };
  };

  const getQuoteRequestsForProfessional = (professionalPersonId: string): QuoteRequest[] => {
    return (state.quoteRequests || []).filter(
      (q) => q.professional_person_id === professionalPersonId
    );
  };

  const getQuoteRequestsForRequester = (requesterPersonId: string): QuoteRequest[] => {
    return (state.quoteRequests || []).filter(
      (q) => q.requester_person_id === requesterPersonId
    );
  };

  return {
    createEvaluationRequest,
    confirmEvaluationRequest,
    declineEvaluationRequest,
    getEvaluationEligibility,
    createAppointmentRequest,
    approveAppointment,
    rejectAppointment,
    rescheduleAppointment,
    getAppointmentsForProfessional,
    getAppointmentsForRequester,
    cancelAppointment,
    hasActiveAppointmentWithProfessional,
    addBlockedAvailability,
    removeBlockedAvailability,
    checkDateAvailability,
    createQuoteRequest,
    answerQuoteRequestWithProforma,
    rejectQuoteRequest,
    acceptQuoteProforma,
    getQuoteRequestsForProfessional,
    getQuoteRequestsForRequester,
  };
}
