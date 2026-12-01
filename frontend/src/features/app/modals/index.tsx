'use client';
/* Pop-ups of the in-app screens, by kind. */
import type { ModalRegistry } from '@/components/modals/ModalRoot';
import { FiltersModal } from './FiltersModal';
import { BadgeModal, CaseModal, FitModal, JdModal, ReportModal, RulesModal } from './InfoModals';
import { ChatMenuModal, CreditLimitModal, DeleteAccountModal, DeleteChatModal, GiveRefModal, NotHiredModal, NotesModal, ReferralModal, SendWarnModal } from './ActionModals';
import { MeetingModal, SlotModal } from './MeetingModals';

export const APP_MODALS: ModalRegistry = {
  filters: FiltersModal,
  rules: RulesModal,
  badge: BadgeModal,
  fit: FitModal,
  jd: JdModal,
  case: CaseModal,
  report: ReportModal,
  notes: NotesModal,
  meeting: MeetingModal,
  slot: SlotModal,
  sendwarn: SendWarnModal,
  referral: ReferralModal,
  giveref: GiveRefModal,
  delete: DeleteAccountModal,
  nothired: NotHiredModal,
  delchat: DeleteChatModal,
  cmenu: ChatMenuModal,
  climit: CreditLimitModal,
};
