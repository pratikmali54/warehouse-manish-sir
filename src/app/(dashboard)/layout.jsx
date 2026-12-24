import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import WmsShell from '@/components/layout/WmsShell';

export const metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  return <WmsShell user={user}>{children}</WmsShell>;
}
