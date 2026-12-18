'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServer } from '../supabase-server';

export async function loginOwner(
  previousState: { error: string },
  formData: FormData
): Promise<{ error: string }> {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: 'Email dan password wajib diisi.' };
  }

  if (email.length > 254 || password.length > 1024) {
    return { error: 'Format login tidak valid.' };
  }

  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return { error: 'Email atau password salah. Silakan coba lagi.' };
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, name, role')
      .eq('id', data.user.id)
      .eq('role', 'owner')
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut({ scope: 'local' });
      return { error: 'Akun ini belum memiliki akses owner.' };
    }
  } catch {
    return { error: 'Tidak dapat terhubung ke server. Silakan coba lagi.' };
  }

  redirect('/admin');
}

export async function logoutOwner() {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw new Error('Logout gagal. Silakan coba lagi.');
  redirect('/admin/login');
}
