'use client';

import { useState, type FormEvent } from 'react';
import { changePassword } from '../../lib/login';
import { passwordChecks, validateConfirm, validatePassword } from '../../lib/validation';
import { ValidatedField, useValidatedForm } from './validated-form';

type Field = 'current' | 'password' | 'confirm';
const validators = {
  current: (value: string) => (value ? '' : 'กรุณากรอกรหัสผ่านปัจจุบัน'),
  password: (value: string, all: Record<Field, string>) => validatePassword(value) || (value === all.current ? 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม' : ''),
  confirm: (value: string, all: Record<Field, string>) => validateConfirm(all.password, value),
};
const initial: Record<Field, string> = { current: '', password: '', confirm: '' };

/** Change-password fields used on the profile page and when a new password is required after signing in. */
export function PasswordFields({ email, onChanged }: { email: string; onChanged?: () => void | Promise<void> }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useValidatedForm(initial, validators);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = form.validateAll();
    if (invalid) { document.getElementById(`field-${invalid}`)?.focus(); return; }
    setBusy(true); setMessage(null);
    try {
      const result = await changePassword(email, form.values.current, form.values.password);
      setMessage(result);
      if (result.ok) { form.reset(); await onChanged?.(); }
    } finally {
      setBusy(false);
    }
  };

  return <form className="ip-form" onSubmit={save} noValidate>
    <ValidatedField label="รหัสผ่านปัจจุบัน" {...form.fieldProps('current')} type="password" autoComplete="current-password" maxLength={72} />
    <ValidatedField label="รหัสผ่านใหม่" {...form.fieldProps('password')} type="password" autoComplete="new-password" maxLength={72}
      hint={<ul className="ip-pw-checks">{passwordChecks(form.values.password).map(check => <li key={check.label} className={check.ok ? 'ok' : ''}>{check.ok ? '✓' : '•'} {check.label}</li>)}</ul>} />
    <ValidatedField label="ยืนยันรหัสผ่านใหม่" {...form.fieldProps('confirm')} type="password" autoComplete="new-password" maxLength={72} />
    {message && <p className={message.ok ? 'ip-success' : 'ip-error'} role="status">{message.text}</p>}
    <button className="ip-btn" type="submit" disabled={busy}>{busy ? 'กำลังเปลี่ยน…' : 'เปลี่ยนรหัสผ่าน'}</button>
  </form>;
}

/** Shown instead of the portal until the member chooses a new password (after an admin unlock or a temporary password). */
export function ForcePasswordChange({ email, onChanged, onSignOut }: { email: string; onChanged: () => Promise<void>; onSignOut: () => void }) {
  return <div className="ip-center"><div className="ip-card ip-narrow">
    <h1>ตั้งรหัสผ่านใหม่</h1>
    <p className="ip-muted">เพื่อความปลอดภัย กรุณากรอกรหัสผ่านที่ใช้เข้าสู่ระบบเมื่อครู่ แล้วตั้งรหัสผ่านใหม่ก่อนใช้งานต่อ</p>
    <PasswordFields email={email} onChanged={onChanged} />
    <button type="button" className="ip-link-btn" onClick={onSignOut}>ออกจากระบบ</button>
  </div></div>;
}
