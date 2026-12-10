'use client';
/* Which component draws each pop-up. Each feature keeps its own pop-ups. */
import type { ModalRegistry, ModalProps } from './ModalRoot';
import type { StepKey } from '@/features/onboarding/lib/flow';
import { JobDetailsModal } from '@/features/jobs/components/JobDetailsModal';
import { JobFiltersModal } from '@/features/jobs/components/JobFiltersModal';
import { VerifyStepModal } from '@/features/onboarding/components/VerifyStepModal';
import { VerifyPendingModal } from '@/features/onboarding/components/VerifyPendingModal';
import { APP_MODALS } from '@/features/app/modals';
import { ChangeEmailModal, ChangePhoneModal, DeleteAccountModal } from '@/features/account/components/AccountModals';

export const MODALS: ModalRegistry = {
  job: ({ arg }: ModalProps) => <JobDetailsModal jobKey={String(arg)} />,
  jobfilters: JobFiltersModal,
  verify: ({ arg }: ModalProps) => <VerifyStepModal k={arg as StepKey} />,
  verifypending: VerifyPendingModal,
  ...APP_MODALS,
  delete: DeleteAccountModal,
  changeemail: ChangeEmailModal,
  changephone: ChangePhoneModal,
};
