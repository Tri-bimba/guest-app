export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '40px 24px', fontFamily: 'system-ui, sans-serif', color: '#0f172a', lineHeight: 1.7 }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px' }}>Privacy Policy</h1>
      <p style={{ color: '#64748b', marginTop: 0 }}>
        Last updated: <strong>16 December 2026</strong>
      </p>

      <hr style={{ margin: '24px 0', borderColor: '#e2e8f0' }} />

      <p>
        <strong>Tribimba</strong> ("we," "us," or "our") operates the AR hotel menu
        platform (the "Service"). This Privacy Policy explains what data we collect from guests
        who use our digital menus, how we use it, and your rights regarding that data.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>1. Data We Collect</h2>
      <p>When you view a digital menu through our Service, we automatically collect:</p>
      <ul>
        <li><strong>Visitor identifier</strong> — an anonymous ID that tells visits apart. Until you accept cookies it is computed without storing anything on your device and changes every day; it is not linked to your name or personal identity.</li>
        <li><strong>Event data</strong> — which pages you visit, which dishes you view, and whether you use the augmented reality (AR) feature.</li>
        <li><strong>Approximate timestamp</strong> — when each event occurred.</li>
        <li><strong>Hotel identifier</strong> — which hotel's menu you are viewing.</li>
        <li><strong>Technical details</strong> — browser, device type, approximate location (country/city) and referrer, used for aggregate statistics.</li>
        <li><strong>Error reports</strong> — when something breaks, a technical error report (no personal data) so we can fix it.</li>
      </ul>
      <p>
        We use these service providers to process this data on our behalf: <strong>Spreelytics</strong> (menu
        analytics) and <strong>PostHog</strong> (error reports).
      </p>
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
        Until you choose, analytics run in cookieless mode: nothing is stored on your device and
        you are recognised for one day only. If you accept, our analytics provider sets one
        first-party cookie holding a random ID, and we remember which menus this browser has opened,
        so a return visit is counted as returning. If you decline, the analytics script is not loaded,
        nothing is recorded, and stored IDs are deleted. Error reports store nothing on your device.
        We do not set third-party or advertising cookies. You can clear this data at any time by
        clearing your browser's site data for this domain.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>4. Your Rights</h2>
      <p>Depending on your jurisdiction, you may have the right to:</p>
      <ul>
        <li>Request access to the data we hold about your session.</li>
        <li>Request deletion of your session data.</li>
        <li>Object to data processing by declining analytics via the cookie consent banner.</li>
      </ul>
      <p>To exercise these rights, contact us at: <strong>tribimbaofficial@gmail.com</strong></p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>5. Data Retention</h2>
      <p>
        Analytics events are retained for up to [X] months, after which they are deleted or anonymised.
        Visitor identifiers are random or anonymous and are not linked to personal data.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>6. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Changes will be posted on this page
        with an updated "Last updated" date.
      </p>

      <h2 style={{ fontSize: '20px', fontWeight: 700, marginTop: '32px' }}>7. Contact</h2>
      <p>
        If you have questions about this Privacy Policy, contact us at:<br />
        <strong>Tribimba</strong><br />
        <strong>Belgaum, Karnataka, India</strong><br />
        <strong>tribimbaofficial@gmail.com</strong>
      </p>

      <hr style={{ margin: '32px 0', borderColor: '#e2e8f0' }} />
      <p style={{ fontSize: '13px', color: '#94a3b8' }}>
        ⚠️ This is a placeholder document. It must be reviewed and completed by a qualified legal
        professional before onboarding paying customers or collecting data in any jurisdiction.
      </p>
    </div>
  );
}
