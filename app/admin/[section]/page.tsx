import { notFound } from 'next/navigation';
import { AdminClientShell } from '@/components/shell/AdminClientShell';
import { ADMIN_SECTION_PATHS, isAdminSection } from '@/lib/adminRoutes';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ADMIN_SECTION_PATHS)
    .filter((section) => section !== 'overview')
    .map((section) => ({ section }));
}

interface AdminSectionPageProps {
  params: Promise<{ section: string }>;
}

export default async function AdminSectionPage({
  params,
}: AdminSectionPageProps) {
  const { section } = await params;
  if (!isAdminSection(section)) {
    notFound();
  }
  return <AdminClientShell />;
}
