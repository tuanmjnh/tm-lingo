import type { Metadata } from 'next';
import { LegalPageView } from '@/components/tm-ui/LegalPageView';

export const metadata: Metadata = {
  title: 'Chính sách bảo mật · TM-Lingo',
  description:
    'Chính sách bảo mật và bảo vệ quyền riêng tư trẻ em, gia đình, học viên và quản trị viên trên nền tảng học đa ngôn ngữ TM-Lingo.',
};

export default function PrivacyPage() {
  return <LegalPageView doc="privacy" />;
}
