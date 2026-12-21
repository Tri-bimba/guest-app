import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { goBackOr } from '../lib/goBack';

export default function PrivacyPolicy() {
  const navigate = useNavigate();
  return (
    <div className="gs">
      <header className="gnav">
        <Link className="gbk" to="/" onClick={(e) => goBackOr(navigate, '/', e)}><ArrowLeft />Back</Link>
      </header>
      <main className="gpv">
      <h1>Privacy Policy</h1>
      <p>
        Last updated: <strong>21 December 2026</strong>
      </p>

      <p>
        <strong>Tribimba</strong> ("we," "us," or "our") runs <strong>Tribimba AR Menu</strong>, the
        3D menu you opened from a hotel's QR code. This policy explains what we collect when you
        view a menu, why we collect it, and your choices.
      </p>
      <p>
        <strong>In short:</strong> we never ask for your name, phone number, email address or
        payment details. We only count visits anonymously, so hotels know which dishes are popular.
      </p>

      <h2>1. What We Collect and Why</h2>
      <ul>
        <li>
          <strong>Menu views</strong> — that you opened a hotel's menu, and whether this browser has
          opened it before. <em>Used to</em> count visits and returning guests for the hotel.
        </li>
        <li>
          <strong>Dish views</strong> — which dishes you open. <em>Used to</em> show the hotel which
          dishes are popular.
        </li>
        <li>
          <strong>AR views</strong> — when a dish's 3D model is shown on your camera. <em>Used to</em>{' '}
          show the hotel how often guests use AR.
        </li>
        <li>
          <strong>Anonymous visitor ID</strong> — a random ID that tells visits apart. It is not
          linked to your name or identity. Until you accept cookies it is worked out without storing
          anything on your device and changes every day. <em>Used to</em> count unique visitors
          without knowing who they are.
        </li>
        <li>
          <strong>Device and visit details</strong> — browser, device type, approximate location
          (country and city, worked out from your internet connection), the page that sent you here
          and the time of each visit. <em>Used for</em> overall statistics, such as how many guests
          visit from phones.
        </li>
        <li>
          <strong>Hotel and dish identifiers</strong> — which hotel's menu and which dish each visit
          belongs to. <em>Used so</em> each hotel sees only its own numbers.
        </li>
        <li>
          <strong>Reports you send</strong> — if you report a dish: the reason you choose, anything
          you write (up to 1,000 characters), the dish and hotel, the time, and a random ID that
          lasts only while the browser tab is open. <em>Used to</em> let the hotel and Tribimba
          correct wrong dish details. Dishes that are reported again and again may be hidden.
          Please do not include personal details in a report.
        </li>
        <li>
          <strong>Error reports</strong> — when something breaks, a technical report of what failed,
          on which page and in which browser. It does not include your IP address or personal
          details. <em>Used to</em> fix problems.
        </li>
      </ul>
      <p>
        <strong>Camera:</strong> AR uses your phone's camera to place the 3D dish on your table. The
        camera picture is processed on your phone and is never recorded, stored or sent to us. On
        some phones AR opens your phone's own AR viewer.
      </p>
      <p>
        We do <strong>not</strong> collect your name, email address, phone number, payment details,
        precise (GPS) location, photos or camera footage, and we do not fingerprint your device.
      </p>

      <h2>2. How We Use Your Data</h2>
      <ul>
        <li>To show each hotel how its menu is used: visits, popular dishes and AR use.</li>
        <li>To let hotels and Tribimba correct wrong dish details that guests report.</li>
        <li>To keep the menu fast and reliable, and to fix errors.</li>
      </ul>
      <p>We do not sell your data, use it for advertising, or try to identify you.</p>

      <h2>3. Who Processes It</h2>
      <ul>
        <li><strong>Spreelytics</strong> — menu analytics (menu, dish and AR views, device and visit details).</li>
        <li><strong>PostHog</strong> — error reports.</li>
        <li><strong>Supabase</strong> — stores the menus and the reports guests send.</li>
        <li><strong>Cloudflare</strong> — hosts this website and delivers its pages.</li>
        <li><strong>The hotel</strong> whose menu you opened sees the visit totals and the reports sent about its dishes, but not who you are.</li>
      </ul>

      <h2>4. Cookies and Storage on Your Device</h2>
      <ul>
        <li><strong>Your cookie choice</strong> — saved in your browser's local storage so we do not ask again.</li>
        <li><strong>Analytics cookie</strong> — set by Spreelytics only if you accept. It holds a random ID so a return visit is counted as returning.</li>
        <li><strong>Menus you have opened</strong> — a list kept in local storage, only if you accept, to mark a return visit.</li>
        <li>
          <strong>Tab storage</strong> — a copy of the menu so it loads quickly, timers that stop one
          visit being counted twice, and the random report ID. All of it is cleared when you close
          the tab.
        </li>
      </ul>
      <p>
        Until you choose, analytics run in cookieless mode: nothing is stored on your device and you
        are recognised for one day only. If you decline, the analytics script is not loaded, nothing
        is recorded and stored IDs are deleted. Error reports store nothing on your device. We do not
        set third-party or advertising cookies. You can clear this data at any time by clearing your
        browser's site data for this website; the cookie banner will then ask you again.
      </p>

      <h2>5. Data Retention</h2>
      <ul>
        <li>Analytics are kept for at least <strong>30 days</strong> and no longer than <strong>2 years</strong>, then deleted.</li>
        <li>Reports are kept while the hotel's account exists and are deleted with it. The hotel may delete resolved reports sooner.</li>
        <li>Error reports are kept only as long as needed to find and fix the problem.</li>
      </ul>

      <h2>6. Your Rights and Choices</h2>
      <ul>
        <li>Decline analytics with the cookie banner, or clear your site data to choose again.</li>
        <li>
          Under India's Digital Personal Data Protection Act, 2023 and other applicable law, ask for
          access to or deletion of data about your visit, or raise a complaint. Because we do not
          know who you are, we may not be able to find the data from your visit.
        </li>
        <li>If a complaint is not resolved, you can take it to the Data Protection Board of India.</li>
      </ul>
      <p>To use these rights, contact us at <strong>tribimbaofficial@gmail.com</strong>.</p>

      <h2>7. Changes to This Policy</h2>
      <p>
        We may update this policy at any time. Changes are posted on this page with a new
        "Last updated" date.
      </p>

      <h2>8. Contact</h2>
      <p>
        If you have questions about this policy, contact us at:<br />
        <strong>Tribimba</strong><br />
        <strong>Belgaum, Karnataka, India</strong><br />
        <strong>tribimbaofficial@gmail.com</strong>
      </p>
      </main>
    </div>
  );
}
