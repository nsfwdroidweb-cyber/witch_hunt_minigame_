import "./witch-hunt.css";

import { CLIENT_VERSION } from "@witch-hunt/shared";
import { context, requestExpandedMode } from "@devvit/web/client";
import { renderApp } from "./bootstrap-dom.js";

function Splash() {
  const user = context.username ?? "pilgrim";
  return (
    <div className="shell pixel-text">
      <div className="plaque">
        <h1 className="title">WITCH HUNT</h1>
      </div>
      <p className="muted">Eight pilgrims. One circle. Reddit Devvit shell.</p>
      <p className="muted">Hello, {user}</p>
      <button
        type="button"
        className="kit-btn kit-btn--gold"
        onClick={(e) => requestExpandedMode(e.nativeEvent, "game")}
      >
        Enter the circle
      </button>
      <p className="intro-version-code" aria-label="Game version">
        v{CLIENT_VERSION}
      </p>
    </div>
  );
}

const shell = document.getElementById("app-mount");
if (shell) {
  renderApp(shell, <Splash />);
}