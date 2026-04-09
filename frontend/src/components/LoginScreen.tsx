import { motion } from 'framer-motion';
import { useStore } from '../store';

export default function LoginScreen() {
  const demoLogin = useStore(s => s.demoLogin);

  return (
    <div className="login-screen">
      {/* Ambient orbs */}
      <div className="login-bg-orb login-bg-orb-1" />
      <div className="login-bg-orb login-bg-orb-2" />

      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>hub</span>
          </div>
          <span className="login-title">OrgMemory</span>
        </div>

        {/* Heading with intent stripe */}
        <div className="login-divider">
          <h2>Authentication</h2>
        </div>
        <p>Access the Deep-Obsidian protocol and encrypted audit trails.</p>

        {/* Form */}
        <form className="login-form" onSubmit={e => e.preventDefault()}>
          <div className="login-field" style={{ position: 'relative' }}>
            <label className="login-label" htmlFor="login-email">Identity Endpoint</label>
            <div style={{ position: 'relative' }}>
              <span className="material-symbols-outlined" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: 'var(--outline)' }}>mail</span>
              <input className="login-input" id="login-email" type="email" placeholder="email@organization.com" autoComplete="email" />
            </div>
          </div>

          <div className="login-field" style={{ position: 'relative' }}>
            <label className="login-label" htmlFor="login-password">Access Key</label>
            <div style={{ position: 'relative' }}>
              <span className="material-symbols-outlined" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 18, color: 'var(--outline)' }}>lock</span>
              <input className="login-input" id="login-password" type="password" placeholder="••••••••••••" autoComplete="current-password" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.6875rem', color: 'var(--outline)', padding: '0 4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" style={{ width: 16, height: 16, accentColor: 'var(--primary)' }} />
              <span>Maintain Session</span>
            </label>
            <a href="#" style={{ color: 'var(--outline)', textDecoration: 'none' }}>Recovery Protocol</a>
          </div>

          <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <motion.button
              type="submit"
              className="login-btn-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
            >
              <span>Login</span>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
            </motion.button>

            <motion.button
              type="button"
              className="login-btn-demo"
              onClick={demoLogin}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>visibility</span>
              <span>Demo Login</span>
            </motion.button>
          </div>
        </form>

        {/* Footer */}
        <div className="login-footer">
          <span>Forensic v4.2.0</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <motion.span
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', display: 'inline-block' }}
            />
            <span>Node Active</span>
          </div>
        </div>
      </motion.div>

      {/* Shield footnote */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--on-surface-variant)', fontSize: '0.75rem', zIndex: 10 }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>shield</span>
        Encrypted via Forensic Intel Obsidian-Glow Architecture
      </motion.div>
    </div>
  );
}
