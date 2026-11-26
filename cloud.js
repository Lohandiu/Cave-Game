// js/cloud.js — ПОЛНАЯ ЗАМЕНА
// Данные взяты из вашего проекта Supabase (Глубина)
const SUPABASE_URL = 'https://inhmxmgcvhhehjyjjmcf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_PCrEekz8IxlgDfTH4VbKMw_LIbHkvhK'; // ВСТАВЬТЕ СЮДА ВАШ КЛЮЧ ПОЛНОСТЬЮ

let supabase = null;
let currentUser = null;

function isConfigured() {
  return SUPABASE_URL && !SUPABASE_URL.includes('YOUR_PROJECT_URL') &&
         SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes('YOUR_ANON_KEY');
}

async function getSupabase() {
  if (!isConfigured()) {
    throw new Error('Supabase не настроен. Замените URL и KEY в cloud.js');
  }
  if (supabase) return supabase;
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    return supabase;
  } catch (e) {
    throw new Error('Не удалось загрузить Supabase SDK: ' + e.message);
  }
}

export async function sendCode(email) {
  try {
    const sb = await getSupabase();
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true }
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function verifyCode(email, code) {
  try {
    const sb = await getSupabase();
    const { data, error } = await sb.auth.verifyOtp({
      email,
      token: code,
      type: 'email'
    });
    if (error) return { ok: false, error: error.message };
    currentUser = data.user;
    return { ok: true, user: data.user };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function getCurrentUser() {
  if (currentUser) return currentUser;
  try {
    const sb = await getSupabase();
    const { data } = await sb.auth.getUser();
    currentUser = data?.user || null;
    return currentUser;
  } catch { return null; }
}

export async function uploadSave(saveData) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'Не авторизован' };
  try {
    const sb = await getSupabase();
    const { error } = await sb.from('saves').upsert({
      user_id: user.id,
      data: saveData,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Сетевая ошибка: ' + e.message };
  }
}

export async function downloadSave() {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'Не авторизован' };
  try {
    const sb = await getSupabase();
    const { data, error } = await sb.from('saves').select('data').eq('user_id', user.id).maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: true, save: null };
    return { ok: true, save: data.data };
  } catch (e) {
    return { ok: false, error: 'Сетевая ошибка: ' + e.message };
  }
}

export async function logout() {
  try {
    const sb = await getSupabase();
    await sb.auth.signOut();
    currentUser = null;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function getAuthStatus() {
  const user = await getCurrentUser();
  if (!user) return { loggedIn: false };
  return { loggedIn: true, email: user.email };
}