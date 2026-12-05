import type { Metadata } from 'next';
import { LegalPageView } from '@/components/tm-ui/LegalPageView';

export const metadata: Metadata = {
  title: 'Điều khoản sử dụng · TM-Lingo',
  description:
    'Điều khoản sử dụng dịch vụ dành cho phụ huynh, học viên và đội ngũ quản trị viên trên nền tảng học đa ngôn ngữ TM-Lingo.',
};

export default function TermsPage() {
  return <LegalPageView doc="terms" />;
}
