import { Suspense } from 'react';
import { AuthForm } from '@/components/app/AuthForm';

export const metadata = { title: 'Log in — PlotPlanner' };

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
