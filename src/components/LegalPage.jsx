import React from 'react';
import { ArrowLeft, ShieldCheck, FileText, Info, Mail } from 'lucide-react';

const LAST_UPDATED = 'December 26, 2026';

export const LEGAL_TABS = [
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'terms', label: 'Terms of Service', icon: FileText },
  { id: 'about', label: 'About Us', icon: Info },
  { id: 'contact', label: 'Contact', icon: Mail },
];

export default function LegalPage({ page, onSelectPage, onBack }) {
  return (
    <div className="panel legal-page">
      <div className="legal-header">
        <button className="btn-ghost" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Games
        </button>
        <div className="chips-wrap">
          {LEGAL_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`chip ${page === tab.id ? 'active' : ''}`}
                onClick={() => onSelectPage(tab.id)}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {page === 'privacy' && (
        <article className="legal-content">
          <h1>Privacy Policy</h1>
          <p className="legal-meta">Last Updated: {LAST_UPDATED} • BrainPlay Hub (पढ़ो और खेलो)</p>

          <p>
            Welcome to <strong>BrainPlay Hub</strong>! We built this website as a safe, fun, and educational
            multiplayer game hub for kids and families — featuring <strong>Classic Ludo</strong>,{' '}
            <strong>Kids Chess</strong>, <strong>4 Parchi (Raja–Mantri–Chor–Sipahi)</strong>, and{' '}
            <strong>Saap Sidi (Snakes &amp; Ladders)</strong>.
            Protecting children’s privacy is very important to us.
          </p>

          <h2>1. Information We Collect</h2>
          <ul>
            <li>
              <strong>Game Session Nickname &amp; Avatar:</strong> When you play or create/join an online
              room, you enter a temporary display name (nickname) and pick a fun emoji avatar. We do{' '}
              <strong>not</strong> ask kids for real full names, home addresses, phone numbers, photos, or passwords.
            </li>
            <li>
              <strong>Temporary Online Room Data:</strong> 6-character room codes, player seat order, and live
              game moves are processed in real time so friends can play together from different devices. Inactive
              rooms are automatically cleared.
            </li>
            <li>
              <strong>Leaderboard Scores:</strong> Winning game nicknames, avatar emojis, game name, and score
              points may be saved to display the Top Stars leaderboard. Please do not enter personal information
              (such as a phone number or email) as your nickname.
            </li>
            <li>
              <strong>Browser Storage:</strong> We use basic browser session storage (<code>sessionStorage</code>)
              to generate a random temporary session ID so you can reconnect to your active game room.
            </li>
            <li>
              <strong>Optional In-Room Voice Chat &amp; Quick Chat:</strong> Your microphone stays{' '}
              <strong>OFF by default</strong>. When you choose to turn it ON inside a private online room,
              live audio travels peer-to-peer between players in that same room and is <strong>never recorded
              or stored</strong> on our servers.
            </li>
          </ul>

          <h2>2. Children’s Privacy (COPPA &amp; Family Safety)</h2>
          <p>
            BrainPlay Hub is designed for kids, students, and families. We do not knowingly collect personally
            identifiable information (PII) from children under 13. Parents or guardians who notice a child entered
            personal details in a nickname or leaderboard entry may contact us using the Contact page to request
            immediate removal.
          </p>

          <h2>3. Advertising &amp; Cookies (Google AdSense / AdMob)</h2>
          <p>
            To keep BrainPlay Hub free for everyone, we may display family-safe advertisements in the future
            through trusted partners such as <strong>Google AdSense</strong> (on web) and{' '}
            <strong>Google AdMob</strong> (in our Android app).
          </p>
          <ul>
            <li>
              When ads are enabled, we will use <strong>child-directed / non-personalized, family-safe ad settings</strong>{' '}
              to help ensure appropriate content for kids and compliance with Google Play Families and AdSense policies.
            </li>
            <li>
              Third-party ad vendors, including Google, may use cookies or similar technologies to serve ads in
              accordance with their own privacy policies. You can learn how Google uses data at{' '}
              <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
                Google Advertising Policies
              </a>{' '}
              and manage preferences via{' '}
              <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">
                Google My Ad Center
              </a>.
            </li>
          </ul>

          <h2>4. How We Use Information &amp; Data Sharing</h2>
          <p>
            We use temporary game data solely to run multiplayer rooms, show quizzes, keep the leaderboard,
            and improve game quality. We do <strong>not</strong> sell, rent, or trade user data to any third party.
          </p>

          <h2>5. Security</h2>
          <p>
            All traffic to BrainPlay Hub is encrypted over HTTPS/WSS. Our cloud database restricts direct browser
            access so all persistent leaderboard and room metadata is handled securely through our backend server.
          </p>

          <h2>6. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy as we add new games, accounts, or advertising partners. Updates will
            always be posted on this page with an updated date.
          </p>

          <h2>7. Contact Us</h2>
          <p>
            For privacy questions, feedback, or data removal requests, please visit our{' '}
            <button type="button" className="inline-link" onClick={() => onSelectPage('contact')}>
              Contact page
            </button>.
          </p>
        </article>
      )}

      {page === 'terms' && (
        <article className="legal-content">
          <h1>Terms of Service</h1>
          <p className="legal-meta">Last Updated: {LAST_UPDATED} • BrainPlay Hub</p>

          <p>
            By accessing or playing games on <strong>BrainPlay Hub</strong>, you agree to these simple, kid-friendly rules.
          </p>

          <h2>1. Fair &amp; Friendly Play</h2>
          <ul>
            <li>Use polite, kid-appropriate nicknames when creating or joining rooms.</li>
            <li>Do not attempt to disrupt servers, spam rooms, or abuse the leaderboard.</li>
            <li>Respect other players when sharing online room codes with friends and family.</li>
          </ul>

          <h2>2. Educational Content</h2>
          <p>
            Quizzes across Math, GK, Science, English, and Hindi are created for fun learning and general practice.
            While we aim for accuracy, they are supplemental educational entertainment and not an official school textbook.
          </p>

          <h2>3. Free Service &amp; Future Ads</h2>
          <p>
            BrainPlay Hub is provided free “as is.” We may update games, reset temporary rooms/leaderboards, or
            display family-safe advertisements to support hosting and development costs.
          </p>

          <h2>4. Limitation of Liability</h2>
          <p>
            Parents and guardians should supervise younger children’s online activity. BrainPlay Hub is not liable
            for temporary service interruptions, internet connectivity issues, or third-party links.
          </p>
        </article>
      )}

      {page === 'about' && (
        <article className="legal-content">
          <h1>About BrainPlay Hub</h1>
          <p className="legal-meta">Play Classic Board &amp; Indian School Games Online!</p>

          <p>
            <strong>BrainPlay Hub</strong> brings together India’s favorite board and school-time paper games in
            one colorful, simple, free website that works smoothly on both mobile phones and computers:
          </p>
          <ul>
            <li><strong>Classic Ludo:</strong> Simple 2–4 player Ludo with classic round gotis, smooth dice, and safe stars.</li>
            <li><strong>Kids Chess:</strong> Beginner-friendly Chess with piece move guides and an instant Hint button.</li>
            <li><strong>4 Parchi (Raja–Mantri–Chor–Sipahi):</strong> The timeless guessing game across 10 fun rounds with Hindi voice.</li>
            <li><strong>Saap Sidi (Snakes &amp; Ladders):</strong> Classic 1–100 board with realistic 3D pawn gotis, ivory dice, and synced multiplayer.</li>
          </ul>
          <p>
            Play live with distant friends using a 6-letter Room Code, challenge smart bots, or enjoy
            family Pass &amp; Play on one phone!
          </p>
        </article>
      )}

      {page === 'contact' && (
        <article className="legal-content">
          <h1>Contact Us</h1>
          <p className="legal-meta">Questions, Feedback, Bug Reports &amp; Parent Requests</p>

          <p>
            Have a question about our Privacy Policy, found a quiz typo, want to request removal of a nickname
            from the leaderboard, or want to suggest a new game?
          </p>
          <div className="contact-box">
            <p><strong>App Name:</strong> BrainPlay Hub (पढ़ो और खेलो)</p>
            <p><strong>Category:</strong> Kids Educational &amp; Family Multiplayer Games</p>
            <p>
              <strong>Support Email:</strong>{' '}
              <a href="mailto:vk425495@gmail.com">vk425495@gmail.com</a>
            </p>
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', marginTop: 8 }}>
              Parents, teachers, and players can reach out here for quiz corrections, privacy questions,
              or leaderboard nickname removal requests.
            </p>
          </div>
        </article>
      )}
    </div>
  );
}
