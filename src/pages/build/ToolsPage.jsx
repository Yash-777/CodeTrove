import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../data/topics/index.js';
import '../content/ContentPages.css';

const ONLINE_TOOLS = [
  {
    name: 'RustPad',
    description: 'A lightweight, real-time collaborative editor for sharing notes and code through a document link.',
    url: import.meta.env.VITE_RUSTPAD_URL || 'https://rustpad.io/',
    sourceUrl: 'https://github.com/ekzhang/rustpad',
    sourceLabel: 'MIT-licensed source',
    selfHosting: {
      summary: 'Self-host RustPad for private or persistent work',
      intro: 'CodeTrove does not run the Rust WebSocket server or deploy a RustPad backend. If you control a server, RustPad publishes an MIT-licensed Docker image:',
      command: `docker pull ekzhang/rustpad
docker run --rm -p 3030:3030 \\
  -e EXPIRY_DAYS=7 \\
  -e SQLITE_URI=sqlite:///data/rustpad.db \\
  -v rustpad-data:/data \\
  ekzhang/rustpad`,
      deploymentNote: 'Put it behind HTTPS on your own domain or a platform such as Fly.io, Render, or a VM. HTTPS is important because collaboration uses WebSockets. Mount persistent storage when using SQLITE_URI; otherwise documents are held in memory and can disappear after expiry or a restart.',
      configurationUrl: 'https://github.com/ekzhang/rustpad#configuration',
    },
  },
];

export default function ToolsPage() {
  return (
    <div className="content-page">
      <h1>Tools</h1>
      <p style={{ color: 'var(--color-muted)' }}>
        Formatters, validators, and encode/decode utilities, grouped by language.
        Built-in tools open inside CodeTrove; external tools open in a new tab.
      </p>

      {CATEGORIES.filter((category) => category.key !== 'json' && category.tools.length > 0).map((category) => (
        <div key={category.key} style={{ marginTop: '1.8rem' }}>
          <h2 className="content-page__subheading" style={{ color: category.color, marginTop: 0 }}>
            {category.label}
          </h2>
          <ul className="tool-list">
            {category.tools.map((tool) => (
              <li key={tool.name} className="tool-list__item">
                <div>
                  <strong>{tool.name}</strong>
                  <p>{tool.description}</p>
                </div>
                {tool.internalTool && tool.externalUrl ? (
                  <span className="tool-list__actions">
                    <Link to={`/build/tools/${tool.internalTool}`} className="tool-list__link">
                      Open in app <span className="tool-list__badge tool-list__badge--soon">internal</span>
                    </Link>
                    <a href={tool.externalUrl} target="_blank" rel="noopener noreferrer" className="tool-list__link">
                      Open ↗ <span className="tool-list__badge">new tab</span>
                    </a>
                  </span>
                ) : tool.externalUrl ? (
                  <a href={tool.externalUrl} target="_blank" rel="noopener noreferrer" className="tool-list__link">
                    Open ↗ <span className="tool-list__badge">new tab</span>
                  </a>
                ) : tool.internalTool ? (
                  <Link to={`/build/tools/${tool.internalTool}`} className="tool-list__link">
                    Open <span className="tool-list__badge tool-list__badge--soon">tool</span>
                  </Link>
                ) : (
                  <span className="tool-list__badge tool-list__badge--soon">coming soon</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}

      <section className="online-tools" aria-labelledby="online-tools-heading">
        <div className="online-tools__heading">
          <div>
            <p className="content-page__kicker">EXTERNAL SERVICES</p>
            <h2 id="online-tools-heading" className="content-page__subheading">Online Tools</h2>
          </div>
          <span className="tool-list__badge">opens in a new tab</span>
        </div>
        <div className="online-tools__notice" role="note">
          <strong>Use external tools carefully.</strong>
          <span>Anyone with a document link may be able to access its contents. Do not paste passwords, tokens, customer data, or private code. Online documents are not permanent storage.</span>
        </div>
        <ul className="tool-list online-tools__list">
          {ONLINE_TOOLS.map((tool) => (
            <li key={tool.name} className="tool-list__item online-tools__card">
              <div>
                <strong>{tool.name}</strong>
                <p>{tool.description}</p>
                <a href={tool.sourceUrl} target="_blank" rel="noopener noreferrer" className="online-tools__source">{tool.sourceLabel}</a>
              </div>
              <a href={tool.url} target="_blank" rel="noopener noreferrer" className="tool-list__link online-tools__open">Open {tool.name} <span className="tool-list__badge">new tab ↗</span></a>
              {tool.selfHosting && (
                <div className="online-tools__divider">
                  <details className="online-tools__hosting">
                    <summary>{tool.selfHosting.summary}</summary>
                    <p>{tool.selfHosting.intro}</p>
                    <pre><code>{tool.selfHosting.command}</code></pre>
                    <p>{tool.selfHosting.deploymentNote}</p>
                    <a href={tool.selfHosting.configurationUrl} target="_blank" rel="noopener noreferrer" className="tool-list__link">Read RustPad configuration ↗</a>
                  </details>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
