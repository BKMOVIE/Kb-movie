'use client';
import { useState } from 'react';
import { IconEye, IconEyeOff } from './Icons';
export default function PasswordInput({ value, onChange, minLength, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="x-pw">
      <input className="x-input" type={show ? 'text' : 'password'} value={value} onChange={onChange} minLength={minLength} required autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <IconEyeOff /> : <IconEye />}</button>
    </div>
  );
}
