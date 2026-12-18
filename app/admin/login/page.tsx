'use client';
import { useActionState, useState } from 'react';
import { loginOwner } from '../actions';
import './login.css';

export default function AdminLogin() {
  const [state, action, pending] = useActionState(loginOwner, { error: '' });
  const [show, setShow] = useState(false);
  return (
    <div className="login-page">
      <div className="login-container">
        <section className="login-visual">
          <a href="/" className="login-brand">rafi studio<span>.</span></a>
          <div className="login-art">
            <img src="/assets/envelope.webp" alt="Amplop kado digital" />
          </div>
          <div className="login-visual-copy">
            <h2>Setiap hadiah<br />punya cerita.</h2>
            <p>Kelola momen spesial pelangganmu dalam satu tempat.</p>
          </div>
        </section>
        <section className="login-form-panel">
          <div className="login-form-inner">
            <a href="/" className="login-brand mobile-brand">rafi studio<span>.</span></a>
            <div className="login-heading">
              <h1>Selamat datang kembali</h1>
              <p>Masuk untuk mengelola Rafi Studio.</p>
            </div>
            <form action={action} className="owner-form">
              <div className="login-field">
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" placeholder="Masukkan email" autoComplete="email" required maxLength={254} />
              </div>
              <div className="login-field">
                <label htmlFor="password">Password</label>
                <div className="password-wrapper">
                  <input id="password" name="password" type={show ? 'text' : 'password'} placeholder="Masukkan password" autoComplete="current-password" required maxLength={1024} />
                  <button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Sembunyikan' : 'Lihat'}</button>
                </div>
              </div>
              {state.error && <div className="login-error" role="alert">{state.error}</div>}
              <button className="login-submit" type="submit" disabled={pending}>
                {pending ? 'Memproses...' : 'Masuk ke Dashboard'}
              </button>
            </form>
            <a href="/" className="login-back">&#8592; Kembali ke website</a>
          </div>
        </section>
      </div>
    </div>
  );
}
