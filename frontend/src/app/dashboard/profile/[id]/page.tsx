'use client';
import { use, useEffect } from 'react';
import { ProfileView } from '@/features/profile/components/ProfileView';
import { useApp } from '@/store/app-store';

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  // the job description pop-up and "send a request" read the profile being viewed
  useEffect(() => useApp.getState().set((d) => void (d.pid = id)), [id]);
  return <ProfileView id={id} />;
}
