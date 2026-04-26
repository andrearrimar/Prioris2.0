import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { getOnboardingRedirect } from '@/lib/auth/check-onboarding';

export default async function RootPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  const destination = await getOnboardingRedirect(session.user.id);
  redirect(destination);
}
