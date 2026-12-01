'use client';
import type { ComponentType } from 'react';
import { useUi, type ModalKind } from '@/store/ui-store';
import { Dialog } from '@/components/ui/Dialog';
import { MODALS } from './registry';

/** Renders whichever pop-up is open. Open one with openModal(kind, arg). */
export function ModalRoot() {
  const modal = useUi((s) => s.modal);
  const close = useUi((s) => s.closeModal);
  const Body = modal ? (MODALS[modal.kind] as ComponentType<{ arg?: string | number }> | undefined) : undefined;
  return (
    <Dialog open={!!Body} onClose={close}>
      {Body && modal && <Body key={modal.kind + String(modal.arg ?? '')} arg={modal.arg} />}
    </Dialog>
  );
}

export type ModalProps = { arg?: string | number };
export type ModalRegistry = Partial<Record<ModalKind, ComponentType<ModalProps>>>;
