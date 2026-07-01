'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function Home() {
  const { user, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (token && user) router.replace('/dashboard');
    else if (!token) router.replace('/login');
  }, [token, user]);

  return <div className="flex items-center justify-center h-screen text-gray-500">Loading...</div>;
}
