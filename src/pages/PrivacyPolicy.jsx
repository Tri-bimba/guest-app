export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '40px 24px', fontFamily: 'system-ui, sans-serif', color: '#0f172a', lineHeight: 1.7 }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px' }}>Privacy Policy</h1>
      <p style={{ color: '#64748b', marginTop: 0 }}>
        Last updated: <strong>[DATE]</strong>
      </p>

      <hr style={{ margin: '24px 0', borderColor: '#e2e8f0' }} />

      <p>
        <strong>[YOUR COMPANY NAME]</strong> ("we," "us," or "our") operates the AR hotel menu
        platform (the "Service"). This Privacy Policy explains what data we collect from guests
        who use our digital menus, how we use it, and your rights regarding that data.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>1. Data We Collect</h2>
      <p>When you view a digital menu through our Service, we automatically collect:</p>
      <ul>
        <li><strong>Session identifier</strong> — a randomly generated ID to distinguish your session from others. It is not linked to your name or personal identity.</li>
        <li><strong>Event data</strong> — which pages you visit, which dishes you view, and whether you use the augmented reality (AR) feature.</li>
        <li><strong>Approximate timestamp</strong> — when each event occurred.</li>
        <li><strong>Hotel identifier</strong> — which hotel's menu you are viewing.</li>
      </ul>
      <p>We do <strong>not</strong> collect your name, email address, phone number, payment details, or precise location.</p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>2. How We Use Your Data</h2>
      <p>Collected data is used solely to:</p>
      <ul>
        <li>Help hotel owners understand which menu items are popular.</li>
        <li>Improve the performance and reliability of the Service.</li>
      </ul>
      <p>We do not sell your data to third parties or use it for advertising.</p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>3. Cookie and Local Storage Use</h2>
      <p>
        We use your browser's <code>localStorage</code> to store your cookie consent preference.
        If you accept, a randomly generated visitor ID is also kept there so a return visit on the
        same browser is counted once. Until you choose, a random ID is kept only for the current tab
        (<code>sessionStorage</code>) and is removed when the tab closes. If you decline, no analytics
        are recorded and any stored ID is deleted. We do not fingerprint your device and set no
        tracking cookies. You can clear this data at any time by clearing your browser's site data
        for this domain.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>4. Your Rights</h2>
      <p>Depending on your jurisdiction, you may have the right to:</p>
      <ul>
        <li>Request access to the data we hold about your session.</li>
        <li>Request deletion of your session data.</li>
        <li>Object to data processing by declining analytics via the cookie consent banner.</li>
      </ul>
      <p>To exercise these rights, contact us at: <strong>[SUPPORT EMAIL ADDRESS]</strong></p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>5. Data Retention</h2>
      <p>
        Analytics events are retained for up to [X] months, after which they are deleted or anonymised.
        Session identifiers are randomly generated and are not linked to personal data.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>6. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Changes will be posted on this page
        with an updated "Last updated" date.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>7. Contact</h2>
      <p>
        If you have questions about this Privacy Policy, contact us at:<br />
        <strong>[YOUR COMPANY NAME]</strong><br />
        <strong>[ADDRESS]</strong><br />
        <strong>[SUPPORT EMAIL ADDRESS]</strong>
      </p>

      <hr style={{ margin: '32px 0', borderColor: '#e2e8f0' }} />
      <p style={{ fontSize: '13px', color: '#94a3b8' }}>
        ⚠️ This is a placeholder document. It must be reviewed and completed by a qualified legal
        professional before onboarding paying customers or collecting data in any jurisdiction.
      </p>
    </div>
  );
}
