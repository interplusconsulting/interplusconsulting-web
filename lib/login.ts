import { errorText, supabase } from './supabase';

export const LOCKED_TEXT = 'บัญชีนี้ถูกล็อกเพราะใส่รหัสผ่านผิดครบ 5 ครั้ง กด “ลืมรหัสผ่าน?” เพื่อตั้งรหัสใหม่ หรือติดต่อแอดมินให้ปลดล็อก';

/**
 * Sign in with a password. The database checks and counts the attempt first (5 wrong passwords lock the account),
 * then Supabase issues the session. Returns '' on success, otherwise a Thai message.
 */
export async function passwordSignIn(email: string, password: string, wrongText = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'): Promise<string> {
  const address = email.trim().toLowerCase();
  const { data, error } = await supabase().rpc('login_check', { p_email: address, p_password: password });
  if (error) return errorText(error);
  const { status, remaining } = data as { status: 'ok' | 'invalid' | 'locked' | 'busy'; remaining?: number };
  if (status === 'locked') return LOCKED_TEXT;
  if (status === 'busy') return 'มีการลองเข้าสู่ระบบบ่อยเกินไป กรุณารอ 5 นาทีแล้วลองใหม่';
  if (status !== 'ok') return remaining ? `${wrongText} (ลองได้อีก ${remaining} ครั้ง)` : wrongText;
  const { error: signInError } = await supabase().auth.signInWithPassword({ email: address, password });
  return signInError ? errorText(signInError) : '';
}

/** Change the password after proving the current one; signs out every other device. */
export async function changePassword(email: string, current: string, next: string): Promise<{ ok: boolean; text: string }> {
  const problem = await passwordSignIn(email, current, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  if (problem) return { ok: false, text: problem };
  const auth = supabase().auth;
  const { error } = await auth.updateUser({ password: next, current_password: current });
  if (error) return { ok: false, text: errorText(error) };
  const others = await auth.signOut({ scope: 'others' });
  return { ok: true, text: others.error ? 'เปลี่ยนรหัสผ่านแล้ว แต่ออกจากระบบในอุปกรณ์อื่นไม่สำเร็จ' : 'เปลี่ยนรหัสผ่านแล้ว และออกจากระบบในอุปกรณ์อื่นทั้งหมด' };
}
