'use client';

import { useEffect } from 'react';
import { useHub } from './hub-provider';
import { AdminLogModal } from './modals/admin-log-modal';
import { ArchModal } from './modals/arch-modal';
import { BookDetailModal } from './modals/book-detail-modal';
import { BriefDrawer } from './modals/brief-drawer';
import { CommandModal } from './modals/command-modal';
import { ResumeModal } from './modals/resume-modal';
import { ToastStack } from './modals/toast-stack';

export default function HubModals() {
  const { briefOpen, commandOpen, archModal, resumeOpen, adminModal, activeBookId } = useHub();
  const anyModalOpen =
    briefOpen || commandOpen || Boolean(archModal) || resumeOpen || Boolean(adminModal) || Boolean(activeBookId);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyModalOpen]);

  return (
    <>
      <BriefDrawer />
      <ArchModal />
      <CommandModal />
      <BookDetailModal />
      <AdminLogModal />
      <ResumeModal />
      <ToastStack />
    </>
  );
}
