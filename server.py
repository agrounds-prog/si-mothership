from __future__ import annotations

import asyncio
import base64
import copy
import io
import gzip
import json
import re
import secrets
import os
import hmac
import hashlib
import socket
import sqlite3
import sys
import time
import webbrowser
from pathlib import Path
from typing import Optional
from urllib.parse import urlsplit

from aiohttp import WSMsgType, web
import si_plus_video_server
import qrcode

from cosmic_cards_server import apply_cosmic_action, redact_cosmic_state
from dominoes_server import apply_dominoes_action, redact_dominoes_state
from four_in_line_server import apply_four_in_line_action
from signal_sequence_server import apply_signal_sequence_action, redact_signal_sequence_state
from quick_poll_server import QuickPollService
import aac_plus_server

ROOT = Path(__file__).resolve().parent
INDEX_PATH = ROOT / "index.html"
# Asset fingerprint is tied to the deployed Quick Poll files, rather than
# a permanently fixed ?v=1. Browser caches and open shared-screen tabs
# receive the latest graphics when the page is reloaded after deployment.
QUICK_POLL_ASSET_VERSION = hashlib.sha256(
    (ROOT / "quick-poll.js").read_bytes()
    + (ROOT / "quick-poll.css").read_bytes()
).hexdigest()[:14]
# Cache-bust both SI+ assets after presentation-mode and editor updates.
SI_PLUS_ASSET_VERSION = hashlib.sha256(
    (ROOT / "si-plus-polish.js").read_bytes()
    + (ROOT / "si-plus-polish.css").read_bytes()
).hexdigest()[:14]
STUDENT_COMPANION_ASSET_VERSION = hashlib.sha256(
    (ROOT / "student-companion.js").read_bytes()
    + (ROOT / "student-companion.css").read_bytes()
).hexdigest()[:14]
TEACHER_UNIFIED_ASSET_VERSION = hashlib.sha256(
    (ROOT / "teacher-unified-controls.js").read_bytes()
    + (ROOT / "teacher-unified-controls.css").read_bytes()
).hexdigest()[:14]
CALCULATOR_DIR = ROOT / "scientific-calculator"
CALCULATOR_INDEX_GZ = CALCULATOR_DIR / "index.html.gz"
CALCULATOR_ENGINE_GZ = CALCULATOR_DIR / "engine.js.gz"
DATA_DIR = Path(os.getenv("MOTHERSHIP_DATA_DIR", str(ROOT))).expanduser().resolve()
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "mothership_data.sqlite3"
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8877"))
TEACHER_KEY = os.getenv("MOTHERSHIP_TEACHER_KEY", "5030").strip() or "5030"  # Configurable for isolated review deployments.
_EXPLICIT_PUBLIC_BASE_URL = os.getenv("PUBLIC_BASE_URL", "").strip().rstrip("/")
_RAILWAY_PUBLIC_DOMAIN = os.getenv("RAILWAY_PUBLIC_DOMAIN", "").strip().strip("/")
PUBLIC_BASE_URL = _EXPLICIT_PUBLIC_BASE_URL or (f"https://{_RAILWAY_PUBLIC_DOMAIN}" if _RAILWAY_PUBLIC_DOMAIN else "")
NO_BROWSER = os.getenv("MOTHERSHIP_NO_BROWSER", "").strip().lower() in {"1", "true", "yes", "on"}
JOIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
APP_VERSION = "56.8.1"

CONTROL_ART_CENTERING_STYLE = r"""
<style id="v56-8-2-runtime-art-centering">
/* Production hotfix: center the illustrated subject, not only its sprite cell. */

/* The old laptop breakpoint was dropping End Session onto a second row around 1440px.
   The current compact launcher set fits on one row, so keep all controls aligned. */
@media (min-width:1181px) and (max-width:1450px){
  #teacher .single-mission-bar{
    grid-template-columns:auto minmax(0,1fr) auto!important;
  }
  #teacher .single-mission-danger{
    grid-column:auto!important;
    align-self:center!important;
    justify-content:center!important;
    padding:0 0 0 10px!important;
    border-top:0!important;
    border-left:1px solid #203744!important;
  }
}

/* Keep the nine-launcher cluster geometrically centered, then correct the tiny optical bias. */
#teacher .home-app-grid{
  width:max-content!important;
  max-width:100%!important;
  margin-left:auto!important;
  margin-right:auto!important;
  padding-left:0!important;
  padding-right:0!important;
  transform:translateX(-2px)!important;
}

/* Classroom controls: paint the sprite on a larger inner layer so each subject can be
   optically centered without moving the hardware tile or its label. */
#teacher .single-mission-controls .control .ico.v562-art,
#teacher .v562-end-btn .v562-art{
  background-image:none!important;
  background-color:var(--art-deep,#071722)!important;
  position:relative!important;
  overflow:hidden!important;
  isolation:isolate!important;
}
#teacher .single-mission-controls .control .ico.v562-art:before,
#teacher .v562-end-btn .v562-art:before{
  content:""!important;
  position:absolute!important;
  z-index:0!important;
  left:50%!important;
  top:50%!important;
  width:82px!important;
  height:82px!important;
  transform:translate(calc(-50% + var(--v5682-x,0px)),calc(-50% + var(--v5682-y,0px)))!important;
  border:0!important;
  border-radius:14px!important;
  background-color:transparent!important;
  background-image:var(--v562-sprite)!important;
  background-repeat:no-repeat!important;
  background-size:500% 400%!important;
  background-position:var(--v5682-bg-x,0%) var(--v5682-bg-y,0%)!important;
  box-shadow:none!important;
  mix-blend-mode:normal!important;
  opacity:1!important;
  pointer-events:none!important;
}
#teacher .single-mission-controls .control .ico.v562-art:after{
  z-index:3!important;
}
#teacher .v562-control-lobby{--v5682-bg-x:0%;--v5682-bg-y:0%;--v5682-x:-5px;--v5682-y:-4px}
#teacher .v562-control-activities{--v5682-bg-x:25%;--v5682-bg-y:0%;--v5682-x:-9px;--v5682-y:2px}
#teacher .v562-control-agenda{--v5682-bg-x:50%;--v5682-bg-y:0%;--v5682-x:-10px;--v5682-y:-5px}
#teacher .v562-control-ready{--v5682-bg-x:75%;--v5682-bg-y:0%;--v5682-x:-11px;--v5682-y:-3px}
#teacher .v562-control-hand{--v5682-bg-x:100%;--v5682-bg-y:0%;--v5682-x:-5px;--v5682-y:-8px}
#teacher .v562-control-buzz{--v5682-bg-x:0%;--v5682-bg-y:33.333%;--v5682-x:-11px;--v5682-y:0px}
#teacher .v562-control-help{--v5682-bg-x:25%;--v5682-bg-y:33.333%;--v5682-x:-8px;--v5682-y:-3px}
#teacher .v562-control-picture{--v5682-bg-x:50%;--v5682-bg-y:33.333%;--v5682-x:0px;--v5682-y:1px}
#teacher .v562-control-emotion{--v5682-bg-x:75%;--v5682-bg-y:33.333%;--v5682-x:-7px;--v5682-y:-1px}
#teacher .v562-control-understanding{--v5682-bg-x:100%;--v5682-bg-y:33.333%;--v5682-x:-10px;--v5682-y:-7px}

/* End Session needs a stronger crop because the source rocket sits far to the right. */
#teacher .v562-end-btn .v562-art:before{
  width:124px!important;
  height:124px!important;
  transform:translate(calc(-50% - 32px),calc(-50% - 7px))!important;
  background-position:0% 66.667%!important;
  border-radius:18px!important;
}
#teacher .v562-end-btn .v562-art:after{
  content:""!important;
  position:absolute!important;
  inset:4px!important;
  z-index:4!important;
  border:1px solid rgba(255,116,151,.32)!important;
  border-radius:12px!important;
  background:linear-gradient(145deg,rgba(255,255,255,.08),transparent 42%)!important;
  box-shadow:inset 0 0 12px rgba(255,83,130,.08)!important;
  pointer-events:none!important;
}


/* v56.8.4 authoritative control renderer.
   Older release layers still exist in the handoff for compatibility, but this final layer
   owns the visible Classroom launcher geometry and removes the legacy glyph overlay. */
#teacher .single-mission-controls{
  gap:6px!important;
  align-items:flex-start!important;
}

/* All standard Classroom controls use one simple vertical stack: 60px art + 6px gap + 16px label. */
#teacher .single-mission-controls .control{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:82px!important;
  min-height:82px!important;
  max-height:82px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:6px!important;
  border:0!important;
  outline:0!important;
  border-radius:0!important;
  background:transparent!important;
  box-shadow:none!important;
  overflow:visible!important;
}

/* Show only the illustrated sprite. The old centered symbol in :after was literally being
   painted on top of the artwork, making the new art look like the old icon system. */
#teacher .single-mission-controls .control .ico.v562-art{
  width:60px!important;
  height:60px!important;
  min-width:60px!important;
  min-height:60px!important;
  flex:0 0 60px!important;
  margin:0!important;
  padding:0!important;
  align-self:center!important;
}
#teacher .single-mission-controls .control .ico.v562-art:after{
  content:""!important;
  display:none!important;
}
#teacher .single-mission-controls .control .copy{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:16px!important;
  min-height:16px!important;
  max-height:16px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:1px!important;
  overflow:visible!important;
}
#teacher .single-mission-controls .control b{
  width:72px!important;
  max-width:72px!important;
  margin:0!important;
  font-size:7px!important;
  line-height:1.05!important;
  text-align:center!important;
}
#teacher .single-mission-controls .control small{
  width:72px!important;
  max-width:72px!important;
  margin:0!important;
  font-size:5.2px!important;
  line-height:1!important;
  text-align:center!important;
}

/* End Session is the same module size and the same 60px artwork size.
   Only its danger palette distinguishes it from the other launchers. */
#teacher .single-mission-danger{
  width:82px!important;
  min-width:82px!important;
  max-width:82px!important;
  height:82px!important;
  min-height:82px!important;
  max-height:82px!important;
  margin:0!important;
  padding:0 0 0 10px!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  align-self:flex-start!important;
}
#teacher .v562-end-btn{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:82px!important;
  min-height:82px!important;
  max-height:82px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:6px!important;
  border:0!important;
  outline:0!important;
  border-radius:0!important;
  background:transparent!important;
  box-shadow:none!important;
  overflow:visible!important;
}
#teacher .v562-end-btn .v562-art{
  width:60px!important;
  height:60px!important;
  min-width:60px!important;
  min-height:60px!important;
  flex:0 0 60px!important;
  margin:0!important;
  padding:0!important;
  align-self:center!important;
  border:1px solid #8c3853!important;
  border-radius:16px!important;
  background-color:#1b0710!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.10),
    0 4px 0 #1c0710,
    0 9px 17px rgba(0,0,0,.30),
    0 0 18px rgba(255,83,130,.20)!important;
}
#teacher .v562-end-btn>span:last-child{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:16px!important;
  min-height:16px!important;
  max-height:16px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  color:#ff9ab3!important;
  font-size:7px!important;
  font-weight:900!important;
  line-height:1.05!important;
  text-align:center!important;
  white-space:nowrap!important;
}

/* Keep hover motion on the artwork only, never on the module footprint. */
#teacher .single-mission-controls .control:hover{
  transform:none!important;
}
#teacher .single-mission-controls .control:hover .ico.v562-art{
  transform:translateY(-2px)!important;
}
#teacher .v562-end-btn:hover{
  transform:none!important;
}
#teacher .v562-end-btn:hover .v562-art{
  transform:translateY(-2px)!important;
}

/* Activity launchers: center the illustrated subject inside each 66px hardware frame. */
#teacher .app-shortcut-icon{
  position:relative!important;
  overflow:hidden!important;
}
#teacher .app-shortcut-icon>.v562-art{
  position:absolute!important;
  z-index:0!important;
  left:50%!important;
  top:50%!important;
  width:88px!important;
  height:88px!important;
  margin:0!important;
  transform:translate(calc(-50% + var(--v5682-app-x,0px)),calc(-50% + var(--v5682-app-y,0px)))!important;
  border-radius:15px!important;
  background-size:500% 400%!important;
  transform-origin:50% 50%!important;
}
#teacher .app-shortcut:hover .app-shortcut-icon>.v562-art{
  transform:translate(calc(-50% + var(--v5682-app-x,0px)),calc(-50% + var(--v5682-app-y,0px)))!important;
}
#teacher .v562-app-si-plus{--v5682-app-x:2px;--v5682-app-y:6px}
#teacher .v562-app-crew-survey{--v5682-app-x:-11px;--v5682-app-y:-9px}
#teacher .v562-app-bingo{--v5682-app-x:-3px;--v5682-app-y:-5px}
#teacher .v562-app-board{--v5682-app-x:-2px;--v5682-app-y:-3px}
#teacher .v562-app-match{--v5682-app-x:1px;--v5682-app-y:-7px}
#teacher .v562-app-pixel-reveal{--v5682-app-x:-2px;--v5682-app-y:-6px}
#teacher .v562-app-sketch-signal{--v5682-app-x:2px;--v5682-app-y:-8px}
#teacher .v562-app-starwheel{--v5682-app-x:5px;--v5682-app-y:7px}
#teacher .v562-app-scientific-calculator{--v5682-app-x:4px;--v5682-app-y:3px}

/* v56.8.5: remove legacy visible layers that sit behind/in front of the real art. */
#teacher .single-mission-controls .control .ico:after{
  content:none!important;
  display:none!important;
}
#teacher .v562-end-btn:before,
#teacher .v562-end-btn:after,
#teacher .single-mission-danger:before,
#teacher .single-mission-danger:after{
  content:none!important;
  display:none!important;
  background:none!important;
  box-shadow:none!important;
}

/* v56.8.6 direct illustrated control art.
   The previous runtime layer accidentally hid the actual sprite with background-image:none
   and tried to redraw it through :before. That left the legacy glyph look in place.
   Render the real sprite directly on the control tile and remove both pseudo overlays. */
#teacher .single-mission-controls .control .ico.v562-art,
#teacher .v562-end-btn .v562-art{
  background-image:var(--v562-sprite)!important;
  background-repeat:no-repeat!important;
  background-size:500% 400%!important;
  opacity:1!important;
  filter:saturate(1.18) brightness(1.10) contrast(1.04)!important;
}
#teacher .single-mission-controls .control .ico.v562-art:before,
#teacher .single-mission-controls .control .ico.v562-art:after,
#teacher .v562-end-btn .v562-art:before,
#teacher .v562-end-btn .v562-art:after{
  content:none!important;
  display:none!important;
  opacity:0!important;
  background:none!important;
  border:0!important;
  box-shadow:none!important;
}
#teacher .single-mission-controls .control .ico.v562-art{
  width:60px!important;
  height:60px!important;
  min-width:60px!important;
  min-height:60px!important;
  flex:0 0 60px!important;
  padding:0!important;
}
#teacher .v562-end-btn .v562-art{
  width:60px!important;
  height:60px!important;
  min-width:60px!important;
  min-height:60px!important;
  flex:0 0 60px!important;
  padding:0!important;
}

/* v56.8.7 floating tile deck.
   The illustrated art is now the button. There is no larger hardware box for the
   artwork to look off-center inside. Detail moves to the console surface behind it. */
#teacher .single-mission-bar{
  position:relative!important;
  overflow:hidden!important;
  background:
    radial-gradient(circle at 19% 20%,rgba(67,224,255,.12) 0 1px,transparent 2px),
    radial-gradient(circle at 72% 30%,rgba(128,110,255,.13) 0 1px,transparent 2px),
    radial-gradient(circle at 88% 72%,rgba(255,107,181,.08) 0 1px,transparent 2px),
    linear-gradient(90deg,rgba(25,130,158,.08),transparent 20%,transparent 80%,rgba(114,73,164,.08)),
    repeating-linear-gradient(0deg,rgba(129,224,244,.022) 0 1px,transparent 1px 5px),
    linear-gradient(180deg,#081b27 0%,#06151f 56%,#05121b 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(122,230,255,.12),
    inset 0 -1px 0 rgba(36,110,138,.26),
    inset 0 0 38px rgba(0,0,0,.32)!important;
}
#teacher .single-mission-bar:before{
  content:""!important;
  position:absolute!important;
  inset:8px 12px!important;
  pointer-events:none!important;
  border:1px solid rgba(80,190,220,.09)!important;
  border-radius:14px!important;
  background:
    linear-gradient(90deg,transparent 0 7%,rgba(72,221,255,.08) 7.1% 7.35%,transparent 7.5% 93%,rgba(147,100,255,.07) 93.1% 93.35%,transparent 93.5%),
    linear-gradient(180deg,rgba(255,255,255,.018),transparent 28%,transparent 72%,rgba(38,183,221,.018))!important;
}
#teacher .single-mission-bar:after{
  content:""!important;
  position:absolute!important;
  left:250px!important;
  right:95px!important;
  bottom:10px!important;
  height:2px!important;
  pointer-events:none!important;
  background:linear-gradient(90deg,transparent,#46d8f1 18%,#7556f0 50%,#46d8f1 82%,transparent)!important;
  opacity:.16!important;
  box-shadow:0 -28px 30px rgba(62,211,238,.06)!important;
}

#teacher .single-mission-controls{
  position:relative!important;
  z-index:2!important;
  gap:10px!important;
  padding:7px 10px 5px!important;
  align-items:flex-start!important;
}
#teacher .single-mission-controls .control{
  width:66px!important;
  min-width:66px!important;
  max-width:66px!important;
  height:80px!important;
  min-height:80px!important;
  max-height:80px!important;
  padding:0!important;
  margin:0!important;
  gap:5px!important;
  background:transparent!important;
  border:0!important;
  box-shadow:none!important;
  overflow:visible!important;
}
#teacher .single-mission-controls .control .ico.v562-art{
  width:58px!important;
  height:58px!important;
  min-width:58px!important;
  min-height:58px!important;
  flex:0 0 58px!important;
  margin:0 auto!important;
  border:1px solid color-mix(in srgb,var(--art-accent,#42dff5) 74%,#dffcff 26%)!important;
  border-radius:15px!important;
  background-color:#081a24!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.18),
    inset 0 -10px 20px rgba(0,0,0,.12),
    0 3px 0 rgba(1,8,13,.82),
    0 10px 18px rgba(0,0,0,.30),
    0 0 13px color-mix(in srgb,var(--art-accent,#42dff5) 24%,transparent)!important;
  transform:none!important;
  transition:transform .15s ease,filter .15s ease,box-shadow .15s ease!important;
}
#teacher .single-mission-controls .control:hover .ico.v562-art{
  transform:translateY(-3px) scale(1.035)!important;
  filter:saturate(1.22) brightness(1.13) contrast(1.05)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.22),
    inset 0 -10px 20px rgba(0,0,0,.10),
    0 4px 0 rgba(1,8,13,.78),
    0 13px 22px rgba(0,0,0,.34),
    0 0 20px color-mix(in srgb,var(--art-accent,#42dff5) 38%,transparent)!important;
}
#teacher .single-mission-controls .control.active .ico.v562-art,
#teacher .single-mission-controls .control.enabled .ico.v562-art{
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.24),
    0 3px 0 rgba(1,8,13,.82),
    0 10px 18px rgba(0,0,0,.28),
    0 0 23px color-mix(in srgb,var(--art-accent,#42dff5) 48%,transparent)!important;
}
#teacher .single-mission-controls .control .copy{
  width:66px!important;
  min-width:66px!important;
  max-width:66px!important;
  height:17px!important;
  min-height:17px!important;
  max-height:17px!important;
  margin:0!important;
  padding:0!important;
}
#teacher .single-mission-controls .control b{
  width:66px!important;
  max-width:66px!important;
  color:#d9edf3!important;
  text-shadow:0 1px 6px rgba(78,213,245,.18)!important;
}
#teacher .single-mission-controls .control small{
  width:66px!important;
  max-width:66px!important;
  color:#708d99!important;
}

/* End Session floats like every other tile; danger styling is only the palette. */
#teacher .single-mission-danger{
  position:relative!important;
  z-index:2!important;
  width:78px!important;
  min-width:78px!important;
  max-width:78px!important;
  height:80px!important;
  min-height:80px!important;
  max-height:80px!important;
  padding:7px 0 0 10px!important;
  margin:0!important;
  border-left:1px solid rgba(107,161,180,.20)!important;
  background:transparent!important;
  box-shadow:none!important;
}
#teacher .v562-end-btn{
  width:66px!important;
  min-width:66px!important;
  max-width:66px!important;
  height:80px!important;
  min-height:80px!important;
  max-height:80px!important;
  gap:5px!important;
  padding:0!important;
  margin:0!important;
  background:transparent!important;
  border:0!important;
  box-shadow:none!important;
  overflow:visible!important;
}
#teacher .v562-end-btn .v562-art{
  width:58px!important;
  height:58px!important;
  min-width:58px!important;
  min-height:58px!important;
  flex:0 0 58px!important;
  margin:0 auto!important;
  border:1px solid #ff5d91!important;
  border-radius:15px!important;
  background-color:#190711!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.16),
    0 3px 0 #260812,
    0 10px 18px rgba(0,0,0,.31),
    0 0 15px rgba(255,62,126,.30)!important;
  transform:none!important;
  transition:transform .15s ease,filter .15s ease,box-shadow .15s ease!important;
}
#teacher .v562-end-btn:hover .v562-art{
  transform:translateY(-3px) scale(1.035)!important;
  filter:saturate(1.18) brightness(1.10)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.20),
    0 4px 0 #260812,
    0 13px 22px rgba(0,0,0,.34),
    0 0 24px rgba(255,62,126,.43)!important;
}
#teacher .v562-end-btn>span:last-child{
  width:66px!important;
  max-width:66px!important;
  color:#ff9eb9!important;
  text-shadow:0 1px 7px rgba(255,63,125,.24)!important;
}

/* Activity Shortcuts use the same floating-object language and a richer deck surface. */
#teacher .activity-shortcuts,
#teacher .home-apps,
#teacher .activity-shortcut-panel{
  background:
    radial-gradient(circle at 9% 27%,rgba(58,214,243,.07) 0 1px,transparent 2px),
    radial-gradient(circle at 84% 22%,rgba(145,93,250,.07) 0 1px,transparent 2px),
    repeating-linear-gradient(0deg,rgba(83,198,225,.017) 0 1px,transparent 1px 6px),
    linear-gradient(180deg,rgba(7,28,40,.96),rgba(4,19,28,.98))!important;
  box-shadow:
    inset 0 1px 0 rgba(117,224,248,.10),
    inset 0 0 42px rgba(0,0,0,.28)!important;
}
#teacher .app-shortcut{
  background:transparent!important;
  border:0!important;
  box-shadow:none!important;
}
#teacher .app-shortcut-icon{
  border-radius:16px!important;
  box-shadow:
    0 3px 0 rgba(1,8,13,.84),
    0 10px 20px rgba(0,0,0,.32),
    0 0 15px rgba(57,210,238,.13)!important;
  transition:transform .15s ease,box-shadow .15s ease!important;
}
#teacher .app-shortcut:hover .app-shortcut-icon{
  transform:translateY(-3px)!important;
  box-shadow:
    0 4px 0 rgba(1,8,13,.80),
    0 14px 24px rgba(0,0,0,.35),
    0 0 22px rgba(82,223,249,.22)!important;
}

/* v56.8.8 exact sprite-cell alignment.
   The source sprite is a 5 x 4 sheet of exact 64 x 64 cells. Previous 58/88px
   reframing introduced artificial top/left bias. Render every tile 1:1. */
#teacher .app-shortcut{
  width:84px!important;
  min-width:84px!important;
  max-width:84px!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:6px!important;
}
#teacher .app-shortcut-icon{
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  margin:0 auto!important;
  padding:0!important;
  position:relative!important;
  overflow:visible!important;
  background:transparent!important;
  border:0!important;
  border-radius:12px!important;
}
#teacher .app-shortcut-icon>.v562-art{
  position:absolute!important;
  inset:0!important;
  left:0!important;
  top:0!important;
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  margin:0!important;
  padding:0!important;
  transform:none!important;
  background-size:500% 400%!important;
  border:0!important;
  border-radius:12px!important;
  box-shadow:none!important;
}
#teacher .app-shortcut:hover .app-shortcut-icon>.v562-art{
  transform:none!important;
}
#teacher .v562-app-si-plus,
#teacher .v562-app-crew-survey,
#teacher .v562-app-bingo,
#teacher .v562-app-board,
#teacher .v562-app-match,
#teacher .v562-app-pixel-reveal,
#teacher .v562-app-sketch-signal,
#teacher .v562-app-starwheel,
#teacher .v562-app-scientific-calculator{
  --v5682-app-x:0px!important;
  --v5682-app-y:0px!important;
}

/* Classroom tiles use the same exact 64px source-cell geometry. */
#teacher .single-mission-controls .control{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:86px!important;
  min-height:86px!important;
  max-height:86px!important;
  gap:5px!important;
}
#teacher .single-mission-controls .control .ico.v562-art{
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  flex:0 0 64px!important;
  margin:0 auto!important;
  padding:0!important;
  border:0!important;
  border-radius:12px!important;
  background-size:500% 400%!important;
  box-shadow:
    0 3px 0 rgba(1,8,13,.78),
    0 9px 18px rgba(0,0,0,.28),
    0 0 13px color-mix(in srgb,var(--art-accent,#42dff5) 18%,transparent)!important;
  transform:none!important;
}

/* Override the older, more-specific End Session rule instead of fighting it from a
   weaker selector. The wrapper is fully transparent; only the 64px rocket tile remains. */
#teacher .single-mission-danger{
  width:82px!important;
  min-width:82px!important;
  max-width:82px!important;
  height:86px!important;
  min-height:86px!important;
  max-height:86px!important;
  padding:0 0 0 10px!important;
  margin:0!important;
  align-items:flex-start!important;
  background:transparent!important;
  border-top:0!important;
  border-right:0!important;
  border-bottom:0!important;
  box-shadow:none!important;
}
#teacher .single-mission-danger .end-btn.v562-end-btn{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:86px!important;
  min-height:86px!important;
  max-height:86px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:5px!important;
  border:0!important;
  border-radius:0!important;
  background:transparent!important;
  box-shadow:none!important;
  overflow:visible!important;
}
#teacher .single-mission-danger .end-btn.v562-end-btn>.v562-art.v562-control-end{
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  flex:0 0 64px!important;
  margin:0 auto!important;
  padding:0!important;
  background-image:var(--v562-sprite)!important;
  background-position:0% 66.667%!important;
  background-size:500% 400%!important;
  background-repeat:no-repeat!important;
  border:1px solid #ff5d91!important;
  border-radius:12px!important;
  box-shadow:
    0 3px 0 #260812,
    0 9px 18px rgba(0,0,0,.30),
    0 0 16px rgba(255,62,126,.28)!important;
  transform:none!important;
}
#teacher .single-mission-danger .end-btn.v562-end-btn>span:last-child{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:17px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  background:transparent!important;
  border:0!important;
  box-shadow:none!important;
  color:#ff9eb9!important;
  font-size:7px!important;
  font-weight:900!important;
  line-height:1.05!important;
  white-space:nowrap!important;
}
</style>
"""

CONTROL_ART_REPAIR_SCRIPT = r"""
<script id="v56-8-5-control-art-repair">
(function(){
  const RULES = [
    ["picture prompt","v562-control-picture"],
    ["ready check","v562-control-ready"],
    ["raise hand","v562-control-hand"],
    ["ask for help","v562-control-help"],
    ["understanding","v562-control-understanding"],
    ["activities","v562-control-activities"],
    ["agenda","v562-control-agenda"],
    ["emotion","v562-control-emotion"],
    ["lobby","v562-control-lobby"],
    ["buzz","v562-control-buzz"]
  ];

  function descriptor(el){
    const attrs = Array.from(el.attributes || []).map(a => a.name + "=" + a.value).join(" ");
    return (attrs + " " + (el.textContent || "")).toLowerCase().replace(/\s+/g," ");
  }

  function repair(){
    document.querySelectorAll("#teacher .single-mission-controls .control").forEach((control) => {
      const desc = descriptor(control);
      const rule = RULES.find(([needle]) => desc.includes(needle));
      if(!rule) return;
      const cls = rule[1];
      control.classList.add(cls);
      const ico = control.querySelector(".ico");
      if(!ico) return;
      ico.classList.add("v562-art", cls);
      if((ico.textContent || "").trim()) ico.textContent = "";
      ico.setAttribute("aria-hidden","true");
    });

    const end = document.querySelector("#teacher #endBtn, #teacher .v562-end-btn");
    if(end){
      end.classList.add("v562-end-btn");
      const danger = end.closest(".single-mission-danger");
      if(danger) danger.classList.add("v5685-danger-clean");
      const art = end.querySelector(".v562-art, .ico");
      if(art){
        art.classList.add("v562-art");
        if((art.textContent || "").trim()) art.textContent = "";
        art.setAttribute("aria-hidden","true");
      }
    }
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", repair, {once:true});
  }else{
    repair();
  }
  setTimeout(repair,250);
  setTimeout(repair,1000);
})();
</script>
"""

CONTROL_TILE_HARD_RESET = r"""
<style id="v56-8-9-tile-hard-reset">
#teacher .app-shortcut-icon:before,
#teacher .app-shortcut-icon:after,
#teacher .app-shortcut-icon>.v562-art:before,
#teacher .app-shortcut-icon>.v562-art:after,
#teacher .single-mission-controls .control .ico:before,
#teacher .single-mission-controls .control .ico:after,
#teacher .single-mission-danger:before,
#teacher .single-mission-danger:after,
#teacher #endBtn:before,
#teacher #endBtn:after,
#teacher #endBtn .v562-art:before,
#teacher #endBtn .v562-art:after{
  content:none!important;
  display:none!important;
  background:none!important;
  border:0!important;
  box-shadow:none!important;
}
</style>
<script id="v56-8-9-tile-hard-reset-script">
(function(){
  const CELL=68, CROP=2, SHEET_W=340, SHEET_H=272;
  const cells={
    "v562-control-lobby":[0,0],
    "v562-control-activities":[1,0],
    "v562-control-agenda":[2,0],
    "v562-control-ready":[3,0],
    "v562-control-hand":[4,0],
    "v562-control-buzz":[0,1],
    "v562-control-help":[1,1],
    "v562-control-picture":[2,1],
    "v562-control-emotion":[3,1],
    "v562-control-understanding":[4,1],
    "v562-app-si-plus":[1,2],
    "v562-app-crew-survey":[2,2],
    "v562-app-bingo":[3,2],
    "v562-app-board":[4,2],
    "v562-app-match":[0,3],
    "v562-app-pixel-reveal":[1,3],
    "v562-app-sketch-signal":[2,3],
    "v562-app-starwheel":[3,3],
    "v562-app-scientific-calculator":[4,3]
  };

  function imp(el,props){
    if(!el) return;
    for(const entry of Object.entries(props)) el.style.setProperty(entry[0],entry[1],"important");
  }
  function pos(c,r){
    return (-(c*CELL+CROP))+"px "+(-(r*CELL+CROP))+"px";
  }
  function spriteTile(el,c,r,extra){
    if(!el) return;
    if((el.textContent||"").trim()) el.textContent="";
    imp(el,Object.assign({
      "width":"64px","height":"64px",
      "min-width":"64px","min-height":"64px",
      "max-width":"64px","max-height":"64px",
      "flex":"0 0 64px",
      "margin":"0 auto","padding":"0",
      "background-image":"var(--v562-sprite)",
      "background-repeat":"no-repeat",
      "background-size":SHEET_W+"px "+SHEET_H+"px",
      "background-position":pos(c,r),
      "background-color":"transparent",
      "border-radius":"12px",
      "transform":"none",
      "filter":"saturate(1.14) brightness(1.08) contrast(1.03)",
      "box-sizing":"border-box"
    },extra||{}));
  }

  function repairShortcuts(){
    document.querySelectorAll("#teacher .app-shortcut").forEach(function(app){
      imp(app,{
        "display":"flex","flex-direction":"column","align-items":"center",
        "justify-content":"flex-start","background":"transparent",
        "border":"0","box-shadow":"none"
      });
      const wrap=app.querySelector(".app-shortcut-icon");
      const art=wrap && wrap.querySelector(".v562-art");
      if(!wrap||!art) return;
      imp(wrap,{
        "width":"64px","height":"64px",
        "min-width":"64px","min-height":"64px",
        "max-width":"64px","max-height":"64px",
        "margin":"0 auto","padding":"0",
        "position":"relative","overflow":"hidden",
        "background":"transparent","border":"0",
        "border-radius":"12px","box-shadow":"none"
      });
      const hit=Object.entries(cells).find(function(entry){return art.classList.contains(entry[0]);});
      if(hit) spriteTile(art,hit[1][0],hit[1][1],{
        "position":"absolute","left":"0","top":"0"
      });
    });
  }

  function repairClassroom(){
    document.querySelectorAll("#teacher .single-mission-controls .control").forEach(function(control){
      imp(control,{
        "background":"transparent","border":"0","box-shadow":"none",
        "padding":"0","overflow":"visible"
      });
      const art=control.querySelector(".ico");
      if(!art) return;
      const hit=Object.entries(cells).find(function(entry){return art.classList.contains(entry[0]);});
      if(hit) spriteTile(art,hit[1][0],hit[1][1],{
        "border":"0","box-shadow":"0 3px 0 rgba(1,8,13,.75),0 8px 16px rgba(0,0,0,.26)"
      });
    });
  }

  function repairEnd(){
    const danger=document.querySelector("#teacher .single-mission-danger");
    const end=document.querySelector("#teacher #endBtn");
    if(danger) imp(danger,{
      "width":"82px","min-width":"82px","max-width":"82px",
      "height":"86px","min-height":"86px","max-height":"86px",
      "margin":"0","padding":"0 0 0 10px",
      "display":"flex","align-items":"flex-start","justify-content":"center",
      "background":"transparent","border":"0","border-left":"1px solid rgba(107,161,180,.20)",
      "box-shadow":"none","overflow":"visible"
    });
    if(!end) return;
    imp(end,{
      "width":"72px","min-width":"72px","max-width":"72px",
      "height":"86px","min-height":"86px","max-height":"86px",
      "margin":"0","padding":"0",
      "display":"flex","flex-direction":"column",
      "align-items":"center","justify-content":"flex-start","gap":"5px",
      "background":"transparent","border":"0","border-radius":"0",
      "box-shadow":"none","overflow":"visible"
    });
    const art=end.querySelector(".v562-art,.ico");
    if(art){
      spriteTile(art,1,2,{
        "border":"1px solid #ff5d91",
        "box-shadow":"0 3px 0 #260812,0 9px 18px rgba(0,0,0,.30),0 0 16px rgba(255,62,126,.30)"
      });
    }
    const label=end.querySelector("span:last-child");
    imp(label,{
      "width":"72px","height":"17px","margin":"0","padding":"0",
      "display":"flex","align-items":"flex-start","justify-content":"center",
      "background":"transparent","border":"0","box-shadow":"none",
      "color":"#ff9eb9","font-size":"7px","font-weight":"900",
      "line-height":"1.05","white-space":"nowrap"
    });
  }

  function repair(){
    repairShortcuts();
    repairClassroom();
    repairEnd();
  }
  function boot(){
    repair();
    const root=document.querySelector("#teacher");
    if(root && !root.__v5689Observer){
      const obs=new MutationObserver(function(){requestAnimationFrame(repair);});
      obs.observe(root,{childList:true,subtree:true});
      root.__v5689Observer=obs;
    }
    setTimeout(repair,200);
    setTimeout(repair,800);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();
</script>
"""

CONTROL_END_INLINE_FIX = r"""
<style id="v56-9-0-end-inline-fix">
/* End Session is a normal Classroom control now. No special right-hand module. */
#teacher #endBtn.v5690-end-inline{
  --art-accent:#ff5d91;
  --art-deep:#1b0710;
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:86px!important;
  min-height:86px!important;
  max-height:86px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:5px!important;
  background:transparent!important;
  border:0!important;
  border-radius:0!important;
  box-shadow:none!important;
  overflow:visible!important;
}
#teacher #endBtn.v5690-end-inline .ico.v562-art{
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  flex:0 0 64px!important;
  margin:0 auto!important;
  padding:0!important;
  border:1px solid #ff5d91!important;
  border-radius:12px!important;
  background-color:#190711!important;
  box-shadow:
    0 3px 0 #260812,
    0 8px 16px rgba(0,0,0,.28),
    0 0 16px rgba(255,62,126,.26)!important;
  transform:none!important;
}
#teacher #endBtn.v5690-end-inline .copy{
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:17px!important;
  min-height:17px!important;
  max-height:17px!important;
  margin:0!important;
  padding:0!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  background:transparent!important;
}
#teacher #endBtn.v5690-end-inline .copy b{
  width:72px!important;
  max-width:72px!important;
  margin:0!important;
  color:#ff9eb9!important;
  font-size:7px!important;
  font-weight:900!important;
  line-height:1.05!important;
  text-align:center!important;
  white-space:nowrap!important;
}
#teacher .single-mission-danger.v5690-empty-danger{
  display:none!important;
}
</style>
<script id="v56-9-0-end-inline-fix-script">
(function(){
  function alignEnd(){
    const controls=document.querySelector("#teacher .single-mission-controls");
    const end=document.querySelector("#teacher #endBtn");
    if(!controls||!end) return;

    /* Move the existing button itself, preserving its click handler. */
    if(end.parentElement!==controls) controls.appendChild(end);

    end.className="control v5690-end-inline";
    end.removeAttribute("style");

    let art=end.querySelector(".v562-art,.ico");
    if(!art){
      art=document.createElement("span");
      end.prepend(art);
    }
    art.className="ico v562-art v562-control-end";
    art.setAttribute("aria-hidden","true");
    art.textContent="";

    let copy=end.querySelector(".copy");
    if(!copy){
      const oldLabel=Array.from(end.children).find(function(node){
        return node!==art && node.nodeType===1;
      });
      copy=document.createElement("span");
      copy.className="copy";
      const b=document.createElement("b");
      b.textContent="End Session";
      copy.appendChild(b);
      if(oldLabel) oldLabel.remove();
      end.appendChild(copy);
    }else{
      copy.innerHTML="<b>End Session</b>";
    }

    const danger=document.querySelector("#teacher .single-mission-danger");
    if(danger) danger.classList.add("v5690-empty-danger");
  }

  function boot(){
    alignEnd();
    const root=document.querySelector("#teacher");
    if(root && !root.__v5690Observer){
      const obs=new MutationObserver(function(){requestAnimationFrame(alignEnd);});
      obs.observe(root,{childList:true,subtree:true});
      root.__v5690Observer=obs;
    }
    setTimeout(alignEnd,150);
    setTimeout(alignEnd,700);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();
</script>
"""

CONTROL_END_HARD_CLEAN = r"""
<style id="v56-9-2-end-hard-clean">
#teacher .single-mission-danger{display:none!important}
#teacher #endBtn.v5692-end-clean{
  all:unset!important;
  box-sizing:border-box!important;
  width:72px!important;
  min-width:72px!important;
  max-width:72px!important;
  height:86px!important;
  min-height:86px!important;
  max-height:86px!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:5px!important;
  cursor:pointer!important;
  color:inherit!important;
}
#teacher #endBtn.v5692-end-clean:before,
#teacher #endBtn.v5692-end-clean:after,
#teacher #endBtn.v5692-end-clean .ico:before,
#teacher #endBtn.v5692-end-clean .ico:after{
  content:none!important;
  display:none!important;
}
#teacher #endBtn.v5692-end-clean .ico{
  all:unset!important;
  box-sizing:border-box!important;
  width:64px!important;
  height:64px!important;
  min-width:64px!important;
  min-height:64px!important;
  max-width:64px!important;
  max-height:64px!important;
  flex:0 0 64px!important;
  display:block!important;
  margin:0 auto!important;
  border:1px solid #ff5d91!important;
  border-radius:12px!important;
  background-image:var(--v562-sprite)!important;
  background-repeat:no-repeat!important;
  background-size:500% 400%!important;
  background-position:25% 66.667%!important;
  background-color:#190711!important;
  box-shadow:0 3px 0 #260812,0 8px 16px rgba(0,0,0,.28),0 0 14px rgba(255,62,126,.24)!important;
}
#teacher #endBtn.v5692-end-clean .copy{
  all:unset!important;
  box-sizing:border-box!important;
  width:72px!important;
  height:17px!important;
  min-height:17px!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
}
#teacher #endBtn.v5692-end-clean .copy b{
  all:unset!important;
  width:72px!important;
  display:block!important;
  color:#ff9eb9!important;
  font:900 7px/1.05 Arial,Helvetica,sans-serif!important;
  text-align:center!important;
  white-space:nowrap!important;
}
</style>
<script id="v56-9-2-end-hard-clean-script">
(function(){
  function cleanEnd(){
    const controls=document.querySelector("#teacher .single-mission-controls");
    if(!controls) return;

    const existing=Array.from(document.querySelectorAll("#teacher #endBtn"));
    let end=existing[0] || document.createElement("button");
    existing.slice(1).forEach(function(node){node.remove();});

    if(end.parentElement!==controls) controls.appendChild(end);
    end.id="endBtn";
    end.className="v5692-end-clean";
    end.innerHTML='<span class="ico" aria-hidden="true"></span><span class="copy"><b>End Session</b></span>';

    const danger=document.querySelector("#teacher .single-mission-danger");
    if(danger) danger.style.setProperty("display","none","important");
  }

  function boot(){
    cleanEnd();
    const root=document.querySelector("#teacher");
    if(root && !root.__v5692Observer){
      const obs=new MutationObserver(function(){requestAnimationFrame(cleanEnd);});
      obs.observe(root,{childList:true,subtree:true});
      root.__v5692Observer=obs;
    }
    setTimeout(cleanEnd,200);
    setTimeout(cleanEnd,800);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();
</script>
"""

CALCULATOR_MODELING_STYLE = r"""
<style id="v53-6-calculator-classroom-modeling">
/* SI-branded classroom modeling skin.
   Visual only: keypad actions and scientific engine behavior are unchanged. */
html{background:#11181d!important}
body.si-classroom-model{
  min-height:100vh;
  background:
    radial-gradient(circle at 50% 12%,rgba(83,125,148,.18),transparent 34%),
    linear-gradient(180deg,#19232a 0,#0d1419 100%)!important
}
body.si-classroom-model .si-model-calculator{
  position:relative;
  max-width:400px!important;
  margin-left:auto!important;
  margin-right:auto!important;
  padding:15px 17px 25px!important;
  border:1px solid #60747e!important;
  border-radius:21px 21px 34px 34px!important;
  background:
    linear-gradient(92deg,rgba(255,255,255,.035),transparent 9% 91%,rgba(255,255,255,.025)),
    linear-gradient(165deg,#334d5b 0,#233b48 37%,#172b36 72%,#13232c 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.16),
    inset 8px 0 18px rgba(255,255,255,.02),
    inset -8px 0 18px rgba(0,0,0,.2),
    0 26px 58px rgba(0,0,0,.48)!important
}
body.si-classroom-model .si-model-calculator:before,
body.si-classroom-model .si-model-calculator:after{
  content:"";
  position:absolute;
  left:13px;
  right:13px;
  height:1px;
  pointer-events:none
}
body.si-classroom-model .si-model-calculator:before{
  top:8px;
  background:linear-gradient(90deg,transparent,#8ba0aa66,transparent)
}
body.si-classroom-model .si-model-calculator:after{
  bottom:12px;
  background:linear-gradient(90deg,transparent,#061016bb,transparent)
}
body.si-classroom-model .si-model-plate{
  display:flex;
  align-items:flex-end;
  justify-content:space-between;
  gap:12px;
  min-height:42px;
  margin:2px 3px 8px;
  padding:2px 2px 5px;
  border-bottom:1px solid rgba(203,222,231,.18);
  color:#eef4f5;
  text-transform:uppercase
}
body.si-classroom-model .si-model-plate>div{min-width:0}
body.si-classroom-model .si-model-plate b{
  display:block;
  font:900 14px/1.05 Arial,Helvetica,sans-serif;
  letter-spacing:.045em
}
body.si-classroom-model .si-model-plate span{
  display:block;
  margin-top:3px;
  color:#b3c2c9;
  font:800 7px/1.1 Arial,Helvetica,sans-serif;
  letter-spacing:.12em
}
body.si-classroom-model .si-model-plate strong{
  flex:0 0 auto;
  color:#a8d9ee;
  font:900 8px/1 Arial,Helvetica,sans-serif;
  letter-spacing:.1em
}
body.si-classroom-model .si-model-lcd{
  min-height:126px!important;
  margin:0 1px 14px!important;
  padding:10px 12px!important;
  border:5px solid #1d2b31!important;
  border-radius:5px!important;
  background:linear-gradient(180deg,#dde6c6 0,#ced9b8 100%)!important;
  color:#16231f!important;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.5),
    inset 0 8px 14px rgba(104,124,91,.1),
    0 2px 0 rgba(255,255,255,.08),
    0 5px 11px rgba(0,0,0,.22)!important;
  font-family:"Courier New",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace!important;
  letter-spacing:.01em
}
body.si-classroom-model .si-model-keypad{
  gap:7px!important;
  padding:2px 1px 0!important
}
body.si-classroom-model .si-model-key{
  min-height:45px!important;
  padding:5px 4px!important;
  border:1px solid #71818a!important;
  border-radius:6px!important;
  background:linear-gradient(180deg,#52616a 0,#38474e 100%)!important;
  color:#f5f7f7!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.22),
    0 3px 0 #101a1f,
    0 4px 7px rgba(0,0,0,.3)!important;
  font-family:Arial,Helvetica,sans-serif!important;
  font-weight:850!important;
  text-shadow:0 1px 0 rgba(0,0,0,.32);
  transform:translateY(0);
  transition:transform .06s ease,filter .08s ease,box-shadow .08s ease!important
}
body.si-classroom-model .si-model-key:active{
  transform:translateY(2px)!important;
  box-shadow:inset 0 1px 2px rgba(0,0,0,.22),0 1px 0 #101a1f!important;
  filter:brightness(.98)
}
body.si-classroom-model .si-model-key[data-model-group="number"]{
  border-color:#e7ece9!important;
  background:linear-gradient(180deg,#f4f5f2 0,#d1d7d4 100%)!important;
  color:#172027!important;
  text-shadow:none
}
body.si-classroom-model .si-model-key[data-model-group="operator"]{
  border-color:#7893a0!important;
  background:linear-gradient(180deg,#607f8e 0,#405e6d 100%)!important;
  color:#fff!important
}
body.si-classroom-model .si-model-key[data-model-group="utility"]{
  border-color:#506975!important;
  background:linear-gradient(180deg,#364f5b 0,#263d48 100%)!important;
  color:#f2f7f9!important
}
body.si-classroom-model .si-model-key[data-action="second"]{
  border-color:#55b5d7!important;
  background:linear-gradient(180deg,#278fb8,#176a92)!important;
  color:#fff!important
}
body.si-classroom-model .si-model-key[data-action="enter"],
body.si-classroom-model .si-model-key[data-action="equals"]{
  border-color:#d9e0de!important;
  background:linear-gradient(180deg,#f1f3ef,#cbd2cf)!important;
  color:#172027!important;
  text-shadow:none
}
body.si-classroom-model .si-model-key small,
body.si-classroom-model .si-model-key .secondary,
body.si-classroom-model .si-model-key .alt,
body.si-classroom-model .si-model-key [class*="second"]{
  color:#9bdcf2!important;
  font-size:8px!important;
  font-weight:850!important;
  letter-spacing:.02em;
  text-shadow:none
}
body.si-classroom-model .si-model-key[data-model-group="number"] small,
body.si-classroom-model .si-model-key[data-model-group="number"] .secondary,
body.si-classroom-model .si-model-key[data-model-group="number"] .alt{
  color:#43616f!important
}
body.si-classroom-model .si-model-keypad:before{
  content:"";
  display:block;
  grid-column:2 / -2;
  height:17px;
  margin:1px 16px 4px;
  border:1px solid #87979e;
  border-radius:999px;
  background:
    radial-gradient(circle at 50% 50%,#21333c 0 23%,transparent 25%),
    linear-gradient(90deg,#687982,#3d515b 28%,#31464f 50%,#3d515b 72%,#687982);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.2),0 2px 2px rgba(0,0,0,.35);
  pointer-events:none
}
@media(max-width:520px){
  body.si-classroom-model .si-model-calculator{
    max-width:calc(100vw - 18px)!important;
    padding:12px 12px 20px!important;
    border-radius:18px 18px 28px 28px!important
  }
  body.si-classroom-model .si-model-lcd{min-height:112px!important}
  body.si-classroom-model .si-model-key{min-height:42px!important}
}
</style>
<script id="v53-6-calculator-classroom-modeling-script">
(function(){
  function applyClassroomModel(){
    if(!document.body)return;
    document.body.classList.add('si-classroom-model');
    const keys=Array.from(document.querySelectorAll('[data-action]'));
    keys.forEach(function(key){
      key.classList.add('si-model-key');
      const action=String(key.dataset.action||'').toLowerCase();
      const label=String(key.textContent||'').replace(/\s+/g,' ').trim();
      let group='function';
      if(/^[0-9]$/.test(label)||['decimal','negate','sign'].includes(action))group='number';
      if(key.classList.contains('operator')||['add','subtract','multiply','divide','enter','equals'].includes(action))group='operator';
      if(['second','clear','delete','del','mode'].includes(action))group='utility';
      if(/^(left|right|up|down|nav|cursor)/.test(action))group='nav';
      key.dataset.modelGroup=group;
    });
    const lcd=document.querySelector('.lcd');
    if(lcd){
      lcd.classList.add('si-model-lcd');
      let root=lcd.closest('.calculator,.calculator-shell,.calculator-body,.calc,.device');
      if(!root){
        let node=lcd.parentElement;
        while(node&&node!==document.body){
          if(node.querySelectorAll('[data-action]').length>=20){root=node;break}
          node=node.parentElement;
        }
      }
      if(root)root.classList.add('si-model-calculator');
      const host=lcd.parentElement;
      if(host&& !host.querySelector(':scope > .si-model-plate')){
        const plate=document.createElement('div');
        plate.className='si-model-plate';
        plate.innerHTML='<div><b>SI Scientific</b><span>Classroom Modeling Calculator</span></div><strong>4-LINE</strong>';
        host.insertBefore(plate,lcd);
      }
    }
    const keypad=document.querySelector('.keypad')||(keys.length?keys[0].parentElement:null);
    if(keypad)keypad.classList.add('si-model-keypad');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyClassroomModel,{once:true});
  else applyClassroomModel();
})();
</script>
<style id="v53-7-high-fidelity-calculator-modeling">
/* v53.7 — reference-inspired classroom modeling fidelity.
   SI-branded and intentionally distinct from third-party marks. */
body.si-classroom-model.si-hifi-model{
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  padding:18px 10px 32px!important;
  background:
    radial-gradient(circle at 50% 9%,rgba(87,127,145,.18),transparent 30%),
    linear-gradient(180deg,#1b252b 0,#0e1519 100%)!important
}
body.si-classroom-model.si-hifi-model .si-model-calculator{
  width:min(332px,calc(100vw - 24px))!important;
  max-width:332px!important;
  margin:0 auto!important;
  padding:13px 31px 31px!important;
  border:1px solid #aeb8bc!important;
  border-radius:29px 29px 54px 54px!important;
  background:
    linear-gradient(90deg,
      #cfd5d7 0 7.5%,
      #315a69 7.5% 92.5%,
      #cfd5d7 92.5% 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.75),
    inset 0 -12px 22px rgba(56,74,82,.18),
    0 28px 62px rgba(0,0,0,.52)!important;
  overflow:hidden!important
}
body.si-classroom-model.si-hifi-model .si-model-calculator>*{
  position:relative;
  z-index:1
}
body.si-classroom-model.si-hifi-model .si-model-calculator:before{
  content:"";
  position:absolute;
  z-index:0;
  left:23px;
  right:23px;
  top:8px;
  bottom:20px;
  height:auto;
  border-radius:21px 21px 39px 39px;
  background:
    linear-gradient(180deg,#3b6979 0,#345f6f 46%,#2d5665 100%);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.1),
    inset 0 -10px 18px rgba(0,0,0,.13);
  pointer-events:none
}
body.si-classroom-model.si-hifi-model .si-model-calculator:after{display:none!important}

body.si-classroom-model.si-hifi-model .si-model-plate{
  min-height:53px!important;
  margin:1px 0 4px!important;
  padding:1px 5px 6px!important;
  border-bottom:0!important;
  align-items:flex-start!important;
  justify-content:center!important;
  text-align:center!important
}
body.si-classroom-model.si-hifi-model .si-model-plate>div{width:100%}
body.si-classroom-model.si-hifi-model .si-model-plate b{
  font-size:16px!important;
  line-height:1!important;
  letter-spacing:.035em!important
}
body.si-classroom-model.si-hifi-model .si-model-plate span{
  margin-top:2px!important;
  color:#d8e2e6!important;
  font-size:7px!important;
  letter-spacing:.11em!important
}
body.si-classroom-model.si-hifi-model .si-model-plate strong{
  display:none!important
}
body.si-classroom-model.si-hifi-model .si-model-brandbar{
  height:18px;
  margin:-10px 10px 7px;
  display:flex;
  align-items:center;
  justify-content:center;
  border-radius:3px;
  background:linear-gradient(180deg,#3a4c55,#263841);
  color:#e7eff1;
  font:800 7px/1 Arial,Helvetica,sans-serif;
  letter-spacing:.08em;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08)
}
body.si-classroom-model.si-hifi-model .si-model-lcd{
  min-height:104px!important;
  margin:0 6px 9px!important;
  padding:8px 9px!important;
  border:5px solid #263840!important;
  border-radius:4px!important;
  background:linear-gradient(180deg,#dce4c6 0,#cbd6b3 100%)!important;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.46),
    inset 0 7px 12px rgba(92,111,78,.08),
    0 2px 0 rgba(255,255,255,.08),
    0 4px 8px rgba(0,0,0,.24)!important;
  font-size:clamp(11px,3.3vw,14px)!important;
  line-height:1.16!important
}
body.si-classroom-model.si-hifi-model .si-model-navpad{
  position:relative;
  width:78px;
  height:43px;
  margin:1px 8px 8px auto;
  border:1px solid #7f8d93;
  border-radius:50%;
  background:
    radial-gradient(circle at 50% 50%,#26373f 0 20%,transparent 22%),
    conic-gradient(from 45deg,#69747a,#3a484f,#778187,#3d4a51,#69747a);
  box-shadow:
    inset 0 1px 2px rgba(255,255,255,.25),
    inset 0 -2px 4px rgba(0,0,0,.26),
    0 2px 3px rgba(0,0,0,.42);
  pointer-events:none
}
body.si-classroom-model.si-hifi-model .si-model-navpad:before{
  content:"";
  position:absolute;
  inset:7px 19px;
  border:1px solid rgba(222,228,230,.26);
  border-radius:50%
}
body.si-classroom-model.si-hifi-model .si-model-navpad:after{
  content:"";
  position:absolute;
  left:50%;
  top:50%;
  width:13px;
  height:13px;
  border-radius:50%;
  transform:translate(-50%,-50%);
  background:#25343b;
  box-shadow:inset 0 1px 1px rgba(255,255,255,.18)
}
body.si-classroom-model.si-hifi-model .si-model-navpad span{
  position:absolute;
  z-index:2;
  color:#d8e0e3;
  font:900 6px/1 Arial,Helvetica,sans-serif;
  opacity:.82
}
body.si-classroom-model.si-hifi-model .si-model-navpad .up{left:50%;top:3px;transform:translateX(-50%)}
body.si-classroom-model.si-hifi-model .si-model-navpad .down{left:50%;bottom:3px;transform:translateX(-50%)}
body.si-classroom-model.si-hifi-model .si-model-navpad .left{left:6px;top:50%;transform:translateY(-50%)}
body.si-classroom-model.si-hifi-model .si-model-navpad .right{right:6px;top:50%;transform:translateY(-50%)}

body.si-classroom-model.si-hifi-model .si-model-keypad{
  gap:5px!important;
  padding:0 3px 2px!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad:before{display:none!important}
body.si-classroom-model.si-hifi-model .si-model-key{
  min-height:34px!important;
  padding:3px 3px!important;
  border-radius:9px!important;
  border-width:1px!important;
  font-size:11px!important;
  line-height:1!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.2),
    0 2px 0 #15242a,
    0 3px 4px rgba(0,0,0,.28)!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-model-group="function"]{
  border-color:#6c8089!important;
  background:linear-gradient(180deg,#526b76,#344c57)!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-model-group="number"]{
  border-color:#e6e9e7!important;
  background:linear-gradient(180deg,#f4f4f0 0,#d4d9d6 100%)!important;
  color:#172127!important;
  font-weight:900!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-model-group="operator"]{
  border-color:#74828d!important;
  background:linear-gradient(180deg,#6c7480,#4b555f)!important;
  color:#fff!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-model-group="utility"]{
  border-color:#63747c!important;
  background:linear-gradient(180deg,#455b65,#2d4651)!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-model-group="nav"]{
  border-radius:999px!important;
  background:linear-gradient(180deg,#59676e,#35454c)!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-action="second"]{
  border-color:#c0df78!important;
  background:linear-gradient(180deg,#cce987,#8fb950)!important;
  color:#18311e!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-action="clear"],
body.si-classroom-model.si-hifi-model .si-model-key[data-action="delete"],
body.si-classroom-model.si-hifi-model .si-model-key[data-action="del"]{
  border-color:#7e8f98!important;
  background:linear-gradient(180deg,#65727b,#46525b)!important
}
body.si-classroom-model.si-hifi-model .si-model-key[data-action="enter"],
body.si-classroom-model.si-hifi-model .si-model-key[data-action="equals"]{
  border-color:#e5e8e6!important;
  background:linear-gradient(180deg,#f4f4f0,#d2d7d4)!important;
  color:#172127!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model .si-model-key small,
body.si-classroom-model.si-hifi-model .si-model-key .secondary,
body.si-classroom-model.si-hifi-model .si-model-key .alt,
body.si-classroom-model.si-hifi-model .si-model-key [class*="second"]{
  font-size:7px!important;
  line-height:1!important
}
@media(max-width:430px){
  body.si-classroom-model.si-hifi-model{padding:8px 4px 18px!important}
  body.si-classroom-model.si-hifi-model .si-model-calculator{
    width:min(318px,calc(100vw - 8px))!important;
    padding:10px 27px 25px!important
  }
  body.si-classroom-model.si-hifi-model .si-model-lcd{min-height:96px!important}
  body.si-classroom-model.si-hifi-model .si-model-key{min-height:32px!important}
}
</style>
<script id="v53-7-high-fidelity-calculator-modeling-script">
(function(){
  function applyHighFidelityModel(){
    if(!document.body)return;
    document.body.classList.add('si-hifi-model');
    const plate=document.querySelector('.si-model-plate');
    if(plate){
      plate.innerHTML='<div><b>SI Scientific</b><span>Multi-View · 4-Line</span></div><strong>Classroom</strong>';
      if(!plate.parentElement.querySelector(':scope > .si-model-brandbar')){
        const brand=document.createElement('div');
        brand.className='si-model-brandbar';
        brand.textContent='SI CLASSROOM SCIENTIFIC';
        plate.insertAdjacentElement('afterend',brand);
      }
    }
    const keys=Array.from(document.querySelectorAll('[data-action]'));
    keys.forEach(function(key){
      const action=String(key.dataset.action||'').toLowerCase();
      const label=String(key.textContent||'').replace(/\s+/g,' ').trim();
      let group=key.dataset.modelGroup||'function';
      if((/^[0-9](?:\s|$)/.test(label)||['decimal','negate','sign'].includes(action))&&!/[A-Za-z]/.test(label))group='number';
      if(key.classList.contains('operator')||['add','subtract','multiply','divide','enter','equals'].includes(action))group='operator';
      if(['second','clear','delete','del','mode'].includes(action))group='utility';
      if(/^(left|right|up|down|nav|cursor)/.test(action))group='nav';
      key.dataset.modelGroup=group;
    });
    const keypad=document.querySelector('.si-model-keypad')||document.querySelector('.keypad');
    if(keypad&&keypad.parentElement&&!keypad.parentElement.querySelector(':scope > .si-model-navpad')){
      const nav=document.createElement('div');
      nav.className='si-model-navpad';
      nav.setAttribute('aria-hidden','true');
      nav.innerHTML='<span class="up">▲</span><span class="right">▶</span><span class="down">▼</span><span class="left">◀</span>';
      keypad.insertAdjacentElement('beforebegin',nav);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyHighFidelityModel,{once:true});
  else applyHighFidelityModel();
})();
</script>
<style id="v55-14-reference-calculator-layout">
/* v55.14 — reference-driven physical layout.
   Keeps SI branding while matching the real classroom calculator's proportions,
   control deck, 5-column keypad, key hierarchy, and silver-rail silhouette. */
body.si-classroom-model.si-hifi-model .si-model-calculator{
  width:min(318px,calc(100vw - 20px))!important;
  max-width:300px!important;
  padding:10px 27px 24px!important;
  border:1px solid #c2c8ca!important;
  border-radius:24px 24px 62px 62px / 20px 20px 48px 48px!important;
  background:
    linear-gradient(90deg,
      #e0e3e4 0 8%,
      #bcc5c8 8% 10.2%,
      #3b6675 10.2% 89.8%,
      #bcc5c8 89.8% 92%,
      #e0e3e4 92% 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.9),
    inset 7px 0 9px rgba(255,255,255,.24),
    inset -7px 0 9px rgba(0,0,0,.08),
    0 20px 44px rgba(0,0,0,.38)!important
}
body.si-classroom-model.si-hifi-model .si-model-calculator:before{
  left:25px!important;
  right:25px!important;
  top:4px!important;
  bottom:17px!important;
  border-radius:15px 15px 47px 47px / 12px 12px 37px 37px!important;
  background:
    linear-gradient(180deg,#496f7d 0,#406b79 31%,#3a6674 66%,#345e6d 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.11),
    inset 0 -8px 16px rgba(0,0,0,.11)!important
}

/* Model name → solar panel → maker line → LCD, matching the physical vertical rhythm. */
body.si-classroom-model.si-hifi-model .si-model-plate{
  min-height:31px!important;
  margin:0 7px!important;
  padding:0!important;
  display:flex!important;
  align-items:flex-start!important;
  justify-content:center!important;
  border:0!important
}
body.si-classroom-model.si-hifi-model .si-model-plate b{
  font-size:13px!important;
  line-height:1!important;
  letter-spacing:.025em!important
}
body.si-classroom-model.si-hifi-model .si-model-plate span{
  margin-top:1px!important;
  font-size:6px!important;
  font-style:italic;
  letter-spacing:.16em!important
}
body.si-classroom-model.si-hifi-model .si-ref-solar{
  width:88px;
  height:24px;
  margin:-1px auto 4px;
  border:1px solid #29414b;
  border-radius:5px;
  background:
    repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 22px),
    linear-gradient(180deg,#403a3c,#28282b);
  box-shadow:inset 0 1px 3px rgba(0,0,0,.65),0 1px 0 rgba(255,255,255,.08)
}
body.si-classroom-model.si-hifi-model .si-model-brandbar{
  height:15px!important;
  margin:0 12px 5px!important;
  padding:0!important;
  gap:5px;
  background:transparent!important;
  border:0!important;
  color:#eef3f4!important;
  font-size:6px!important;
  font-weight:800!important;
  letter-spacing:.045em!important;
  box-shadow:none!important
}
body.si-classroom-model.si-hifi-model .si-model-brandbar:before{
  content:"SI";
  width:13px;
  height:13px;
  display:grid;
  place-items:center;
  border-radius:50%;
  background:#267ca0;
  color:#fff;
  font:900 5px/1 Arial,Helvetica,sans-serif
}
body.si-classroom-model.si-hifi-model .si-model-lcd{
  min-height:88px!important;
  margin:0 8px 7px!important;
  padding:7px 8px!important;
  border:5px solid #31515b!important;
  border-radius:3px 3px 10px 10px!important;
  background:linear-gradient(180deg,#d9decf,#c9d0c1)!important;
  color:#1c2825!important;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.5),
    inset 0 5px 9px rgba(74,85,70,.08),
    0 2px 0 rgba(255,255,255,.08),
    0 3px 5px rgba(0,0,0,.19)!important
}

/* Exact physical organization: three top controls on the left, navigation pad on the right. */
body.si-classroom-model.si-hifi-model .si-ref-control-deck{
  position:relative;
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr)) 31px 31px;
  grid-template-rows:33px 15px;
  column-gap:5px;
  row-gap:2px;
  align-items:center;
  margin:2px 5px 4px;
  padding:0 1px
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck>.si-model-key{
  min-height:29px!important;
  height:29px!important;
  padding:2px 3px!important;
  border-radius:13px!important;
  font-size:9px!important
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck>[data-action="second"]{
  grid-column:1;grid-row:1
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck>[data-action="mode"]{
  grid-column:2;grid-row:1
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck>[data-ref-delete="1"]{
  grid-column:3;grid-row:1
}
body.si-classroom-model.si-hifi-model .si-ref-clear-legend{
  grid-column:3;
  grid-row:2;
  align-self:start;
  justify-self:center;
  margin:-1px 0 0;
  padding:0 2px;
  border:0;
  background:transparent;
  color:#a9c96b;
  font:900 6px/1 Arial,Helvetica,sans-serif;
  letter-spacing:.02em;
  cursor:pointer
}
body.si-classroom-model.si-hifi-model .si-ref-clear-legend:hover{
  color:#c5e580;
  text-decoration:underline
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck .si-model-navpad{
  grid-column:4 / 6;
  grid-row:1 / 3;
  width:65px!important;
  height:48px!important;
  margin:0!important;
  align-self:center;
  justify-self:center;
  border:4px solid #e3e5e5!important;
  background:
    radial-gradient(circle at 50% 50%,#443f45 0 19%,transparent 21%),
    conic-gradient(from 45deg,#575158,#332f35,#615a62,#373239,#575158)!important;
  box-shadow:
    inset 0 1px 2px rgba(255,255,255,.2),
    inset 0 -2px 4px rgba(0,0,0,.28),
    0 2px 2px rgba(0,0,0,.3)!important
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck .si-model-navpad:before{
  inset:7px 15px!important
}
body.si-classroom-model.si-hifi-model .si-ref-control-deck .si-model-navpad:after{
  width:11px!important;height:11px!important;background:#3b373d!important
}

/* The remaining real controls form the physical calculator's 7 x 5 key matrix. */
body.si-classroom-model.si-hifi-model .si-model-keypad{
  display:grid!important;
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-auto-flow:row!important;
  gap:5px 6px!important;
  margin:0 5px!important;
  padding:0!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key{
  min-width:0!important;
  min-height:27px!important;
  height:27px!important;
  padding:2px 2px!important;
  border-radius:11px!important;
  font-size:9px!important;
  line-height:.95!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.18),
    0 2px 0 #183039,
    0 3px 3px rgba(0,0,0,.26)!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="function"],
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="utility"]{
  border-color:#54717d!important;
  background:linear-gradient(180deg,#456a78,#315562)!important;
  color:#f4f7f8!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="number"]{
  border-color:#e3e6e4!important;
  background:linear-gradient(180deg,#f5f4f1,#d9dcda)!important;
  color:#1d2529!important;
  font-size:11px!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="operator"]{
  border-color:#79737c!important;
  background:linear-gradient(180deg,#716a73,#514b54)!important;
  color:#fff!important;
  font-size:12px!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-action="enter"],
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-action="equals"]{
  border-color:#e1dfe1!important;
  background:linear-gradient(180deg,#f2edf1,#d6d1d5)!important;
  color:#27232a!important;
  font-size:8px!important
}
body.si-classroom-model.si-hifi-model .si-model-key small,
body.si-classroom-model.si-hifi-model .si-model-key .secondary,
body.si-classroom-model.si-hifi-model .si-model-key .alt,
body.si-classroom-model.si-hifi-model .si-model-key [class*="second"]{
  color:#b3d46d!important;
  font-size:5.5px!important;
  line-height:.9!important
}
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="number"] small,
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="number"] .secondary,
body.si-classroom-model.si-hifi-model .si-model-keypad>.si-model-key[data-model-group="number"] .alt{
  color:#7b9a40!important
}
body.si-classroom-model.si-hifi-model .si-ref-hidden-clear{
  display:none!important
}
@media(max-width:430px){
  body.si-classroom-model.si-hifi-model .si-model-calculator{
    width:min(310px,calc(100vw - 6px))!important;
    padding:9px 25px 22px!important
  }
}
</style>
<script id="v55-14-reference-calculator-layout-script">
(function(){
  function actionOf(key){return String(key&&key.dataset&&key.dataset.action||'').toLowerCase()}
  function findKey(keys,names){
    return keys.find(function(k){return names.includes(actionOf(k))})||null
  }
  function applyReferenceLayout(){
    if(!document.body)return;
    document.body.classList.add('si-reference-layout');
    const calc=document.querySelector('.si-model-calculator');
    const keypad=document.querySelector('.si-model-keypad')||document.querySelector('.keypad');
    if(!calc||!keypad)return;
    const plate=calc.querySelector('.si-model-plate');
    if(plate){
      plate.innerHTML='<div><b>SI SCIENTIFIC</b><span>MULTI-VIEW · 4-LINE</span></div>';
      if(!calc.querySelector('.si-ref-solar')){
        const solar=document.createElement('div');
        solar.className='si-ref-solar';
        plate.insertAdjacentElement('afterend',solar);
      }
    }
    const brand=calc.querySelector('.si-model-brandbar');
    if(brand)brand.textContent='SI MOTHERSHIP';

    const keys=Array.from(keypad.querySelectorAll(':scope > [data-action]'));
    const second=findKey(keys,['second']);
    const mode=findKey(keys,['mode']);
    const del=findKey(keys,['delete','del']);
    const clear=findKey(keys,['clear']);
    const top=[second,mode,del].filter(Boolean);

    let nav=calc.querySelector('.si-model-navpad');
    let deck=calc.querySelector('.si-ref-control-deck');
    if(!deck){
      deck=document.createElement('div');
      deck.className='si-ref-control-deck';
      keypad.insertAdjacentElement('beforebegin',deck);
    }
    top.forEach(function(key){deck.appendChild(key)});
    if(del)del.dataset.refDelete='1';
    if(nav)deck.appendChild(nav);

    if(clear){
      clear.classList.add('si-ref-hidden-clear');
      clear.hidden=true;
      let clearLegend=deck.querySelector('.si-ref-clear-legend');
      if(!clearLegend){
        clearLegend=document.createElement('button');
        clearLegend.type='button';
        clearLegend.className='si-ref-clear-legend';
        clearLegend.textContent='clear';
        clearLegend.setAttribute('aria-label','Clear calculator');
        clearLegend.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();clear.click()});
        deck.appendChild(clearLegend);
      }
    }
    const remaining=Array.from(keypad.querySelectorAll(':scope > [data-action]')).filter(function(k){return !k.hidden});
    remaining.forEach(function(key,index){key.dataset.refMatrixIndex=String(index)});
    keypad.dataset.refMatrixCount=String(remaining.length);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyReferenceLayout,{once:true});
  else applyReferenceLayout();
})();
</script>
<style id="v55-15-physical-calculator-layout">
/* v55.15 — physical reference pass.
   Explicit key slots and proportions follow the classroom reference calculator,
   while all branding remains SI Mothership. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator{
  width:min(300px,calc(100vw - 14px))!important;
  max-width:300px!important;
  padding:9px 28px 23px!important;
  border-radius:22px 22px 58px 58px / 18px 18px 45px 45px!important;
  background:
    linear-gradient(90deg,
      #e5e7e7 0 7.2%,
      #c9cfd1 7.2% 9.4%,
      #3f6977 9.4% 90.6%,
      #c9cfd1 90.6% 92.8%,
      #e5e7e7 92.8% 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator:before{
  left:25px!important;
  right:25px!important;
  top:4px!important;
  bottom:15px!important;
  border-radius:14px 14px 44px 44px / 11px 11px 34px 34px!important;
  background:linear-gradient(180deg,#4a7280 0,#416d7b 35%,#3a6674 72%,#355f6d 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-plate{
  min-height:26px!important;
  margin:0 9px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-plate b{
  font-size:12px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-solar{
  width:84px!important;
  height:22px!important;
  margin:-1px auto 3px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-brandbar{
  height:13px!important;
  margin:0 13px 4px!important;
  font-size:5.5px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-lcd{
  min-height:82px!important;
  height:82px!important;
  margin:0 9px 7px!important;
  padding:6px 7px!important;
  border-width:4px!important;
  border-radius:3px 3px 8px 8px!important
}

/* Top physical control deck: 2nd, mode, delete, then the oval/circular nav cluster. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck{
  grid-template-columns:40px 40px 40px 29px 29px!important;
  grid-template-rows:29px 13px!important;
  column-gap:5px!important;
  row-gap:1px!important;
  margin:1px 7px 4px!important;
  padding:0!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck>.si-model-key{
  min-height:26px!important;
  height:26px!important;
  padding:2px!important;
  border-radius:7px!important;
  font-size:8px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck>[data-action="second"]{
  border-color:#a9ce55!important;
  background:linear-gradient(180deg,#b8df64,#93bc43)!important;
  color:#132015!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck .si-model-navpad{
  width:58px!important;
  height:45px!important;
  border-width:3px!important;
  border-color:#d6d8d9!important;
  border-radius:50%!important;
  background:
    radial-gradient(circle at 50% 50%,#4c474d 0 18%,transparent 20%),
    conic-gradient(from 45deg,#6b656c,#403b41,#6e676f,#403a40,#6b656c)!important
}

/* Exact physical 7 x 5 matrix. JS sets row/column explicitly per key identity. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad{
  display:grid!important;
  grid-template-columns:repeat(5,1fr)!important;
  grid-template-rows:repeat(7,25px)!important;
  grid-auto-flow:row!important;
  gap:4px 5px!important;
  margin:0 7px!important;
  padding:0!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key{
  min-height:25px!important;
  height:25px!important;
  padding:1px 2px!important;
  border-radius:8px!important;
  font-size:8px!important;
  line-height:.9!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="3"]{
  background:linear-gradient(180deg,#476d7b,#315865)!important;
  border-color:#577782!important;
  color:#f6f8f8!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="5"]{
  background:linear-gradient(180deg,#635e65,#474249)!important;
  border-color:#777179!important;
  color:#fff!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="4"]{
  background:linear-gradient(180deg,#f5f4f1,#d9dcda)!important;
  border-color:#e4e7e5!important;
  color:#182125!important;
  font-size:10px!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  background:linear-gradient(180deg,#efedf0,#d5d2d5)!important;
  border-color:#dedcdf!important;
  color:#27232a!important;
  font-size:7px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key [class*="second"]{
  font-size:5px!important;
  color:#bedb72!important
}
@media(max-width:430px){
  body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator{
    width:min(296px,calc(100vw - 4px))!important;
    padding:8px 27px 21px!important
  }
}
</style>
<script id="v55-15-physical-calculator-layout-script">
(function(){
  function actionOf(k){return String(k&&k.dataset&&k.dataset.action||'').toLowerCase()}
  function textOf(k){return String(k&&k.textContent||'').replace(/\s+/g,' ').trim().toLowerCase()}
  function keyBlob(k){return actionOf(k)+' '+textOf(k)}
  function matches(k,tests){const blob=keyBlob(k);return tests.some(function(t){return t.test(blob)})}
  function applyPhysicalKeyMap(){
    const keypad=document.querySelector('.si-model-keypad');
    if(!keypad)return;
    let pool=Array.from(keypad.querySelectorAll(':scope > [data-action]')).filter(function(k){return !k.hidden});
    function take(tests){
      const idx=pool.findIndex(function(k){return matches(k,tests)});
      if(idx<0)return null;
      return pool.splice(idx,1)[0];
    }
    function digit(n){return take([new RegExp('(?:^|\\s)(?:digit[-_ ]?)?'+n+'(?:\\s|$)')])}
    const slots=[
      [[/\blog\b/],[/\bln\b|natural.?log/],[/fraction|frac|n\/?d/],[/\bee\b|exponent|sci.?notation/],[/f.?[↔<>].?d|toggle.?frac|decimal.?fraction/]],
      [[/\bpi\b|π/],[/\bsin\b/],[/\bcos\b/],[/\btan\b/],[/divide|÷/]],
      [[/power|x\^|\^/],[/reciprocal|1\s*\/\s*x/],[/lparen|left.?paren|\(/],[/rparen|right.?paren|\)/],[/multiply|×|\*/]],
      [[/square|x²|x2/],null,null,null,[/subtract|minus|−/]],
      [[/sqrt|root|√/],null,null,null,[/\badd\b|plus|\+/]],
      [[/\bsto\b|store/],null,null,null,[/^e$|\beuler\b|constant.?e/]],
      [[/\bon\b|power.?on/],null,[/decimal|\./],[/negate|sign|\(−\)|\(-\)/],[/enter|equals|=/]]
    ];
    const placed=[];
    for(let r=0;r<7;r++){
      for(let c=0;c<5;c++){
        let key=null;
        if(r===3&&c>=1&&c<=3)key=digit(10-c);      /* 7 8 9 */
        else if(r===4&&c>=1&&c<=3)key=digit(7-c);  /* 4 5 6 */
        else if(r===5&&c>=1&&c<=3)key=digit(4-c);  /* 1 2 3 */
        else if(r===6&&c===1)key=digit(0);
        else if(slots[r][c])key=take(slots[r][c]);
        if(!key&&pool.length)key=pool.shift();
        if(!key)continue;
        key.dataset.refRow=String(r+1);
        key.dataset.refCol=String(c+1);
        key.style.gridRow=String(r+1);
        key.style.gridColumn=String(c+1);
        if(r===6&&c===4)key.dataset.refRole='enter';
        placed.push(key);
      }
    }
    pool.forEach(function(key,index){
      const slot=placed.length+index;
      const r=Math.min(7,Math.floor(slot/5)+1),c=(slot%5)+1;
      key.dataset.refRow=String(r);
      key.dataset.refCol=String(c);
      key.style.gridRow=String(r);
      key.style.gridColumn=String(c);
      placed.push(key);
    });
    placed.forEach(function(key){keypad.appendChild(key)});
    keypad.dataset.refPhysicalMapped='1';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyPhysicalKeyMap,{once:true});
  else applyPhysicalKeyMap();
})();
</script>
<style id="v55-16-calculator-visual-fidelity">
/* v55.16 — closer physical-reference proportions while preserving SI branding. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator{
  width:min(294px,calc(100vw - 10px))!important;
  max-width:294px!important;
  padding:8px 27px 22px!important;
  border:1px solid #d4d8d9!important;
  border-radius:18px 18px 58px 58px / 15px 15px 46px 46px!important;
  background:
    linear-gradient(90deg,
      #eef0ef 0 6.8%,
      #d0d5d6 6.8% 9.1%,
      #416b79 9.1% 90.9%,
      #d0d5d6 90.9% 93.2%,
      #eef0ef 93.2% 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.95),
    inset 6px 0 9px rgba(255,255,255,.32),
    inset -6px 0 9px rgba(0,0,0,.08),
    0 16px 34px rgba(0,0,0,.31)!important;
  clip-path:polygon(7% 0,93% 0,97% 2%,99% 9%,100% 82%,98% 91%,92% 97%,79% 100%,21% 100%,8% 97%,2% 91%,0 82%,1% 9%,3% 2%)
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator:before{
  left:23px!important;
  right:23px!important;
  top:3px!important;
  bottom:14px!important;
  border-radius:11px 11px 44px 44px / 9px 9px 34px 34px!important;
  background:
    linear-gradient(180deg,#4b7482 0,#426f7e 32%,#3b6877 67%,#345f6e 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.11),
    inset 0 -10px 16px rgba(0,0,0,.12)!important
}

/* Compact model / solar / maker / LCD stack. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-plate{
  min-height:24px!important;
  margin:0 12px!important;
  padding:0!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-plate b{
  font-size:11px!important;
  letter-spacing:.02em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-plate span{
  margin-top:0!important;
  font-size:5.4px!important;
  letter-spacing:.13em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-solar{
  width:82px!important;
  height:17px!important;
  margin:0 auto 2px!important;
  border-radius:2px!important;
  background:
    repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 20px),
    linear-gradient(180deg,#37383a,#252628)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-brandbar{
  height:11px!important;
  margin:0 15px 3px!important;
  font-size:5px!important;
  letter-spacing:.035em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-brandbar:before{
  width:10px!important;
  height:10px!important;
  font-size:4px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-lcd{
  min-height:74px!important;
  height:74px!important;
  margin:0 8px 8px!important;
  padding:5px 7px!important;
  border:4px solid #31505a!important;
  border-radius:3px 3px 8px 8px!important;
  background:linear-gradient(180deg,#d9dfd0,#c8d0bf)!important;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.48),
    inset 0 4px 8px rgba(75,86,70,.08),
    0 2px 0 rgba(255,255,255,.07),
    0 3px 4px rgba(0,0,0,.18)!important
}

/* Upper controls are compact pills; nav sits in a bright physical bezel. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck{
  grid-template-columns:37px 37px 37px 27px 27px!important;
  grid-template-rows:24px 12px!important;
  column-gap:5px!important;
  row-gap:1px!important;
  margin:0 8px 6px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck>.si-model-key{
  min-height:22px!important;
  height:22px!important;
  border-radius:999px!important;
  padding:1px 2px!important;
  font-size:7px!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.18),
    0 2px 0 #17303a,
    0 3px 4px rgba(0,0,0,.22)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck>[data-action="second"]{
  background:linear-gradient(180deg,#b8df5c,#91bd3c)!important;
  border-color:#b8dc67!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-clear-legend{
  margin:-2px 0 0!important;
  color:#b7d45d!important;
  font-size:5.3px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck .si-model-navpad{
  width:54px!important;
  height:40px!important;
  border:2px solid #575259!important;
  border-radius:50%!important;
  outline:6px solid #eef0ef!important;
  outline-offset:0!important;
  background:
    radial-gradient(circle at 50% 50%,#443f45 0 18%,transparent 20%),
    conic-gradient(from 45deg,#6b646c,#38343a,#746c74,#39343a,#6b646c)!important;
  box-shadow:
    inset 0 1px 2px rgba(255,255,255,.18),
    inset 0 -2px 4px rgba(0,0,0,.3),
    0 2px 3px rgba(0,0,0,.28)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck .si-model-navpad:before{
  inset:6px 13px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-ref-control-deck .si-model-navpad:after{
  width:9px!important;
  height:9px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-navpad span{
  font-size:5px!important
}

/* Reference keypad rhythm: three small function rows, then larger lower keys. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad{
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-template-rows:22px 22px 22px 25px 25px 25px 25px!important;
  gap:7px 5px!important;
  margin:0 8px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key{
  min-height:0!important;
  height:100%!important;
  padding:1px 2px!important;
  border-radius:9px!important;
  font-size:7px!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.17),
    0 2px 0 #18313a,
    0 3px 3px rgba(0,0,0,.24)!important;
  position:relative!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="3"]{
  border-radius:999px!important;
  background:linear-gradient(180deg,#4c7381,#315966)!important;
  border-color:#597987!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="5"]{
  border-radius:999px!important;
  background:linear-gradient(180deg,#645d65,#484149)!important;
  border-color:#746e75!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-row="7"][data-ref-col="4"]{
  border-radius:7px 5px 7px 5px!important;
  background:linear-gradient(180deg,#faf9f6,#dfe2df)!important;
  border-color:#e5e8e6!important;
  color:#1b2226!important;
  font-size:9px!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="1"][data-ref-row="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="1"][data-ref-row="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="1"][data-ref-row="6"],
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-col="1"][data-ref-row="7"]{
  border-radius:999px!important;
  background:linear-gradient(180deg,#426b79,#2e5663)!important;
  border-color:#537783!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  border-radius:999px!important;
  background:linear-gradient(180deg,#f7f2f5,#dcd7db)!important;
  color:#27232a!important
}

/* Secondary legends sit visually above their primary key like the physical device. */
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-keypad>.si-model-key [class*="second"]{
  position:absolute!important;
  left:2px!important;
  top:-6px!important;
  width:max-content!important;
  max-width:calc(100% + 6px)!important;
  overflow:hidden!important;
  color:#b8d75f!important;
  font-size:4.6px!important;
  line-height:1!important;
  text-shadow:none!important;
  pointer-events:none!important
}

@media(max-width:430px){
  body.si-classroom-model.si-hifi-model.si-reference-layout .si-model-calculator{
    width:min(290px,calc(100vw - 4px))!important;
    padding:8px 26px 21px!important
  }
}
</style>

<style id="v55-17-reference-calculator-layout">
/* v55.17 — final reference-layout correction.
   Structure follows the classroom reference: 3-row upper control area around
   the nav pad, then a 6 x 5 lower keypad. SI branding is retained. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator{
  width:min(286px,calc(100vw - 8px))!important;
  max-width:286px!important;
  padding:7px 26px 23px!important;
  border:1px solid #d9dcdd!important;
  border-radius:17px 17px 61px 61px / 14px 14px 48px 48px!important;
  background:
    linear-gradient(90deg,
      #f2f3f2 0 6.4%,
      #d5dadb 6.4% 9%,
      #456d7b 9% 91%,
      #d5dadb 91% 93.6%,
      #f2f3f2 93.6% 100%)!important;
  clip-path:polygon(7% 0,93% 0,97.5% 1.8%,99.3% 8%,100% 82%,98.5% 91%,93% 97%,80% 100%,20% 100%,7% 97%,1.5% 91%,0 82%,.7% 8%,2.5% 1.8%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.98),
    inset 7px 0 10px rgba(255,255,255,.34),
    inset -7px 0 10px rgba(0,0,0,.075),
    0 16px 32px rgba(0,0,0,.3)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator:before{
  left:22px!important;
  right:22px!important;
  top:3px!important;
  bottom:13px!important;
  border-radius:10px 10px 47px 47px / 8px 8px 37px 37px!important;
  background:
    linear-gradient(180deg,#4c7482 0,#456f7d 31%,#3f6977 65%,#376271 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.11),
    inset 0 -12px 17px rgba(0,0,0,.12)!important
}

/* Reference-like model name / solar / maker / LCD stack. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate{
  min-height:27px!important;
  margin:0 10px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate b{
  font-size:12px!important;
  letter-spacing:.015em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate span{
  margin-top:1px!important;
  font-size:5.7px!important;
  font-style:italic!important;
  letter-spacing:.17em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-solar{
  width:88px!important;
  height:22px!important;
  margin:-1px auto 3px!important;
  border:1px solid #2c424b!important;
  border-radius:4px!important;
  background:
    repeating-linear-gradient(90deg,rgba(255,255,255,.022) 0 1px,transparent 1px 22px),
    linear-gradient(180deg,#454043,#2c2b2e)!important;
  box-shadow:
    inset 0 1px 3px rgba(0,0,0,.62),
    0 1px 0 rgba(255,255,255,.07)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar{
  height:13px!important;
  margin:0 13px 4px!important;
  font-size:5.3px!important;
  letter-spacing:.04em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar:before{
  width:11px!important;
  height:11px!important;
  font-size:4.2px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-lcd{
  min-height:80px!important;
  height:80px!important;
  margin:0 7px 7px!important;
  padding:6px 8px!important;
  border:4px solid #2f4d57!important;
  border-radius:3px 3px 9px 9px!important;
  background:linear-gradient(180deg,#d9ded1,#c8d0c1)!important;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.5),
    inset 0 5px 9px rgba(78,88,73,.08),
    0 2px 0 rgba(255,255,255,.07),
    0 3px 5px rgba(0,0,0,.2)!important
}

/* Three physical upper rows. Nav occupies columns 4-5 across rows 1-2. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck{
  position:relative!important;
  display:grid!important;
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-template-rows:22px 22px 22px!important;
  column-gap:5px!important;
  row-gap:7px!important;
  margin:0 7px 10px!important;
  padding:0!important;
  align-items:center!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck:after{
  content:"";
  position:absolute;
  z-index:0;
  right:-18px;
  top:-3px;
  width:96px;
  height:57px;
  border-radius:32px 0 0 32px;
  background:
    linear-gradient(90deg,#f3f4f3 0,#e2e5e5 73%,#d3d8d9 100%);
  box-shadow:
    inset 1px 0 0 rgba(255,255,255,.9),
    inset 0 -1px 0 rgba(0,0,0,.045);
  pointer-events:none
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>*{
  position:relative;
  z-index:1
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-model-key,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-ref-placeholder{
  min-width:0!important;
  min-height:21px!important;
  height:21px!important;
  padding:1px 2px!important;
  border:1px solid #56717c!important;
  border-radius:999px!important;
  background:linear-gradient(180deg,#50717e,#345762)!important;
  color:#f3f6f7!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.18),
    0 2px 0 #173039,
    0 3px 3px rgba(0,0,0,.22)!important;
  font:800 6.8px/.95 Arial,Helvetica,sans-serif!important;
  text-shadow:0 1px 0 rgba(0,0,0,.28)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>[data-action="second"]{
  background:linear-gradient(180deg,#b9df5b,#91bd3d)!important;
  border-color:#bfe16e!important;
  color:#152314!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-placeholder{
  opacity:.82;
  cursor:not-allowed
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad{
  grid-column:4 / 6!important;
  grid-row:1 / 3!important;
  width:72px!important;
  height:48px!important;
  margin:0!important;
  align-self:center!important;
  justify-self:center!important;
  border:2px solid #4d484f!important;
  border-radius:50%!important;
  outline:0!important;
  background:
    radial-gradient(circle at 50% 50%,#4b464c 0 18%,transparent 20%),
    conic-gradient(from 45deg,#716a71,#3d383e,#746d74,#3d383f,#716a71)!important;
  box-shadow:
    inset 0 1px 2px rgba(255,255,255,.18),
    inset 0 -2px 4px rgba(0,0,0,.3),
    0 2px 3px rgba(0,0,0,.3)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:before{
  inset:7px 17px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:after{
  width:10px!important;
  height:10px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-navpad span{
  font-size:5px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-clear-legend{
  display:none!important
}

/* Actual lower face is six rows by five columns. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad{
  display:grid!important;
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-template-rows:22px 22px 25px 25px 25px 26px!important;
  grid-auto-flow:row!important;
  gap:7px 5px!important;
  margin:0 7px!important;
  padding:0!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key{
  min-width:0!important;
  min-height:0!important;
  height:100%!important;
  padding:1px 2px!important;
  border-radius:999px!important;
  font-size:7px!important;
  line-height:.9!important;
  position:relative!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.17),
    0 2px 0 #18313a,
    0 3px 3px rgba(0,0,0,.24)!important
}

/* Function keys are teal; arithmetic operators are plum/charcoal. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-col="1"]{
  background:linear-gradient(180deg,#4d7481,#335b67)!important;
  border-color:#5b7b87!important;
  color:#f6f8f8!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="1"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="2"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="5"]{
  background:linear-gradient(180deg,#675f67,#49434b)!important;
  border-color:#777079!important;
  color:#fff!important;
  font-size:10px!important
}

/* White numeric block and white lower-right answer/enter caps. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="5"]{
  border-radius:8px 5px 8px 5px!important;
  background:linear-gradient(180deg,#faf9f7,#dfe2df)!important;
  border-color:#e7e9e7!important;
  color:#1b2226!important;
  text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"]{
  font-size:9.5px!important;
  font-weight:900!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="5"]{
  border-radius:999px!important;
  font-size:7px!important
}

/* Physical second-function legends live in the gap above each key. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key [class*="second"]{
  position:absolute!important;
  left:2px!important;
  top:-6px!important;
  color:#b9d663!important;
  font-size:4.5px!important;
  line-height:1!important;
  text-shadow:none!important;
  pointer-events:none!important
}

@media(max-width:430px){
  body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator{
    width:min(282px,calc(100vw - 4px))!important;
    padding:7px 25px 22px!important
  }
}
</style>
<script id="v55-17-reference-calculator-layout-script">
(function(){
  function actionOf(k){return String(k&&k.dataset&&k.dataset.action||'').toLowerCase()}
  function textOf(k){return String(k&&k.textContent||'').replace(/\s+/g,' ').trim().toLowerCase()}
  function blobOf(k){return actionOf(k)+' '+textOf(k)}
  function applyReferenceAccurateLayout(){
    if(!document.body)return;
    const calc=document.querySelector('.si-model-calculator');
    const keypad=document.querySelector('.si-model-keypad');
    const deck=document.querySelector('.si-ref-control-deck');
    if(!calc||!keypad||!deck)return;
    document.body.classList.add('si-reference-accurate');

    const legend=deck.querySelector('.si-ref-clear-legend');
    if(legend)legend.remove();
    deck.querySelectorAll('.si-ref-placeholder').forEach(function(p){p.remove()});

    const all=Array.from(new Set([
      ...deck.querySelectorAll('[data-action]'),
      ...keypad.querySelectorAll('[data-action]')
    ]));
    all.forEach(function(k){
      k.hidden=false;
      k.classList.remove('si-ref-hidden-clear');
      delete k.dataset.refRow;
      delete k.dataset.refCol;
      delete k.dataset.refRole;
      k.style.gridRow='';
      k.style.gridColumn='';
    });
    const used=new Set();
    function take(tests){
      const key=all.find(function(k){
        if(used.has(k))return false;
        const blob=blobOf(k);
        return tests.some(function(t){return t.test(blob)});
      })||null;
      if(key)used.add(key);
      return key;
    }
    function takeDigit(n){
      const target=String(n);
      const candidates=all.filter(function(k){return !used.has(k)});
      const key=candidates.find(function(k){
        const action=actionOf(k).replace(/[^a-z0-9]/g,'');
        return action==='digit'+target||action==='num'+target||action==='number'+target;
      })||candidates.find(function(k){
        const label=textOf(k);
        return label===target||label.indexOf(target+' ')===0;
      })||candidates.find(function(k){
        return textOf(k).split(/\\s+/).includes(target);
      })||null;
      if(key)used.add(key);
      return key;
    }
    function place(el,parent,row,col,rowSpan=1,colSpan=1){
      if(!el)return;
      parent.appendChild(el);
      el.style.gridRow=rowSpan>1?row+' / span '+rowSpan:String(row);
      el.style.gridColumn=colSpan>1?col+' / span '+colSpan:String(col);
      el.dataset.refRow=String(row);
      el.dataset.refCol=String(col);
    }
    function placeholder(label,row,col){
      const p=document.createElement('button');
      p.type='button';
      p.disabled=true;
      p.className='si-ref-placeholder';
      p.textContent=label;
      p.title=label+' position from the physical reference; not available in this SI build';
      p.setAttribute('aria-label',p.title);
      place(p,deck,row,col);
      return p;
    }

    const second=take([/\bsecond\b|\b2nd\b/]);
    const mode=take([/\bmode\b/]);
    const del=take([/delete|\bdel\b/]);
    const log=take([/\blog\b/]);
    const prb=take([/\bprb\b|probab/]);
    const data=take([/\bdata\b/]);
    const ln=take([/\bln\b|natural.?log/]);
    const frac=take([/fraction|frac|n\/?d/]);
    const ee=take([/\bee\b|exponent|sci.?notation|x10/]);
    const table=take([/\btable\b/]);
    const clear=take([/\bclear\b/]);
    const eKey=take([/\be\b|euler|constant.?e/]);

    place(second,deck,1,1);
    place(mode,deck,1,2);
    place(del,deck,1,3);
    place(log,deck,2,1);
    if(prb)place(prb,deck,2,2);else placeholder('prb',2,2);
    if(data)place(data,deck,2,3);else placeholder('data',2,3);
    place(ln,deck,3,1);
    place(frac,deck,3,2);
    place(ee,deck,3,3);
    place(table||eKey,deck,3,4);
    place(clear,deck,3,5);

    const nav=calc.querySelector('.si-model-navpad');
    if(nav){
      deck.appendChild(nav);
      nav.style.gridRow='1 / span 2';
      nav.style.gridColumn='4 / span 2';
    }

    const rows=[
      [
        take([/\bpi\b|π/]),
        take([/\bsin\b/]),
        take([/\bcos\b/]),
        take([/\btan\b/]),
        take([/divide|÷/])
      ],
      [
        take([/power|x\^|\^/]),
        take([/reciprocal|1\s*\/\s*x/]),
        take([/lparen|left.?paren|\(/]),
        take([/rparen|right.?paren|\)/]),
        take([/multiply|×|\*/])
      ],
      [
        take([/square|x²|x2/]),
        takeDigit(7),takeDigit(8),takeDigit(9),
        take([/subtract|minus|−/])
      ],
      [
        take([/variables?|xyz|abc/])||take([/sqrt|root|√/]),
        takeDigit(4),takeDigit(5),takeDigit(6),
        take([/\badd\b|plus|\+/])
      ],
      [
        take([/\bsto\b|store/]),
        takeDigit(1),takeDigit(2),takeDigit(3),
        take([/f.?[↔<>].?d|toggle.?frac|decimal.?fraction|answer.?toggle/])
      ],
      [
        take([/\bon\b|power.?on/])||take([/\bans\b|answer/]),
        takeDigit(0),
        take([/decimal|\./]),
        take([/negate|sign|\(−\)|\(-\)/]),
        take([/enter|equals|=/])
      ]
    ];

    rows.forEach(function(rowKeys,r){
      rowKeys.forEach(function(key,c){
        if(!key)return;
        place(key,keypad,r+1,c+1);
        if(r===5&&c===4)key.dataset.refRole='enter';
      });
    });

    /* Extra SI functions must never occupy an already-mapped physical key cell.
       Keep them in the DOM for the full standalone tool, but remove them from the
       reference face so the compact modeling layout cannot overlap. */
    const leftovers=all.filter(function(k){return !used.has(k)});
    leftovers.forEach(function(key){
      key.classList.add('si-ref-extra-key');
      key.hidden=true;
      key.style.gridRow='';
      key.style.gridColumn='';
      delete key.dataset.refRow;
      delete key.dataset.refCol;
    });

    const plate=calc.querySelector('.si-model-plate');
    if(plate)plate.innerHTML='<div><b>SI-30XS</b><span>MULTIVIEW</span></div>';
    const brand=calc.querySelector('.si-model-brandbar');
    if(brand)brand.textContent='SI MOTHERSHIP';
    keypad.dataset.refPhysicalMapped='2';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyReferenceAccurateLayout,{once:true});
  else applyReferenceAccurateLayout();
})();
</script>

<style id="v55-18-calculator-reference-polish">
/* v55.18 — visual-only physical-reference polish. Mapping and engine behavior unchanged. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator{
  width:min(288px,calc(100vw - 8px))!important;
  max-width:288px!important;
  padding:7px 27px 24px!important;
  border-color:#d7dadb!important;
  border-radius:18px 18px 62px 62px / 14px 14px 49px 49px!important;
  background:linear-gradient(90deg,#f7f8f7 0 5.2%,#e9ebeb 5.2% 7.7%,#c5cbcc 7.7% 9.2%,#466f7d 9.2% 90.8%,#c5cbcc 90.8% 92.3%,#e9ebeb 92.3% 94.8%,#f7f8f7 94.8% 100%)!important;
  clip-path:polygon(7.5% 0,92.5% 0,96.8% 1.5%,99% 6.5%,100% 80%,98.8% 89.5%,95% 95%,86% 99%,72% 100%,28% 100%,14% 99%,5% 95%,1.2% 89.5%,0 80%,1% 6.5%,3.2% 1.5%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.98),inset 8px 0 12px rgba(255,255,255,.38),inset -8px 0 12px rgba(0,0,0,.085),0 13px 30px rgba(0,0,0,.26)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator:before{
  left:23px!important;right:23px!important;top:3px!important;bottom:13px!important;
  border-radius:11px 11px 48px 48px / 8px 8px 38px 38px!important;
  background:linear-gradient(180deg,#4f7886 0,#466f7e 28%,#406b79 63%,#376372 100%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -11px 18px rgba(0,0,0,.13),inset 0 0 18px rgba(0,0,0,.035)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate{
  min-height:28px!important;margin:0 12px 1px!important;padding-top:1px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate b{
  color:#f3f5f5!important;font-size:12.5px!important;font-weight:900!important;letter-spacing:.015em!important;text-shadow:0 1px 0 rgba(0,0,0,.24)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate span{
  color:#dce5e8!important;font-size:5.8px!important;font-style:italic!important;letter-spacing:.18em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-solar{
  width:91px!important;height:23px!important;margin:-1px auto 3px!important;border:1px solid #27383e!important;border-radius:3px!important;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 22px),linear-gradient(180deg,#3d3d40 0,#252629 100%)!important;
  box-shadow:inset 0 2px 4px rgba(0,0,0,.65),inset 0 -1px 0 rgba(255,255,255,.035),0 1px 0 rgba(255,255,255,.07)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar{
  height:12px!important;margin:0 16px 4px!important;border-radius:2px!important;background:transparent!important;color:#eef2f2!important;
  font-size:5.1px!important;font-weight:800!important;letter-spacing:.035em!important;box-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar:before{
  background:#f2f4f3!important;color:#416c7b!important;border:0!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-lcd{
  min-height:80px!important;height:80px!important;margin:0 6px 8px!important;padding:6px 8px!important;
  border:5px solid #2e4a53!important;border-bottom-width:6px!important;border-radius:4px 4px 10px 10px!important;
  background:linear-gradient(180deg,#d9ddd0 0,#cbd2c4 100%)!important;color:#222c28!important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.48),inset 0 5px 9px rgba(77,88,73,.07),0 1px 0 #6e858c,0 3px 4px rgba(0,0,0,.22)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck{
  grid-template-rows:21px 21px 21px!important;column-gap:5px!important;row-gap:7px!important;margin:0 7px 10px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck:after{
  right:-19px!important;top:-4px!important;width:98px!important;height:59px!important;border-radius:34px 0 0 34px!important;
  background:linear-gradient(90deg,#f6f7f6 0,#e9ebeb 70%,#d9ddde 100%)!important;
  box-shadow:inset 1px 0 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.045),-1px 0 0 rgba(183,190,192,.45)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-model-key,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-ref-placeholder{
  min-height:20px!important;height:20px!important;border-color:#58717a!important;background:linear-gradient(180deg,#557783 0,#355763 100%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 0 #173038,0 2px 3px rgba(0,0,0,.22)!important;font-size:6.6px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>[data-action="second"]{
  background:linear-gradient(180deg,#bde36a 0,#96c342 100%)!important;border-color:#cbe981!important;color:#15220e!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad{
  width:70px!important;height:47px!important;border:2px solid #504a50!important;outline:5px solid #eef0ef!important;outline-offset:0!important;
  background:radial-gradient(circle at 50% 50%,#48434a 0 18%,transparent 20%),conic-gradient(from 45deg,#766f76 0 12.5%,#423d43 12.5% 25%,#777077 25% 37.5%,#413c42 37.5% 50%,#777077 50% 62.5%,#413c42 62.5% 75%,#756e75 75% 87.5%,#413c42 87.5% 100%)!important;
  box-shadow:inset 0 1px 2px rgba(255,255,255,.19),inset 0 -2px 4px rgba(0,0,0,.31),0 2px 3px rgba(0,0,0,.3)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:before{inset:7px 16px!important;border-color:rgba(233,236,237,.29)!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:after{width:11px!important;height:11px!important;background:#454047!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad{
  grid-template-rows:21px 21px 25px 25px 25px 26px!important;gap:7px 5px!important;margin:0 7px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key{
  border-width:1px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 1px 0 #173039,0 2px 3px rgba(0,0,0,.22)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-col="1"]{
  background:linear-gradient(180deg,#537784 0,#355d69 100%)!important;border-color:#617f89!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="1"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="2"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="5"]{
  background:linear-gradient(180deg,#686169 0,#4b454d 100%)!important;border-color:#777078!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"]{
  background:linear-gradient(180deg,#fbfaf8 0,#e0e3e0 100%)!important;border-color:#e8eae8!important;border-radius:7px 5px 7px 5px!important;color:#1e2427!important;text-shadow:none!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  background:linear-gradient(180deg,#f9f7f8,#dddadd)!important;border-color:#ece8eb!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key [class*="second"]{
  top:-6px!important;color:#bfdc66!important;font-size:4.4px!important;font-weight:850!important;letter-spacing:.01em!important
}
</style>

<style id="v55-19-calculator-reference-fidelity">
/* v55.19 — visual-only physical-reference fidelity pass.
   Engine, shared-display privacy boundary, and stationary popup behavior are unchanged. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator{
  width:min(292px,calc(100vw - 8px))!important;
  max-width:292px!important;
  padding:6px 25px 23px!important;
  border-radius:19px 19px 66px 66px / 15px 15px 52px 52px!important;
  background:linear-gradient(90deg,#fafafa 0 5.6%,#e8eaea 5.6% 8.3%,#c4c9ca 8.3% 9.6%,#486f7d 9.6% 90.4%,#c4c9ca 90.4% 91.7%,#e8eaea 91.7% 94.4%,#fafafa 94.4% 100%)!important;
  clip-path:polygon(8.3% 0,91.7% 0,95.8% 1.2%,98.3% 5%,99.4% 75%,98.5% 87%,95.1% 94.5%,87.5% 98.6%,73% 100%,27% 100%,12.5% 98.6%,4.9% 94.5%,1.5% 87%,.6% 75%,1.7% 5%,4.2% 1.2%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator:before{
  left:22px!important;right:22px!important;top:3px!important;bottom:13px!important;
  border-radius:12px 12px 51px 51px / 9px 9px 41px 41px!important;
  background:linear-gradient(180deg,#507887 0,#486f7e 31%,#416a78 65%,#38616f 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate{min-height:27px!important;margin:0 10px 0!important;padding-top:1px!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate b{font-size:13px!important;letter-spacing:.01em!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate span{margin-top:1px!important;font-size:5.9px!important;letter-spacing:.21em!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-solar{
  width:89px!important;height:24px!important;margin:-1px auto 3px!important;border-radius:4px!important;
  border-color:#293b41!important;background:repeating-linear-gradient(90deg,rgba(255,255,255,.026) 0 1px,transparent 1px 22px),linear-gradient(180deg,#454044 0,#302d31 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar{height:13px!important;margin:0 13px 4px!important;font-size:5.3px!important;letter-spacing:.02em!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-lcd{
  min-height:79px!important;height:79px!important;margin:0 4px 9px!important;padding:6px 8px!important;
  border:5px solid #2f4f59!important;border-bottom-width:7px!important;border-radius:3px 3px 12px 12px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck{
  grid-template-columns:36px 36px 36px 31px 31px!important;grid-template-rows:20px 20px 20px!important;
  justify-content:space-between!important;column-gap:4px!important;row-gap:7px!important;margin:0 5px 11px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck:after{
  right:-20px!important;top:-4px!important;width:96px!important;height:58px!important;border-radius:35px 0 0 35px!important;
  background:linear-gradient(90deg,#fbfbfa 0,#efefee 60%,#dadddd 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-model-key,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-ref-placeholder{
  min-height:20px!important;height:20px!important;padding:1px 2px!important;border-radius:999px!important;font-size:6.8px!important;line-height:1!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad{
  width:68px!important;height:46px!important;border:2px solid #504a50!important;border-radius:50%!important;
  outline:5px solid #f1f1ef!important;outline-offset:1px!important;transform:translate(2px,1px)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:before{inset:7px 15px!important;border-radius:50%!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad{
  grid-template-columns:repeat(5,minmax(0,1fr))!important;grid-template-rows:20px 20px 24px 25px 25px 27px!important;
  gap:8px 6px!important;margin:0 5px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key{padding:1px 2px!important;font-size:7.4px!important;line-height:1!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-col="1"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-col="5"]{border-radius:999px!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"]{
  border-radius:7px 6px 8px 6px!important;font-size:11.5px!important;font-weight:900!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  border-radius:999px!important;background:linear-gradient(180deg,#f8f4f7 0,#ddd8dc 100%)!important;font-size:7px!important;font-weight:850!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key [class*="second"]{
  top:-7px!important;color:#bfdc66!important;font-size:4.2px!important;font-weight:900!important;letter-spacing:.015em!important
}
</style>

<style id="v55-21-calculator-screenshot-correction">
/* v55.21 — corrective visual pass based on the actual popup screenshot.
   Visual proportions only; calculator engine, privacy boundaries, and popup behavior remain unchanged. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator{
  width:min(288px,calc(100vw - 8px))!important;
  max-width:288px!important;
  padding:7px 25px 22px!important;
  border-radius:18px 18px 60px 60px / 14px 14px 47px 47px!important;
  background:linear-gradient(90deg,
    #fbfbfb 0 5.8%,#e7e9e9 5.8% 8.6%,#c1c7c9 8.6% 10%,
    #486f7d 10% 90%,
    #c1c7c9 90% 91.4%,#e7e9e9 91.4% 94.2%,#fbfbfb 94.2% 100%)!important;
  clip-path:polygon(8.7% 0,91.3% 0,95.8% 1.2%,98.2% 4.5%,99.2% 73%,98.6% 86.8%,96% 93.2%,90.8% 97.1%,82% 99.1%,68% 100%,32% 100%,18% 99.1%,9.2% 97.1%,4% 93.2%,1.4% 86.8%,.8% 73%,1.8% 4.5%,4.2% 1.2%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.98),inset 10px 0 14px rgba(255,255,255,.44),inset -10px 0 14px rgba(0,0,0,.08),0 14px 30px rgba(0,0,0,.25)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-calculator:before{
  left:23px!important;right:23px!important;top:3px!important;bottom:12px!important;
  border-radius:11px 11px 47px 47px / 8px 8px 37px 37px!important;
  background:linear-gradient(180deg,#507887 0,#496f7e 29%,#426b79 61%,#396270 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate{
  min-height:27px!important;margin:0 11px 0!important;padding-top:1px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate b{
  font-size:13.4px!important;line-height:1!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-plate span{
  margin-top:2px!important;font-size:6px!important;letter-spacing:.22em!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-solar{
  width:89px!important;height:22px!important;margin:-1px auto 3px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-brandbar{
  height:12px!important;margin:0 15px 4px!important;font-size:5.3px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-lcd{
  min-height:78px!important;height:78px!important;margin:0 5px 8px!important;padding:6px 8px!important;
  border:5px solid #2f4f59!important;border-bottom-width:6px!important;border-radius:4px 4px 10px 10px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck{
  grid-template-columns:40px 40px 40px 31px 31px!important;
  grid-template-rows:20px 20px 20px!important;
  column-gap:5px!important;row-gap:6px!important;margin:0 5px 8px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck:after{
  right:-21px!important;top:-5px!important;width:99px!important;height:64px!important;border-radius:38px 0 0 38px!important;
  background:linear-gradient(90deg,#fcfcfb 0,#efefee 61%,#d9dddd 100%)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-model-key,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck>.si-ref-placeholder{
  min-height:20px!important;height:20px!important;padding:1px 2px!important;border-radius:999px!important;font-size:6.8px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad{
  width:70px!important;height:49px!important;outline:6px solid #f1f1ef!important;outline-offset:1px!important;
  transform:translate(3px,2px)!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck .si-model-navpad:before{
  inset:8px 16px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad{
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-template-rows:21px 21px 28px 29px 29px 30px!important;
  column-gap:5px!important;row-gap:7px!important;margin:0 5px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key{
  padding:1px 2px!important;font-size:7.3px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"][data-ref-col="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="2"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"][data-ref-col="4"]{
  border-radius:7px 5px 7px 5px!important;font-size:10.8px!important;font-weight:900!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key small,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .secondary,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key .alt,
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-key [class*="second"]{
  top:-6px!important;font-size:4.2px!important;font-weight:900!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  font-size:7.2px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-navpad{display:none!important}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-control-deck:after{display:none!important}
</style>
"""

CALCULATOR_POPUP_STYLE = r"""
<style id="v55-6-calculator-popup-window">
html.si-calculator-popup{
  margin:0!important;
  padding:0!important;
  background:#10171c!important;
  overflow:hidden!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode{
  display:block!important;
  align-items:initial!important;
  justify-content:initial!important;
  min-width:0!important;
  width:0!important;
  max-width:none!important;
  min-height:0!important;
  height:0!important;
  margin:0!important;
  padding:0!important;
  overflow:visible!important;
  background:#10171c!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-calculator{
  display:block!important;
  width:286px!important;
  max-width:286px!important;
  margin:0!important;
  padding:7px 26px 23px!important;
  transform:scale(var(--si-popup-scale,.88))!important;
  transform-origin:top left!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.75),
    inset 0 -12px 22px rgba(56,74,82,.18)!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-lcd{min-height:80px!important;height:80px!important}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-lcd,
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-lcd *{
  font-size:1.05em!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-key{min-height:0!important}
</style>
<style id="v55-22-calculator-popup-fit">
/* v55.22 — popup-only fit guard and non-overlapping numeric row geometry. */
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad{
  grid-template-rows:21px 21px 28px 29px 29px 30px!important;
  row-gap:7px!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad>.si-model-key[data-ref-row="3"],
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad>.si-model-key[data-ref-row="4"],
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad>.si-model-key[data-ref-row="5"],
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad>.si-model-key[data-ref-row="6"]{
  min-height:0!important;
  height:100%!important;
  overflow:visible!important
}
</style>

<style id="v55-23-calculator-key-alignment">
/* v55.23 — lower-face alignment only; body scale and popup sizing stay v55.22. */
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad{
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  column-gap:6px!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="3"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="4"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="5"],
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-row="6"]{
  width:100%!important;max-width:none!important;justify-self:stretch!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-col="5"]{
  background:linear-gradient(180deg,#5a6870 0,#384b54 100%)!important;
  border-color:#6f8188!important;color:#fff!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-model-keypad>.si-model-key[data-ref-role="enter"]{
  background:linear-gradient(180deg,#f8f7f3 0,#d9ddda 100%)!important;
  border-color:#eceeeb!important;color:#182329!important
}
body.si-classroom-model.si-hifi-model.si-reference-layout.si-reference-accurate .si-ref-extra-key{
  display:none!important
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-calculator{
  margin-bottom:8px!important
}
</style>
<style id="v55-8-calculator-bare-popup">
/* Popup mode contains only the physical calculator; Mothership tool-page chrome is removed. */
html.si-calculator-popup,
html.si-calculator-popup body{
  scrollbar-width:none!important
}
html.si-calculator-popup::-webkit-scrollbar,
html.si-calculator-popup body::-webkit-scrollbar{
  display:none!important
}
</style>
<style id="v56-9-calculator-popup-geometry">
/* Only the real physical calculator belongs in the pop-out. Marking the
   other nodes [hidden] is not sufficient: several upstream app components
   explicitly override display with !important, including the top toolbar. */
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode > :not(.si-model-calculator){
  display:none!important;
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode{
  display:block!important;
  /* The legacy popup sets body width/height to ZERO. Combining that with
     overflow:hidden clipped the entire calculator on actual Windows Chrome,
     even though DOM bounding-box tests still reported every key present. */
  box-sizing:border-box!important;
  position:relative!important;
  width:100vw!important;
  max-width:100vw!important;
  height:100vh!important;
  min-height:100vh!important;
  margin:0!important;
  padding:0!important;
  overflow:hidden!important;
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode > .si-model-calculator{
  display:block!important;
  visibility:visible!important;
  opacity:1!important;
}
/* The reference keypad is mapped into SEVEN physical rows by
   applyPhysicalKeyMap(). The previous popup CSS only declared six rows,
   pushing row seven into an auto track and overlapping the number keys. */
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad{
  display:grid!important;
  grid-template-columns:repeat(5,minmax(0,1fr))!important;
  grid-template-rows:22px 22px 24px 31px 31px 31px 32px!important;
  grid-auto-rows:32px!important;
  grid-auto-flow:row!important;
  row-gap:7px!important;
  column-gap:5px!important;
  align-content:start!important;
  overflow:visible!important;
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad > .si-model-key{
  min-height:0!important;
  height:100%!important;
  max-height:100%!important;
  box-sizing:border-box!important;
  margin:0!important;
  align-self:stretch!important;
}
body.si-classroom-model.si-hifi-model.si-calculator-popup-mode .si-model-keypad > .si-model-key[data-ref-row="7"]{
  grid-row:7!important;
}
</style>
<script id="v55-6-calculator-popup-window-script">
(function(){
  const preferredScale=.82;
  /* The original scientific calculator renders 20 legacy keypad buttons
     without data-action attributes. The reference mapping separately places
     11 scientific buttons; unpositioned legacy keys then auto-flow into
     occupied cells. Arrange every existing button exactly once instead.
     Do not clone/replace buttons: retain all original click handlers. */
  function arrangePopupKeys(){
    const pad=document.querySelector(".si-model-keypad");
    if(!pad || pad.dataset.siAllKeysMapped==="1")return;
    const raw=[...pad.children].filter(el=>el.tagName==="BUTTON"&&!el.dataset.refRow);
    const places=[
      [1,1],[2,5],[1,5],[2,4],[3,5],
      [4,2],[4,3],[4,4],[4,5],
      [5,2],[5,3],[5,4],[5,5],
      [6,2],[6,3],[6,4],
      [3,2],[7,2],[7,3],[3,3]
    ];
    if(raw.length!==places.length)return;
    for(let i=0;i<raw.length;i++){
      const el=raw[i],pair=places[i];
      el.dataset.refRow=String(pair[0]);
      el.dataset.refCol=String(pair[1]);
      el.style.gridRow=String(pair[0]);
      el.style.gridColumn=String(pair[1]);
      el.classList.add("si-model-key");
      const label=(el.textContent||"").trim();
      if(/^[0-9]$/.test(label)||label===".")el.dataset.modelGroup="number";
      else if(/[+−×÷]/.test(label)&&label.length<=2)el.dataset.modelGroup="operator";
      else el.dataset.modelGroup="function";
    }
    const convert=pad.querySelector('[data-action="convert"][data-ref-row]');
    if(convert){
      convert.dataset.refRow="7";
      convert.dataset.refCol="5";
      convert.style.gridRow="7";
      convert.style.gridColumn="5";
    }
    pad.dataset.siAllKeysMapped="1";
  }
  let lastScale=0;
  function isolateCalculator(){
    if(!document.body)return null;
    document.documentElement.classList.add('si-calculator-popup');
    document.body.classList.add('si-calculator-popup-mode');
    const calc=document.querySelector('.si-model-calculator');
    if(!calc)return null;
    if(calc.parentElement!==document.body)document.body.appendChild(calc);
    Array.from(document.body.children).forEach(function(child){
      if(child!==calc)child.hidden=true;
    });
    return calc;
  }
  function visualBounds(calc){
    const base=calc.getBoundingClientRect();
    let left=base.left,top=base.top,right=base.right,bottom=base.bottom;
    Array.from(calc.querySelectorAll('*')).forEach(function(el){
      const style=getComputedStyle(el);
      if(style.display==='none'||style.visibility==='hidden')return;
      const r=el.getBoundingClientRect();
      if(r.width<=0&&r.height<=0)return;
      left=Math.min(left,r.left);top=Math.min(top,r.top);
      right=Math.max(right,r.right);bottom=Math.max(bottom,r.bottom);
    });
    return {width:Math.max(1,right-left),height:Math.max(1,bottom-top)};
  }
  function fitCalculatorInsideWindow(){
    const calc=isolateCalculator();
    if(!calc)return;
    calc.style.setProperty('--si-popup-scale',String(preferredScale));
    const bounds=visualBounds(calc);
    const usableW=Math.max(1,window.innerWidth-4);
    const usableH=Math.max(1,window.innerHeight-4);
    const ratio=Math.min(1,usableW/bounds.width,usableH/bounds.height);
    const scale=Math.max(.36,preferredScale*ratio*.975);
    if(Math.abs(scale-lastScale)<.003){
      /* Measurement resets the temporary scale to preferredScale; restore
         the last fitted value rather than leaving the popup oversized. */
      calc.style.setProperty('--si-popup-scale',String(lastScale));
      return;
    }
    lastScale=scale;
    calc.style.setProperty('--si-popup-scale',String(scale));
  }
  function boot(){
    try{window.opener=null}catch(e){}
    arrangePopupKeys();
    isolateCalculator();
    fitCalculatorInsideWindow();
    requestAnimationFrame(function(){
      fitCalculatorInsideWindow();
      requestAnimationFrame(fitCalculatorInsideWindow);
    });
    /* Final layout scripts can move keys after DOMContentLoaded. Re-measure a few
       times after settling; these are finite checks, not a resize/observer loop. */
    setTimeout(fitCalculatorInsideWindow,60);
    setTimeout(fitCalculatorInsideWindow,180);
    setTimeout(fitCalculatorInsideWindow,420);
    window.addEventListener('load',fitCalculatorInsideWindow,{once:true});
    window.addEventListener('resize',fitCalculatorInsideWindow);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
</script>
"""


PUBLIC_STORAGE_KEYS = {
    "siMothership.customAvatars.v1",
    "siMothership.rosterSets.v1",
    "siMothership.activeRosterSet.v1",
}

PERSISTED_STORAGE_KEYS = {
    "siMothership.customAvatars.v1",
    "siMothership.rosterSets.v1",
    "siMothership.activeRosterSet.v1",
    "siMothership.presentations.v1",
    "siMothership.vectorActivities.v1",
    "siMothership.boardSessions.v1",
    "siMothership.orbitActivities.v1",
    "siMothership.pixelRevealActivities.v1",
    "siMothership.sketchWordPacks.v1",
    "siMothership.starwheelPuzzlePacks.v1",
    "siMothership.appShortcuts.v1",
    "siMothership.activityPresets.v1",
    "siMothership.recentActivities.v1",
    "siMothership.sessionHistory.v1",
    "siMothership.imageLibrary.v1",
    "siMothership.matchSets.v1",
    "siMothership.bingoSets.v1",
    "siMothership.crewSurveyBoards.v1",
    "siMothership.crewSurveyGames.v1",
    "siMothership.millionGames.v1",
    "siMothership.millionDraft.v1",
    "siMothership.wordGridLibrary.v1",
    "siMothership.dominoesGames.v1",
    "siMothership.fourInLineGames.v1",
    "siMothership.spotlight.activities.v1",
    "siMothership.randomizerSets.v1",
}

CLIENTS: set[web.WebSocketResponse] = set()
CLIENT_META: dict[web.WebSocketResponse, dict] = {}
LATEST_STATE: Optional[dict] = None
CURRENT_JOIN_CODE = ""
CURRENT_SESSION_ID = ""


def db() -> sqlite3.Connection:
    con = sqlite3.connect(DB_PATH, timeout=15)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    con.execute("PRAGMA busy_timeout=15000")
    return con


def init_db() -> None:
    global LATEST_STATE, CURRENT_JOIN_CODE, CURRENT_SESSION_ID
    with db() as con:
        con.execute("PRAGMA journal_mode=WAL")
        con.execute(
            """CREATE TABLE IF NOT EXISTS server_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )"""
        )
        con.execute(
            """CREATE TABLE IF NOT EXISTS teacher_kv (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at REAL NOT NULL
            )"""
        )
        con.execute(
            """CREATE TABLE IF NOT EXISTS runtime (
                id INTEGER PRIMARY KEY CHECK(id=1),
                join_code TEXT NOT NULL,
                session_id TEXT,
                state_json TEXT,
                updated_at REAL NOT NULL
            )"""
        )
        cols = {r[1] for r in con.execute("PRAGMA table_info(runtime)").fetchall()}
        if "session_id" not in cols:
            con.execute("ALTER TABLE runtime ADD COLUMN session_id TEXT")
        row = con.execute("SELECT join_code,session_id,state_json FROM runtime WHERE id=1").fetchone()
        if row is None:
            CURRENT_JOIN_CODE = new_join_code()
            CURRENT_SESSION_ID = new_session_id()
            con.execute(
                "INSERT INTO runtime(id,join_code,session_id,state_json,updated_at) VALUES(1,?,?,?,?)",
                (CURRENT_JOIN_CODE, CURRENT_SESSION_ID, None, time.time()),
            )
            LATEST_STATE = None
        else:
            CURRENT_JOIN_CODE = row["join_code"]
            CURRENT_SESSION_ID = row["session_id"] or new_session_id()
            if not row["session_id"]:
                con.execute("UPDATE runtime SET session_id=? WHERE id=1", (CURRENT_SESSION_ID,))
            try:
                LATEST_STATE = json.loads(row["state_json"]) if row["state_json"] else None
            except Exception:
                LATEST_STATE = None


def new_join_code() -> str:
    return "".join(secrets.choice(JOIN_ALPHABET) for _ in range(4))


def new_session_id() -> str:
    return secrets.token_urlsafe(9)


def save_runtime_state(state: Optional[dict]) -> None:
    global LATEST_STATE
    LATEST_STATE = state
    payload = json.dumps(state, separators=(",", ":")) if state is not None else None
    with db() as con:
        con.execute(
            "UPDATE runtime SET state_json=?,updated_at=? WHERE id=1",
            (payload, time.time()),
        )


def rotate_session() -> str:
    global CURRENT_JOIN_CODE, CURRENT_SESSION_ID, LATEST_STATE
    CURRENT_JOIN_CODE = new_join_code()
    CURRENT_SESSION_ID = new_session_id()
    LATEST_STATE = None
    with db() as con:
        con.execute(
            "UPDATE runtime SET join_code=?,session_id=?,state_json=NULL,updated_at=? WHERE id=1",
            (CURRENT_JOIN_CODE, CURRENT_SESSION_ID, time.time()),
        )
    return CURRENT_JOIN_CODE




def _student_by_identity(state: dict, token: str = "", name: str = "") -> Optional[dict]:
    students = state.get("students") if isinstance(state, dict) else None
    if not isinstance(students, list):
        return None
    if token:
        for st in students:
            if isinstance(st, dict) and str(st.get("studentToken", "")) == token:
                return st
    if name:
        for st in students:
            if isinstance(st, dict) and str(st.get("n", "")) == name:
                return st
    return None


def _state_for_role(state: dict, role: str, token: str = "", name: str = "") -> dict:
    """Return the classroom state appropriate for one connected client.

    Teacher sockets receive the canonical state. Shared screens never receive
    teacher-private inbox payloads. Student sockets receive only their own
    private messages/photos/responses while retaining the common classroom and
    activity state needed to render the experience.
    """
    if not isinstance(state, dict):
        return state
    if role == "teacher":
        return state

    out = copy.deepcopy(state)
    role = str(role or "")
    token = str(token or "")
    name = str(name or "")
    own = None
    if role == "student":
        # Student-private state requires the established token. Name-only fallback
        # is allowed only for legacy records that genuinely have no token.
        if token:
            own = _student_by_identity(out, token, "")
        if own is None and name:
            legacy = _student_by_identity(out, "", name)
            if isinstance(legacy, dict) and not str(legacy.get("studentToken") or ""):
                own = legacy
    own_name = str(own.get("n", "")) if isinstance(own, dict) else ""
    own_token = str(own.get("studentToken", "")) if isinstance(own, dict) else ""

    students = out.get("students", [])
    if isinstance(students, list):
        for st in students:
            if not isinstance(st, dict):
                continue
            is_self = role == "student" and (
                (own_token and str(st.get("studentToken", "")) == own_token)
                or (own_name and str(st.get("n", "")) == own_name)
            )
            if not is_self:
                st.pop("studentToken", None)
            if role == "student" and not is_self:
                st.pop("readyResponse", None)
                st.pop("emotion", None)
                st.pop("understanding", None)

    run = out.get("activityRun")
    if isinstance(run, dict) and str(run.get("activityId") or "") == "signal-sequence-game":
        redact_signal_sequence_state(out, role, own_name)
        # Include a server time anchor with each view-only state. Student
        # devices can align animation frames even when their clock is skewed.
        game = run.get("signalSequence")
        if isinstance(game, dict):
            game["serverTime"] = int(time.time() * 1000)
    if isinstance(run, dict) and str(run.get("activityId") or "") == "cosmic-cards-game":
        redact_cosmic_state(out, role, own_name)
    if isinstance(run, dict) and str(run.get("activityId") or "") == "dominoes-game":
        redact_dominoes_state(out, role, own_name)
    if isinstance(run, dict) and str(run.get("activityId") or "") == "starwheel-game":
        sw = run.get("starwheel")
        if isinstance(sw, dict):
            sw.pop("pendingSolve", None)
            sw.pop("lastRequestId", None)
        run.pop("starwheelRequest", None)

    # GAME SHOW PACK: non-teacher clients receive only display-safe/current-question state.
    if isinstance(run, dict) and str(run.get("activityId") or "") == "crew-survey-game":
        cfg = run.get("crewSurveyConfig")
        cs = run.get("crewSurvey")
        if isinstance(cfg, dict) and isinstance(cs, dict):
            revealed = set()
            for raw_index in cs.get("revealed", []) if isinstance(cs.get("revealed"), list) else []:
                try:
                    revealed.add(int(raw_index))
                except (TypeError, ValueError):
                    continue
            answers = cfg.get("answers") if isinstance(cfg.get("answers"), list) else []
            safe_answers = []
            for idx, answer in enumerate(answers):
                clean = copy.deepcopy(answer) if isinstance(answer, dict) else {}
                if idx not in revealed:
                    clean["text"] = ""
                    clean["value"] = 0
                safe_answers.append(clean)
            cfg["answers"] = safe_answers
            cs.pop("lastResponse", None)
            cs.pop("lastRequestIds", None)
            private_responses = cs.get("privateResponses") if isinstance(cs.get("privateResponses"), dict) else {}
            if role == "student" and own_name:
                cs["privateResponses"] = (
                    {own_name: copy.deepcopy(private_responses[own_name])}
                    if own_name in private_responses else {}
                )
                aac_students = cfg.get("aacStudents") if isinstance(cfg.get("aacStudents"), list) else []
                is_aac = own_name in aac_students
                cfg["aacStudents"] = [own_name] if is_aac else []
                if not is_aac:
                    cfg["aacVocab"] = []
            else:
                cs["privateResponses"] = {}
                cfg["aacStudents"] = []
                cfg["aacVocab"] = []

    if isinstance(run, dict) and str(run.get("activityId") or "") == "million-game":
        cfg = run.get("millionConfig")
        million = run.get("million")
        if isinstance(cfg, dict) and isinstance(million, dict):
            try:
                current_index = max(0, int(million.get("questionIndex", 0) or 0))
            except (TypeError, ValueError):
                current_index = 0
            questions = cfg.get("questions") if isinstance(cfg.get("questions"), list) else []
            safe_questions = []
            for idx, question in enumerate(questions):
                if idx == current_index and isinstance(question, dict):
                    clean = copy.deepcopy(question)
                    clean.pop("correct", None)
                    clean.pop("mothershipClue", None)
                    clean.pop("explanation", None)
                    safe_questions.append(clean)
                else:
                    safe_questions.append({"prompt": "", "choices": []})
            cfg["questions"] = safe_questions
            million.pop("lastRequestId", None)
            predictions = million.get("crewPredictions") if isinstance(million.get("crewPredictions"), dict) else {}
            poll_counts = {"A": 0, "B": 0, "C": 0, "D": 0}
            for answer in predictions.values():
                key = str(answer or "").upper()
                if key in poll_counts:
                    poll_counts[key] += 1
            if role == "shared" and million.get("pollVisible"):
                million["publicPollCounts"] = poll_counts
            else:
                million.pop("publicPollCounts", None)
            if role == "student" and own_name:
                million["crewPredictions"] = (
                    {own_name: copy.deepcopy(predictions[own_name])}
                    if own_name in predictions else {}
                )
                if str(million.get("pilot") or "") != own_name:
                    million["selectedAnswer"] = ""
            else:
                million["crewPredictions"] = {}
                million["selectedAnswer"] = ""

    # PIXEL REVEAL: an obscured image must not carry its solution or other
    # students' guesses in a non-teacher websocket payload. Hiding the answer
    # in HTML is not sufficient: a student can inspect received JSON.
    # Keep guess *keys* on the shared screen for the progress counter.
    if isinstance(run, dict) and str(run.get("activityId") or "") == "pixel-game":
        published = bool(run.get("pixelRevealAll") and run.get("pixelShowResults"))
        cfg = run.get("pixelConfig")
        if isinstance(cfg, dict) and not published:
            cfg.pop("answer", None)
            cfg.pop("acceptedAnswers", None)
        guesses = run.get("pixelGuesses")
        if isinstance(guesses, dict) and not published:
            if role != "student":
                run["pixelGuesses"] = {
                    str(student_name): {"at": guess.get("at")}
                    for student_name, guess in guesses.items()
                    if isinstance(guess, dict)
                }
            else:
                # Older saved spoken rounds may have stored the key as guess.
                # Preserve teacher evaluation, never echo that key to students.
                for guess in guesses.values():
                    if isinstance(guess, dict) and guess.get("source") == "verbal":
                        guess["guess"] = "Spoken answer"

    if isinstance(run, dict) and str(run.get("activityId") or "") == "match-game":
        match = run.get("match")
        cfg = run.get("matchConfig") if isinstance(run.get("matchConfig"), dict) else {}
        if isinstance(match, dict):
            consult = match.get("consult") if isinstance(match.get("consult"), dict) else {}
            suggestions = consult.get("suggestions") if isinstance(consult.get("suggestions"), dict) else {}
            if role == "student" and own_name:
                active_name = _match_active_name(out, run)
                own_team = _match_team_index(run, own_name)
                active_team = _match_team_index(run, active_name)
                if own_name == active_name:
                    consult["suggestions"] = copy.deepcopy(suggestions)
                elif bool(consult.get("open")) and own_team >= 0 and own_team == active_team:
                    consult["suggestions"] = {own_name: copy.deepcopy(suggestions[own_name])} if own_name in suggestions else {}
                else:
                    match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}
            elif role != "teacher":
                match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}

    if isinstance(run, dict) and str(run.get("activityId") or "") == "bingo-game":
        bingo = run.get("bingo")
        if isinstance(bingo, dict):
            cards = bingo.get("cards") if isinstance(bingo.get("cards"), dict) else {}
            marks = bingo.get("marks") if isinstance(bingo.get("marks"), dict) else {}
            results = bingo.get("claimResults") if isinstance(bingo.get("claimResults"), dict) else {}
            claims = bingo.get("claims") if isinstance(bingo.get("claims"), list) else []
            if role == "student" and own_name:
                bingo["cards"] = {own_name: copy.deepcopy(cards.get(own_name, []))}
                bingo["marks"] = {own_name: copy.deepcopy(marks.get(own_name, []))}
                bingo["claimResults"] = {own_name: copy.deepcopy(results[own_name])} if own_name in results else {}
                bingo["claims"] = [copy.deepcopy(x) for x in claims if isinstance(x, dict) and str(x.get("name") or "") == own_name]
            else:
                bingo["cards"] = {}
                bingo["marks"] = {}
                bingo["claimResults"] = {}
                bingo["claims"] = []

    if role != "student":
        # Shared/unknown non-teacher clients receive display-safe state only.
        out["buzz"] = []
        out["help"] = []
        out["helpMessages"] = []
        out["helpDeletedIds"] = []
        out["alerts"] = []
        out["photos"] = []
        return out

    out["buzz"] = [x for x in out.get("buzz", []) if x == own_name] if isinstance(out.get("buzz"), list) else []
    out["help"] = [x for x in out.get("help", []) if x == own_name] if isinstance(out.get("help"), list) else []
    out["alerts"] = [
        a for a in out.get("alerts", [])
        if isinstance(a, dict) and str(a.get("name", "")) == own_name
    ] if isinstance(out.get("alerts"), list) else []
    out["helpMessages"] = [
        m for m in out.get("helpMessages", [])
        if isinstance(m, dict) and str(m.get("name", "")) == own_name
    ] if isinstance(out.get("helpMessages"), list) else []
    out["helpDeletedIds"] = []
    out["photos"] = [
        p for p in out.get("photos", [])
        if isinstance(p, dict) and str(p.get("name", "")) == own_name
    ] if isinstance(out.get("photos"), list) else []

    run = out.get("activityRun")
    if isinstance(run, dict):
        if str(run.get("activityId") or "") == "starwheel-game":
            cfg = run.get("starwheelConfig")
            if isinstance(cfg, dict):
                cfg.pop("answer", None)
            run.pop("starwheelRequest", None)
        responses = run.get("responses")
        if isinstance(responses, dict):
            filtered = {}
            for slide_key, response_map in responses.items():
                if isinstance(response_map, dict) and own_name in response_map:
                    filtered[str(slide_key)] = {own_name: copy.deepcopy(response_map[own_name])}
                elif isinstance(response_map, dict):
                    filtered[str(slide_key)] = {}
            run["responses"] = filtered

        for field in ("vectorResponses", "orbitResponses", "pixelGuesses"):
            mapping = run.get(field)
            if isinstance(mapping, dict):
                run[field] = {own_name: copy.deepcopy(mapping[own_name])} if own_name in mapping else {}

        sketch = run.get("sketch")
        if isinstance(sketch, dict) and isinstance(sketch.get("guesses"), dict):
            guesses = sketch["guesses"]
            sketch["guesses"] = {own_name: copy.deepcopy(guesses[own_name])} if own_name in guesses else {}

    return out


async def _send_current_state(ws: web.WebSocketResponse) -> None:
    if LATEST_STATE is None:
        await ws.send_json({"type": "state_absent"})
        return
    meta = CLIENT_META.get(ws, {})
    await ws.send_json({
        "type": "state",
        "state": _state_for_role(
            LATEST_STATE,
            str(meta.get("role") or ""),
            str(meta.get("student_token") or ""),
            str(meta.get("student_name") or ""),
        ),
    })


def _sketch_normalize(value: object) -> str:
    text = str(value or "").lower().strip()
    text = re.sub(r"^(a|an|the)\s+", "", text)
    text = re.sub(r"[^a-z0-9 ]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def _sketch_auto_match(guess: object, word: object) -> bool:
    g = _sketch_normalize(guess)
    w = _sketch_normalize(word)
    return bool(g) and (g == w or g == w + "s" or g + "s" == w)


def _sketch_award_score(run: dict, name: str) -> None:
    cfg = run.get("sketchConfig") if isinstance(run.get("sketchConfig"), dict) else {}
    if not cfg.get("scoring"):
        return
    scores = run.setdefault("sketchScores", {"students": {}, "teams": {}})
    if not isinstance(scores, dict):
        scores = {"students": {}, "teams": {}}
        run["sketchScores"] = scores
    students = scores.setdefault("students", {})
    teams = scores.setdefault("teams", {})
    if not isinstance(students, dict):
        students = {}
        scores["students"] = students
    if not isinstance(teams, dict):
        teams = {}
        scores["teams"] = teams
    students[name] = max(0, int(students.get(name, 0) or 0)) + 1
    if str(cfg.get("mode") or "free") == "teams":
        assignments = cfg.get("teamAssignments") if isinstance(cfg.get("teamAssignments"), dict) else {}
        try:
            team = int(assignments.get(name, 0) or 0)
        except (TypeError, ValueError):
            team = 0
        if team > 0:
            key = str(team)
            teams[key] = max(0, int(teams.get(key, 0) or 0)) + 1


STARWHEEL_VALUES = (100, 200, 300, 400, 500, 750, 1000, 500)
STARWHEEL_SPECIALS = (
    ("power", "POWER SURGE"),
    ("shield", "SHIELD"),
    ("cargo", "CARGO"),
    ("wormhole", "WORMHOLE"),
    ("tax", "ALIEN TAX"),
)
STARWHEEL_VOWELS = {"A", "E", "I", "O", "U"}
STARWHEEL_CONSONANTS = set("BCDFGHJKLMNPQRSTVWXYZ")


def _starwheel_connected_students(state: dict) -> list[dict]:
    return [
        st for st in state.get("students", [])
        if isinstance(st, dict) and not st.get("offline") and str(st.get("n") or "")
    ]


def _starwheel_team_members(state: dict, run: dict, team_index: int) -> list[dict]:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    assignments = cfg.get("teamAssignments") if isinstance(cfg.get("teamAssignments"), dict) else {}
    team_number = int(team_index) + 1
    return [st for st in _starwheel_connected_students(state) if int(assignments.get(str(st.get("n")), 0) or 0) == team_number]


def _starwheel_active_pilot_name(state: dict, run: dict) -> str:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    sw = run.get("starwheel") if isinstance(run.get("starwheel"), dict) else {}
    students = _starwheel_connected_students(state)
    if not students:
        return ""
    if str(cfg.get("mode") or "teams") != "teams":
        try:
            idx = int(sw.get("freePilotIndex", 0) or 0) % len(students)
        except (TypeError, ValueError):
            idx = 0
        return str(students[idx].get("n") or "")

    try:
        count = max(2, min(4, int(cfg.get("teamCount", 2) or 2)))
        active = int(sw.get("activeTeam", 0) or 0) % count
    except (TypeError, ValueError):
        count, active = 2, 0
    members = _starwheel_team_members(state, run, active)
    if not members:
        for step in range(1, count + 1):
            candidate = (active + step) % count
            candidate_members = _starwheel_team_members(state, run, candidate)
            if candidate_members:
                active, members = candidate, candidate_members
                sw["activeTeam"] = active
                break
    if not members:
        return ""
    indexes = sw.setdefault("pilotIndexes", {})
    try:
        idx = int(indexes.get(str(active), 0) or 0) % len(members)
    except (TypeError, ValueError):
        idx = 0
    return str(members[idx].get("n") or "")


def _starwheel_score_bucket(run: dict, name: str) -> tuple[dict, str]:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    sw = run.setdefault("starwheel", {})
    scores = sw.setdefault("scores", {"students": {}, "teams": {}})
    students = scores.setdefault("students", {})
    teams = scores.setdefault("teams", {})
    if str(cfg.get("mode") or "teams") == "teams":
        try:
            team = int(sw.get("activeTeam", 0) or 0)
        except (TypeError, ValueError):
            team = 0
        return teams, str(team)
    return students, name


def _starwheel_adjust_score(run: dict, name: str, delta: int) -> int:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    if not cfg.get("scoring"):
        return 0
    bucket, key = _starwheel_score_bucket(run, name)
    try:
        current = int(bucket.get(key, 0) or 0)
    except (TypeError, ValueError):
        current = 0
    bucket[key] = max(0, current + int(delta))
    return int(bucket[key])


def _starwheel_status_key(run: dict, name: str) -> str:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    sw = run.get("starwheel") if isinstance(run.get("starwheel"), dict) else {}
    if str(cfg.get("mode") or "teams") == "teams":
        try:
            return str(int(sw.get("activeTeam", 0) or 0))
        except (TypeError, ValueError):
            return "0"
    return str(name or "")


def _starwheel_special_state(run: dict, field: str) -> dict:
    sw = run.setdefault("starwheel", {})
    mapping = sw.setdefault(field, {})
    if not isinstance(mapping, dict):
        mapping = {}
        sw[field] = mapping
    return mapping


def _starwheel_apply_special(state: dict, run: dict, name: str, kind: str, label: str) -> None:
    sw = run.get("starwheel") if isinstance(run.get("starwheel"), dict) else {}
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    key = _starwheel_status_key(run, name)
    power = _starwheel_special_state(run, "powerSurge")
    shields = _starwheel_special_state(run, "shields")
    sw["spinValue"] = None
    sw["spinLabel"] = label
    sw["lastSpecial"] = kind
    sw["stage"] = "ready"

    if kind == "power":
        power[key] = True
        sw["message"] = "POWER SURGE armed — the next correct consonant is worth ×2."
        return
    if kind == "shield":
        shields[key] = 1
        sw["message"] = "SHIELD online — the next Wormhole or Alien Tax is blocked."
        return
    if kind == "cargo":
        if cfg.get("scoring"):
            total = _starwheel_adjust_score(run, name, 500)
            sw["message"] = f"CARGO recovered — +500 Energy. Total: {total}."
        else:
            sw["message"] = "CARGO recovered — crew keeps control."
        return
    if kind in {"wormhole", "tax"}:
        try:
            shield_count = int(shields.get(key, 0) or 0)
        except (TypeError, ValueError):
            shield_count = 0
        if shield_count > 0:
            shields[key] = max(0, shield_count - 1)
            sw["message"] = f"SHIELD absorbed the {label}. Control stays here."
            return
        if kind == "wormhole":
            _starwheel_advance(state, run, False)
            sw["message"] = "WORMHOLE opened — control jumps to the next crew."
            return
        if cfg.get("scoring"):
            total = _starwheel_adjust_score(run, name, -250)
            sw["message"] = f"ALIEN TAX — 250 Energy removed. Total: {total}. Control passes."
        else:
            sw["message"] = "ALIEN TAX detected — no score is active, so no Energy was lost. Control passes."
        _starwheel_advance(state, run, False)


def _starwheel_advance(state: dict, run: dict, keep_team: bool) -> None:
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    sw = run.get("starwheel") if isinstance(run.get("starwheel"), dict) else {}
    students = _starwheel_connected_students(state)
    if not students:
        return
    if str(cfg.get("mode") or "teams") != "teams":
        try:
            sw["freePilotIndex"] = (int(sw.get("freePilotIndex", 0) or 0) + 1) % len(students)
        except (TypeError, ValueError):
            sw["freePilotIndex"] = 0
        return
    try:
        count = max(2, min(4, int(cfg.get("teamCount", 2) or 2)))
        team = int(sw.get("activeTeam", 0) or 0) % count
    except (TypeError, ValueError):
        count, team = 2, 0
    members = _starwheel_team_members(state, run, team)
    indexes = sw.setdefault("pilotIndexes", {})
    if members:
        try:
            indexes[str(team)] = (int(indexes.get(str(team), 0) or 0) + 1) % len(members)
        except (TypeError, ValueError):
            indexes[str(team)] = 0
    if not keep_team:
        for step in range(1, count + 1):
            candidate = (team + step) % count
            if _starwheel_team_members(state, run, candidate):
                sw["activeTeam"] = candidate
                break


def _starwheel_apply_request(state: dict, run: dict, name: str, request: dict) -> None:
    sw = run.get("starwheel") if isinstance(run.get("starwheel"), dict) else None
    cfg = run.get("starwheelConfig") if isinstance(run.get("starwheelConfig"), dict) else {}
    if not isinstance(sw, dict) or sw.get("solved"):
        return
    request_id = str(request.get("id") or "")[:120]
    if not request_id or request_id == str(sw.get("lastRequestId") or ""):
        return
    if str(request.get("name") or name) != name:
        return
    if _starwheel_active_pilot_name(state, run) != name:
        return
    sw["lastRequestId"] = request_id
    action = str(request.get("type") or "")
    value = str(request.get("value") or "").strip().upper()
    answer = str(cfg.get("answer") or "").upper()
    used = [str(x).upper() for x in sw.get("usedLetters", []) if str(x)]
    revealed = [str(x).upper() for x in sw.get("revealed", []) if str(x)]
    sw["usedLetters"] = used
    sw["revealed"] = revealed

    if action == "spin":
        if str(sw.get("stage") or "ready") != "ready" or sw.get("pendingSolve"):
            return
        if cfg.get("specialSectors"):
            sectors = [("number", value) for value in STARWHEEL_VALUES[:7]] + list(STARWHEEL_SPECIALS)
        else:
            sectors = [("number", value) for value in STARWHEEL_VALUES]
        index = secrets.randbelow(len(sectors))
        kind, payload = sectors[index]
        sw["spinIndex"] = index
        sw["spinNonce"] = int(sw.get("spinNonce", 0) or 0) + 1
        step = 360.0 / len(sectors)
        target = (360.0 - (index * step + step / 2.0)) % 360.0
        current_deg = float(sw.get("spinDeg", 0) or 0)
        sw["spinFromDeg"] = current_deg
        current_mod = current_deg % 360.0
        delta = (target - current_mod) % 360.0
        sw["spinDeg"] = current_deg + 720.0 + delta
        if kind == "number":
            spin_value = int(payload)
            sw["spinValue"] = spin_value
            sw["spinLabel"] = str(spin_value)
            sw["lastSpecial"] = ""
            sw["stage"] = "letter"
            sw["message"] = f"{name} spun {spin_value}. Choose a consonant."
        else:
            _starwheel_apply_special(state, run, name, str(kind), str(payload))
        return

    if action == "letter":
        if str(sw.get("stage") or "") != "letter" or value not in STARWHEEL_CONSONANTS or value in used:
            return
        used.append(value)
        occurrences = answer.count(value)
        if occurrences > 0 and value not in revealed:
            revealed.append(value)
        base_points = int(sw.get("spinValue", 0) or 0) * occurrences
        key = _starwheel_status_key(run, name)
        power = _starwheel_special_state(run, "powerSurge")
        multiplier = 1
        if occurrences > 0 and power.get(key):
            multiplier *= 2
            power[key] = False
        if occurrences > 0 and cfg.get("finalSignal"):
            multiplier *= 2
        points = base_points * multiplier
        if occurrences > 0 and cfg.get("scoring"):
            _starwheel_adjust_score(run, name, points)
        _starwheel_advance(state, run, occurrences > 0)
        sw["stage"] = "ready"
        sw["spinValue"] = None
        sw["spinLabel"] = ""
        boost = f" ×{multiplier}" if occurrences > 0 and multiplier > 1 else ""
        sw["message"] = (
            f"{value} appears {occurrences} time{'s' if occurrences != 1 else ''}. "
            + (f"{points} points{boost}. Crew keeps control." if occurrences > 0 and cfg.get("scoring")
               else f"Signal boost{boost}. Crew keeps control." if occurrences > 0
               else "No signal match. Control passes.")
        )
        return

    if action == "vowel":
        if str(sw.get("stage") or "ready") != "ready" or value not in STARWHEEL_VOWELS or value in used:
            return
        if cfg.get("scoring"):
            bucket, key = _starwheel_score_bucket(run, name)
            try:
                current_score = int(bucket.get(key, 0) or 0)
            except (TypeError, ValueError):
                current_score = 0
            if current_score < 250:
                sw["message"] = "Not enough Energy to buy a vowel."
                return
            bucket[key] = current_score - 250
        used.append(value)
        occurrences = answer.count(value)
        if occurrences > 0 and value not in revealed:
            revealed.append(value)
        _starwheel_advance(state, run, occurrences > 0)
        sw["stage"] = "ready"
        sw["spinLabel"] = ""
        sw["message"] = (
            f"Vowel {value} restored in {occurrences} position{'s' if occurrences != 1 else ''}. "
            + ("Crew keeps control." if occurrences > 0 else "No signal match. Control passes.")
        )
        return

    if action == "solve":
        if str(sw.get("stage") or "ready") not in {"ready", "letter"} or sw.get("pendingSolve"):
            return
        text = str(request.get("value") or "").strip()[:80]
        if not text:
            return
        try:
            team = int(sw.get("activeTeam", 0) or 0) if str(cfg.get("mode") or "teams") == "teams" else -1
        except (TypeError, ValueError):
            team = -1
        sw["pendingSolve"] = {"name": name, "text": text, "team": team, "at": request.get("at")}
        sw["solvePendingBy"] = name
        sw["stage"] = "solve_pending"
        sw["message"] = f"{name} submitted a Solve Signal. Mission Control is reviewing it."


def _crew_survey_active_name(run: dict, team: int) -> str:
    cs = run.get("crewSurvey") if isinstance(run.get("crewSurvey"), dict) else {}
    teams = cs.get("teams") if isinstance(cs.get("teams"), list) else [[], []]
    if team < 0 or team >= len(teams) or not isinstance(teams[team], list) or not teams[team]:
        return ""
    indexes = cs.get("activeIndexes") if isinstance(cs.get("activeIndexes"), list) else [0, 0]
    try:
        index = int(indexes[team] if team < len(indexes) else 0) % len(teams[team])
    except (TypeError, ValueError):
        index = 0
    return str(teams[team][index] or "")


def _crew_survey_team_for(run: dict, name: str) -> Optional[int]:
    cs = run.get("crewSurvey") if isinstance(run.get("crewSurvey"), dict) else {}
    teams = cs.get("teams") if isinstance(cs.get("teams"), list) else []
    for team_index, members in enumerate(teams[:2]):
        if isinstance(members, list) and name in [str(x) for x in members]:
            return team_index
    return None


def _crew_survey_apply_request(state: dict, run: dict, name: str, request: dict) -> None:
    cs = run.get("crewSurvey") if isinstance(run.get("crewSurvey"), dict) else None
    if not isinstance(cs, dict):
        return
    request_id = str(request.get("id") or "")[:120]
    if not request_id or str(request.get("name") or name) != name:
        return
    seen = cs.setdefault("lastRequestIds", {})
    if not isinstance(seen, dict):
        seen = {}
        cs["lastRequestIds"] = seen
    if str(seen.get(name) or "") == request_id:
        return
    seen[name] = request_id

    action = str(request.get("type") or "")
    if action == "buzz":
        buzzer = cs.get("buzzer") if isinstance(cs.get("buzzer"), dict) else {}
        eligible = [str(x) for x in buzzer.get("eligible", [])] if isinstance(buzzer.get("eligible"), list) else []
        if cs.get("stage") != "faceoff" or not buzzer.get("armed") or buzzer.get("winner") or name not in eligible:
            return
        # This handler executes inside one asyncio event loop. The first accepted
        # message clears armed before the next queued message can be accepted.
        buzzer["winner"] = name
        buzzer["armed"] = False
        buzzer["lockedAt"] = request.get("at") or int(time.time() * 1000)
        cs["buzzer"] = buzzer
        cs["message"] = f"{name} buzzed first."
        return

    if action == "answer":
        if str((run.get("crewSurveyConfig") or {}).get("answerMode") or "type") == "verbal":
            return  # Spoken answers are approved by the teacher; students cannot submit text.
        stage = str(cs.get("stage") or "faceoff")
        winner = str((cs.get("buzzer") or {}).get("winner") or "")
        team = _crew_survey_team_for(run, name)
        control_team = cs.get("controlTeam")
        allowed = stage == "faceoff" and winner == name
        if not allowed and team is not None:
            try:
                controlled = int(control_team) == int(team)
            except (TypeError, ValueError):
                controlled = False
            allowed = controlled and _crew_survey_active_name(run, team) == name and stage in {"play", "steal"}
        if not allowed:
            return
        answer = str(request.get("value") or "").strip()[:160]
        if not answer:
            return
        source = str(request.get("source") or "type").lower()
        if source not in {"aac", "type"}:
            source = "type"
        item = {"text": answer, "source": source, "at": request.get("at")}
        private_responses = cs.setdefault("privateResponses", {})
        if not isinstance(private_responses, dict):
            private_responses = {}
            cs["privateResponses"] = private_responses
        private_responses[name] = item
        cs["lastResponse"] = {"name": name, **item}


def _million_apply_request(state: dict, run: dict, name: str, request: dict) -> None:
    million = run.get("million") if isinstance(run.get("million"), dict) else None
    cfg = run.get("millionConfig") if isinstance(run.get("millionConfig"), dict) else {}
    if not isinstance(million, dict) or million.get("complete") or million.get("over"):
        return
    if run.get("phase") == "lobby":  # no student actions until teacher starts
        return
    request_id = str(request.get("id") or "")[:120]
    if not request_id or request_id == str(million.get("lastRequestId") or ""):
        return
    if str(request.get("name") or name) != name:
        return
    million["lastRequestId"] = request_id
    try:
        question_index = max(0, int(million.get("questionIndex", 0) or 0))
    except (TypeError, ValueError):
        question_index = 0
    questions = cfg.get("questions") if isinstance(cfg.get("questions"), list) else []
    if question_index >= len(questions) or not isinstance(questions[question_index], dict):
        return
    question = questions[question_index]
    valid_keys = {"A", "B", "C", "D"}
    eliminated = {str(x) for x in million.get("eliminated", [])} if isinstance(million.get("eliminated"), list) else set()
    action = str(request.get("type") or "")
    value = str(request.get("value") or "").strip()
    key = value.upper()

    if cfg.get("answerMode") == "verbal":
        return  # Teacher selects and approves spoken MILLION answers.

    if action == "predict":
        if million.get("revealed") or key not in valid_keys or key in eliminated:
            return
        predictions = million.setdefault("crewPredictions", {})
        if isinstance(predictions, dict):
            predictions[name] = key
        return

    if str(million.get("pilot") or "") != name:
        return

    if action == "select":
        if million.get("revealed") or million.get("lockedAnswer") or key not in valid_keys or key in eliminated:
            return
        million["selectedAnswer"] = key
        million["message"] = f"{name} selected {key}. Lock it when ready."
        return

    if action == "lock":
        if million.get("revealed") or million.get("lockedAnswer"):
            return
        selected = str(million.get("selectedAnswer") or "").upper()
        if selected not in valid_keys or selected in eliminated:
            return
        million["lockedAnswer"] = selected
        million["message"] = f"{name} locked answer {selected}. Mission Control will reveal the result."
        return

    if action != "lifeline":
        return
    lifeline = value
    inventory = million.setdefault("inventory", {})
    if not isinstance(inventory, dict):
        return
    try:
        remaining = int(inventory.get(lifeline, 0) or 0)
    except (TypeError, ValueError):
        remaining = 0
    if lifeline not in {"poll", "reduce", "clue", "tryAgain"} or remaining <= 0:
        return
    # 50/50 is only available before a final lock/reveal and once per question.
    # Refuse stale/duplicate requests BEFORE spending another lifeline.
    if million.get("revealed") and lifeline != "tryAgain":
        return
    if lifeline == "poll" and million.get("pollOpen"):
        return
    if lifeline == "clue" and million.get("publicClue"):
        return
    if lifeline == "tryAgain" and not (
        million.get("selectedAnswer") or million.get("lockedAnswer") or million.get("revealed")
    ):
        return
    if lifeline == "reduce" and (
        million.get("lockedAnswer") or million.get("revealed") or eliminated
    ):
        return
    # Never allow a stale pilot lifeline request to reset an already-correct
    # question and award its ladder rung a second time.
    if lifeline == "tryAgain" and (million.get("result") == "correct" or million.get("complete")):
        return
    inventory[lifeline] = remaining - 1

    if lifeline == "poll":
        million["pollOpen"] = True
        million["pollVisible"] = False
        million["message"] = "POLL THE CREW is open. Everyone choose A, B, C, or D."
        return

    if lifeline == "reduce":
        correct = str(question.get("correct") or "").upper()
        selected = str(million.get("selectedAnswer") or "").upper()
        # Preserve a student's selected option (even if incorrect) to avoid
        # silently eliminating the currently selected answer.
        wrong = [
            str(choice.get("key") or "").upper()
            for choice in question.get("choices", [])
            if isinstance(choice, dict)
            and str(choice.get("key") or "").upper() in valid_keys
            and str(choice.get("key") or "").upper() != correct
            and str(choice.get("key") or "").upper() != selected
        ]
        if len(wrong) < 2 or correct not in valid_keys:
            inventory[lifeline] = remaining  # malformed game, do not spend 50/50
            return
        million["eliminated"] = wrong[:2]
        million["message"] = "50/50 ACTIVATED — two incorrect answers removed. Choose from the two remaining signals."
        return

    if lifeline == "clue":
        million["publicClue"] = str(question.get("mothershipClue") or "Think carefully about what the question is asking.")[:240]
        million["message"] = "MOTHERSHIP CLUE transmitted."
        return

    if lifeline == "tryAgain":
        million["selectedAnswer"] = ""
        million["lockedAnswer"] = ""
        million["revealed"] = False
        million["result"] = ""
        million["publicCorrect"] = ""
        million["over"] = False
        million["questionEndedAt"] = None
        million["message"] = "TRY AGAIN activated. Choose another answer."


def _minefield_current_navigator(state: dict, run: dict) -> Optional[str]:
    students = [st for st in state.get("students", []) if isinstance(st, dict) and not st.get("offline")]
    if not students:
        return None
    mode = str(run.get("minefieldMode") or state.get("minefieldMode") or "crew")
    if mode == "teacher":
        if run.get("activeSide", "class") != "class":
            return None
        mf = run.get("mfClass") or {}
        idx = int(mf.get("navigatorIndex", 0) or 0) % len(students)
        return str(students[idx].get("n", ""))
    if mode == "teams":
        count = max(2, min(3, int(run.get("minefieldTeamCount") or state.get("minefieldTeamCount") or 2)))
        active = int(run.get("activeTeam", 0) or 0) % count
        team = [st for i, st in enumerate(students) if i % count == active]
        if not team:
            return None
        mfs = run.get("mfTeams") or []
        mf = mfs[active] if active < len(mfs) and isinstance(mfs[active], dict) else {}
        idx = int(mf.get("navigatorIndex", 0) or 0) % len(team)
        return str(team[idx].get("n", ""))
    mf = run.get("mf") or {}
    idx = int(mf.get("navigatorIndex", 0) or 0) % len(students)
    return str(students[idx].get("n", ""))


def merge_student_snapshot(canonical: Optional[dict], incoming: dict, token: str = "", name: str = "") -> dict:
    """Merge only the sending student's classroom actions into canonical state.

    This prevents simultaneous student responses from replacing one another when the
    legacy UI sends whole-state snapshots. Teacher snapshots remain authoritative.
    """
    if not isinstance(canonical, dict):
        canonical = copy.deepcopy(incoming)
    out = copy.deepcopy(canonical)
    if out.get("ended"):
        return out
    inc_student = _student_by_identity(incoming, token, name)
    if inc_student is None:
        return out
    token = str(inc_student.get("studentToken", token or ""))
    name = str(inc_student.get("n", name or ""))
    if not name:
        return out

    # Once a student name/token exists in canonical state, another socket cannot
    # claim that identity with a different token or rename an existing token.
    existing_by_name = _student_by_identity(out, "", name)
    if existing_by_name is not None:
        existing_token = str(existing_by_name.get("studentToken") or "")
        if existing_token and existing_token != token:
            return out
    if token:
        existing_by_token = _student_by_identity(out, token, "")
        if existing_by_token is not None and str(existing_by_token.get("n") or "") != name:
            return out

    can_student = _student_by_identity(out, token, name)
    if can_student is None:
        clean = {k: copy.deepcopy(v) for k, v in inc_student.items() if k in {"n", "c", "avatarKey", "studentToken", "readyResponse", "emotion", "understanding"}}
        out.setdefault("students", []).append(clean)
        can_student = clean
    else:
        active_prompt = bool(out.get("promptActive"))
        screen = str(out.get("screen") or "")
        allowed_prompt_fields = {
            "readyResponse": active_prompt and screen == "ready",
            "emotion": active_prompt and screen == "emotion",
            "understanding": active_prompt and screen == "understanding",
        }
        for k, allowed in allowed_prompt_fields.items():
            if allowed and k in inc_student:
                can_student[k] = copy.deepcopy(inc_student[k])

    # A newcomer receives one server-authoritative Bingo card; existing cards never reshuffle.
    _bingo_ensure_card_for_student(out, name)

    # Student-owned membership in classroom queues. Teacher enable/disable state wins
    # over delayed student snapshots so closed controls cannot re-open themselves.
    for field, enabled_field in (("buzz", "buzzEnabled"), ("help", "helpEnabled")):
        inc_list = incoming.get(field, []) if isinstance(incoming.get(field), list) else []
        cur = [x for x in out.get(field, []) if x != name]
        if out.get(enabled_field) and name in inc_list:
            cur.append(name)
        out[field] = cur

    inc_alerts = incoming.get("alerts", []) if isinstance(incoming.get("alerts"), list) else []
    cur_alerts = [a for a in out.get("alerts", []) if not (isinstance(a, dict) and a.get("type") == "hand" and a.get("name") == name)]
    if out.get("handEnabled") and any(isinstance(a, dict) and a.get("type") == "hand" and a.get("name") == name for a in inc_alerts):
        cur_alerts.append({"type": "hand", "name": name})
    out["alerts"] = cur_alerts

    # Students may add their own private help messages while Ask for Help is enabled.
    # Teacher-deleted message IDs remain authoritative so stale student snapshots cannot restore them.
    inc_help_messages = incoming.get("helpMessages", []) if isinstance(incoming.get("helpMessages"), list) else []
    cur_help_messages = out.get("helpMessages", []) if isinstance(out.get("helpMessages"), list) else []
    deleted_help_ids = {str(x) for x in (out.get("helpDeletedIds", []) if isinstance(out.get("helpDeletedIds"), list) else [])}
    if out.get("helpEnabled"):
        known_help_ids = {str(m.get("id")) for m in cur_help_messages if isinstance(m, dict)}
        for msg in inc_help_messages:
            if not isinstance(msg, dict) or msg.get("name") != name:
                continue
            mid = str(msg.get("id") or "")
            if not mid or mid in deleted_help_ids or mid in known_help_ids:
                continue
            clean_msg = {
                "id": mid[:120],
                "name": name,
                "text": str(msg.get("text") or "I need help")[:240],
                "at": msg.get("at"),
                "seen": False,
            }
            cur_help_messages.insert(0, clean_msg)
            known_help_ids.add(mid)
    out["helpMessages"] = cur_help_messages

    # Students may send a photo whenever the teacher has Picture enabled.
    # A separate picture prompt is optional; teacher deletion/disable remains authoritative.
    inc_photos = incoming.get("photos", []) if isinstance(incoming.get("photos"), list) else []
    cur_photos = out.get("photos", []) if isinstance(out.get("photos"), list) else []
    if out.get("pictureEnabled"):
        known_ids = {str(p.get("id")) for p in cur_photos if isinstance(p, dict)}
        for photo in inc_photos:
            if isinstance(photo, dict) and photo.get("name") == name and str(photo.get("id")) not in known_ids:
                clean_photo = {
                    "id": photo.get("id"),
                    "name": name,
                    "data": str(photo.get("data") or "")[:2500000],
                    "seen": False,
                }
                if clean_photo["data"].startswith("data:image/"):
                    cur_photos.insert(0, clean_photo)
                    known_ids.add(str(clean_photo["id"]))
    out["photos"] = cur_photos

    can_run = out.get("activityRun")
    inc_run = incoming.get("activityRun")
    if not isinstance(can_run, dict) or not isinstance(inc_run, dict) or can_run.get("activityId") != inc_run.get("activityId"):
        return out
    if str(can_run.get("phase") or "") != "running":
        return out

    # Activity generation tokens invalidate delayed packets after resets, lobby
    # pauses, board authority changes, new Sketch rounds, and ORBIT follow-ups.
    can_token = str(can_run.get("runToken") or "")
    inc_token = str(inc_run.get("runToken") or "")
    if can_token and inc_token != can_token:
        return out

    aid = str(can_run.get("activityId", ""))

    # SI+ / generic response maps: accept only the teacher's current slide.
    # This prevents a delayed answer from landing after the class has moved on.
    inc_responses = inc_run.get("responses") if isinstance(inc_run.get("responses"), dict) else {}
    can_responses = can_run.setdefault("responses", {})
    current_slide = str(can_run.get("slideIndex", 0) or 0)
    response_map = inc_responses.get(current_slide)
    if isinstance(response_map, dict) and name in response_map:
        can_responses.setdefault(current_slide, {})[name] = copy.deepcopy(response_map[name])

    if aid == "starwheel-game":
        request = inc_run.get("starwheelRequest")
        if isinstance(request, dict):
            _starwheel_apply_request(out, can_run, name, request)

    elif aid == "vector-game":
        vr = inc_run.get("vectorResponses") or {}
        if isinstance(vr, dict) and isinstance(vr.get(name), dict):
            can_map = can_run.setdefault("vectorResponses", {})
            current = can_map.get(name) if isinstance(can_map.get(name), dict) else {}
            # Once a Vector is locked, stale packets cannot unlock or alter it.
            if not current.get("locked"):
                raw = vr[name]
                clean_pins = []
                for pin in raw.get("pins", []) if isinstance(raw.get("pins"), list) else []:
                    if not isinstance(pin, dict):
                        continue
                    try:
                        x = max(0.0, min(100.0, float(pin.get("x", 0))))
                        y = max(0.0, min(100.0, float(pin.get("y", 0))))
                    except (TypeError, ValueError):
                        continue
                    clean_pins.append({"x": round(x, 2), "y": round(y, 2)})
                    if len(clean_pins) >= 8:
                        break
                cfg = can_run.get("vectorConfig") if isinstance(can_run.get("vectorConfig"), dict) else {}
                if str(cfg.get("mode") or "single") == "multi":
                    try:
                        need = max(2, min(8, int(cfg.get("pinCount", 3) or 3)))
                    except (TypeError, ValueError):
                        need = 3
                else:
                    need = 1
                can_map[name] = {"pins": clean_pins, "locked": bool(raw.get("locked")) and len(clean_pins) >= need}

    elif aid == "orbit-game":
        rr = inc_run.get("orbitResponses") or {}
        can_round = int(can_run.get("orbitRound", 1) or 1)
        try:
            inc_round = int(inc_run.get("orbitRound", 1) or 1)
        except (TypeError, ValueError):
            inc_round = -1
        can_map = can_run.setdefault("orbitResponses", {})
        if inc_round == can_round and name not in can_map and isinstance(rr, dict) and isinstance(rr.get(name), dict):
            text_value = str(rr[name].get("text") or "").strip()[:500]
            if text_value:
                can_map[name] = {"text": text_value, "at": rr[name].get("at")}

    elif aid == "pixel-game":
        if str((can_run.get("pixelConfig") or {}).get("answerMode") or "type") == "verbal":
            return  # Teacher records verbal guesses; students cannot inject guesses.
        pg = inc_run.get("pixelGuesses") or {}
        if isinstance(pg, dict) and isinstance(pg.get(name), dict):
            can_map = can_run.setdefault("pixelGuesses", {})
            current = can_map.get(name) if isinstance(can_map.get(name), dict) else None
            allow_updates = bool((can_run.get("pixelConfig") or {}).get("allowUpdates"))
            incoming_guess = pg[name]
            try:
                incoming_at = float(incoming_guess.get("at") or 0)
            except (TypeError, ValueError):
                incoming_at = 0
            try:
                current_at = float(current.get("at") or 0) if current else -1
            except (TypeError, ValueError):
                current_at = -1
            if current is None or (allow_updates and incoming_at >= current_at):
                clean = {
                    "guess": str(incoming_guess.get("guess") or "")[:120],
                    "at": incoming_guess.get("at"),
                    "remainingAtSubmit": incoming_guess.get("remainingAtSubmit"),
                    "firstCorrectRemaining": incoming_guess.get("firstCorrectRemaining"),
                }
                # Teacher scoring is authoritative across student updates.
                if current and "teacherCorrect" in current:
                    clean["teacherCorrect"] = current.get("teacherCorrect")
                elif "teacherCorrect" in incoming_guess:
                    clean["teacherCorrect"] = incoming_guess.get("teacherCorrect")
                if current and current.get("firstCorrectRemaining") is not None and clean.get("firstCorrectRemaining") is None:
                    clean["firstCorrectRemaining"] = current.get("firstCorrectRemaining")
                can_map[name] = clean

    elif aid == "board-game":
        can_board = can_run.get("board") or {}
        inc_board = inc_run.get("board") or {}
        if can_board.get("controller") == name and isinstance(can_board.get("pages"), list) and isinstance(inc_board.get("pages"), list):
            inc_pages = {str(pg.get("id")): pg for pg in inc_board.get("pages", []) if isinstance(pg, dict)}
            for page in can_board.get("pages", []):
                if not isinstance(page, dict):
                    continue
                other = inc_pages.get(str(page.get("id")))
                if not other:
                    continue
                kept = [st for st in page.get("strokes", []) if not (isinstance(st, dict) and st.get("owner") == name)]
                own = [copy.deepcopy(st) for st in other.get("strokes", []) if isinstance(st, dict) and st.get("owner") == name]
                page["strokes"] = kept + own

    elif aid == "sketch-game":
        can_sketch = can_run.get("sketch") or {}
        inc_sketch = inc_run.get("sketch") or {}
        try:
            can_round = int(can_sketch.get("round", 0) or 0)
            inc_round = int(inc_sketch.get("round", 0) or 0) if isinstance(inc_sketch, dict) else -1
        except (TypeError, ValueError):
            can_round, inc_round = -1, -2
        same_round = (
            isinstance(inc_sketch, dict)
            and can_round == inc_round
            and str(can_sketch.get("artist") or "") == str(inc_sketch.get("artist") or "")
            and str(can_sketch.get("word") or "") == str(inc_sketch.get("word") or "")
        )
        if same_round:
            inc_guesses = inc_sketch.get("guesses") or {}
            if isinstance(inc_guesses, dict) and isinstance(inc_guesses.get(name), dict):
                can_guesses = can_sketch.setdefault("guesses", {})
                raw_guess = inc_guesses[name]
                guess_text = str(raw_guess.get("text") or "")[:80]
                auto_accepted = _sketch_auto_match(guess_text, can_sketch.get("word"))
                incoming_guess = {
                    "text": guess_text,
                    "status": "accepted" if auto_accepted else "pending",
                    "at": raw_guess.get("at"),
                }
                current = can_guesses.get(name) if isinstance(can_guesses.get(name), dict) else None
                accept_guess = current is None
                current_status = str(current.get("status") or "") if current else ""
                if current:
                    try:
                        incoming_at = float(incoming_guess.get("at") or 0)
                        current_at = float(current.get("at") or 0)
                        reviewed_at = float(current.get("reviewedAt") or 0)
                    except (TypeError, ValueError):
                        incoming_at, current_at, reviewed_at = 0, 0, 0
                    if current_status == "accepted":
                        accept_guess = False
                    elif current_status == "rejected":
                        # A rejected guess may be replaced only by a genuinely new guess.
                        accept_guess = incoming_at > max(current_at, reviewed_at)
                    else:
                        accept_guess = incoming_at >= current_at
                if accept_guess:
                    if incoming_guess["status"] == "accepted":
                        _sketch_award_score(can_run, name)
                        incoming_guess["scored"] = bool((can_run.get("sketchConfig") or {}).get("scoring"))
                    can_guesses[name] = incoming_guess
                    can_run["sketch"] = can_sketch

            can_board = can_run.get("board") or {}
            inc_board = inc_run.get("board") or {}
            if can_sketch.get("artist") == name and can_board.get("controller") == name and isinstance(can_board.get("pages"), list) and isinstance(inc_board.get("pages"), list):
                inc_pages = {str(pg.get("id")): pg for pg in inc_board.get("pages", []) if isinstance(pg, dict)}
                for page in can_board.get("pages", []):
                    if not isinstance(page, dict):
                        continue
                    other = inc_pages.get(str(page.get("id")))
                    if not other:
                        continue
                    kept = [st for st in page.get("strokes", []) if not (isinstance(st, dict) and st.get("owner") == name)]
                    own = [copy.deepcopy(st) for st in other.get("strokes", []) if isinstance(st, dict) and st.get("owner") == name]
                    page["strokes"] = kept + own

    elif aid == "minefield-game":
        # Navigator packets may alter only the active Minefield field and the
        # turn-transition fields it legitimately controls. Teacher configuration,
        # inactive team fields, and unrelated activity state remain authoritative.
        if _minefield_current_navigator(out, can_run) == name:
            mode = str(can_run.get("minefieldMode") or out.get("minefieldMode") or "crew")
            def valid_field_transition(current_field: object, incoming_field: object) -> bool:
                if not isinstance(current_field, dict) or not isinstance(incoming_field, dict):
                    return False
                try:
                    current_turn = int(current_field.get("turn", 1) or 1)
                    incoming_turn = int(incoming_field.get("turn", 1) or 1)
                except (TypeError, ValueError):
                    return False
                return incoming_turn in (current_turn, current_turn + 1)

            if mode == "teams":
                try:
                    active_idx = int(can_run.get("activeTeam", 0) or 0)
                except (TypeError, ValueError):
                    active_idx = 0
                can_fields = can_run.get("mfTeams")
                inc_fields = inc_run.get("mfTeams")
                if isinstance(can_fields, list) and isinstance(inc_fields, list) and 0 <= active_idx < len(can_fields) and active_idx < len(inc_fields) and valid_field_transition(can_fields[active_idx], inc_fields[active_idx]):
                    can_fields[active_idx] = copy.deepcopy(inc_fields[active_idx])
                    winner = inc_run.get("teamWinner")
                    if winner is None or winner == active_idx:
                        can_run["teamWinner"] = winner
                    try:
                        next_idx = int(inc_run.get("activeTeam", active_idx))
                    except (TypeError, ValueError):
                        next_idx = active_idx
                    if 0 <= next_idx < len(can_fields):
                        can_run["activeTeam"] = next_idx
            elif mode == "teacher":
                if str(can_run.get("activeSide") or "class") == "class" and valid_field_transition(can_run.get("mfClass"), inc_run.get("mfClass")):
                    can_run["mfClass"] = copy.deepcopy(inc_run["mfClass"])
                    next_side = str(inc_run.get("activeSide") or "class")
                    if next_side in ("class", "teacher"):
                        can_run["activeSide"] = next_side
                    winner = inc_run.get("teacherVsWinner")
                    if winner is None or winner in ("class", "teacher"):
                        can_run["teacherVsWinner"] = winner
            else:
                if valid_field_transition(can_run.get("mf"), inc_run.get("mf")):
                    can_run["mf"] = copy.deepcopy(inc_run["mf"])
            if isinstance(inc_run.get("narrationLog"), list):
                can_run["narrationLog"] = copy.deepcopy(inc_run["narrationLog"][-6:])
            can_run["latestNarration"] = str(inc_run.get("latestNarration") or can_run.get("latestNarration") or "")[:1200]

    return out


def load_teacher_storage() -> dict[str, str]:
    with db() as con:
        rows = con.execute("SELECT key,value FROM teacher_kv").fetchall()
    return {r["key"]: r["value"] for r in rows if r["key"] in PERSISTED_STORAGE_KEYS}


def save_teacher_storage(key: str, value: str) -> None:
    if key not in PERSISTED_STORAGE_KEYS:
        raise ValueError("unsupported storage key")
    with db() as con:
        con.execute(
            """INSERT INTO teacher_kv(key,value,updated_at) VALUES(?,?,?)
               ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at""",
            (key, value, time.time()),
        )


def get_or_create_auth_secret() -> str:
    with db() as con:
        row = con.execute("SELECT value FROM server_meta WHERE key='auth_secret'").fetchone()
        if row:
            return str(row["value"])
        value = secrets.token_urlsafe(48)
        con.execute("INSERT INTO server_meta(key,value) VALUES('auth_secret',?)", (value,))
        return value


def teacher_cookie_value() -> str:
    secret = get_or_create_auth_secret().encode("utf-8")
    return hmac.new(secret, b"si-mothership-teacher", hashlib.sha256).hexdigest()


def teacher_authorized(request: web.Request, data: Optional[dict] = None) -> bool:
    cookie = request.cookies.get("si_teacher_session", "")
    if cookie and hmac.compare_digest(cookie, teacher_cookie_value()):
        return True
    # Backward-compatible local API access while moving clients to cookie auth.
    if isinstance(data, dict) and str(data.get("teacher_key", "")) == TEACHER_KEY:
        return True
    return False


def set_teacher_cookie(response: web.StreamResponse, remember: bool, secure: bool) -> None:
    kwargs = {
        "httponly": True,
        "samesite": "Lax",
        "secure": secure,
        "path": "/",
    }
    if remember:
        kwargs["max_age"] = 60 * 60 * 24 * 30
    response.set_cookie("si_teacher_session", teacher_cookie_value(), **kwargs)


def get_lan_ip() -> str:
    candidates: list[str] = []
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET, socket.SOCK_STREAM):
            ip = info[4][0]
            if ip and not ip.startswith("127.") and not ip.startswith("169.254."):
                candidates.append(ip)
    except Exception:
        pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.2)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        if ip and not ip.startswith("127.") and not ip.startswith("169.254."):
            candidates.insert(0, ip)
    except Exception:
        pass
    seen = set()
    for ip in candidates:
        if ip not in seen:
            seen.add(ip)
            return ip
    return "127.0.0.1"


LAN_IP = get_lan_ip()
LOCAL_ORIGIN = f"http://{LAN_IP}:{PORT}"
PUBLIC_ORIGIN = PUBLIC_BASE_URL or LOCAL_ORIGIN


def effective_origin(request: web.Request) -> str:
    if PUBLIC_BASE_URL:
        return PUBLIC_BASE_URL
    forwarded_proto = (request.headers.get("X-Forwarded-Proto") or "").split(",", 1)[0].strip()
    forwarded_host = (request.headers.get("X-Forwarded-Host") or "").split(",", 1)[0].strip()
    proto = forwarded_proto or request.scheme
    host = forwarded_host or (request.host or "").strip()
    hostname = host.split(":", 1)[0].strip("[]").lower() if host else ""
    if host and hostname not in {"localhost", "127.0.0.1", "::1"}:
        return f"{proto}://{host}"
    return LOCAL_ORIGIN

def make_qr_data_uri(target: str) -> str:
    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=2)
    qr.add_data(target)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def session_urls(origin: str) -> dict:
    student_url = origin + f"/?role=student&code={CURRENT_JOIN_CODE}&sid={CURRENT_SESSION_ID}"
    shared_url = origin + f"/?role=shared&sid={CURRENT_SESSION_ID}"
    return {
        "code": CURRENT_JOIN_CODE,
        "session_id": CURRENT_SESSION_ID,
        "student_url": student_url,
        "shared_url": shared_url,
        "qr_data": make_qr_data_uri(student_url),
    }


async def index(request: web.Request) -> web.Response:
    text = INDEX_PATH.read_text(encoding="utf-8")
    # Phase 4V-E: focus reveal advances in five clear steps (20% each).
    # Keep stored focus stage on its established 0-10 scale for old saved games.
    text = text.replace(
        "run.pixelFocusStage=Math.min(10,Number(run.pixelFocusStage||0)+Math.max(1,Number(count)||1))",
        "run.pixelFocusStage=Math.min(10,Number(run.pixelFocusStage||0)+2*Math.max(1,Number(count)||1))",
    )
    # Phase 4V-F: stronger encrypted focus signal, with recovery at full clarity.
    # Edits only the served presentation script; persisted stage values are unchanged.
    focus_replacements = (
        ("Math.max(18,Math.round(20+progress*800))", "Math.max(6,Math.round(8+Math.pow(progress,2.1)*812))"),
        ("Math.max(12,Math.round(lowW*H/W))", "Math.max(4,Math.round(lowW*H/W))"),
        ("Math.round((1-progress)*24)", "Math.round(Math.pow(1-progress,1.35)*66)"),
        ("Math.max(16,Math.round(44-progress*24))", "Math.max(8,Math.round(28-progress*16))"),
        ("Math.sin((y/H)*Math.PI*5+stage*.7)*distortion", "(Math.sin((y/H)*Math.PI*9+stage*.9)+.32*Math.sin(y*.17+stage*2))*distortion"),
        ("canvas.style.filter=`blur(${Math.max(0,(1-progress)*4).toFixed(1)}px) contrast(${(1.55-progress*.55).toFixed(2)}) saturate(${(.35+progress*.65).toFixed(2)})`",
         "canvas.style.filter=`blur(${(Math.pow(1-progress,1.6)*11).toFixed(1)}px) contrast(${(1+Math.pow(1-progress,1.4)*2.1).toFixed(2)}) saturate(${(1+Math.pow(1-progress,1.3)*1.5).toFixed(2)}) hue-rotate(${Math.round((1-progress)*38)}deg)`"),
        ("scale(${(1.055-progress*.055).toFixed(3)}) skew(${((1-progress)*2.2).toFixed(2)}deg,${((1-progress)*-1.4).toFixed(2)}deg)",
         "scale(${(1+Math.pow(1-progress,1.3)*.15).toFixed(3)}) skew(${((1-progress)*4.2).toFixed(2)}deg,${((1-progress)*-2.8).toFixed(2)}deg)"),
    )
    for old, new in focus_replacements:
        text = text.replace(old, new)
    # Deterministic bands avoid animation flicker and remain stable during redraw.
    focus_glitch = """if(progress<.85){const intensity=Math.pow(1-progress,1.6);ctx.save();for(let k=0;k<32;k++){const y=(k*73+stage*23)%H;const height=1+Math.round(intensity*9);ctx.globalAlpha=intensity*(k%4===0?.28:.13);ctx.fillStyle=k%2?'#f23cff':'#13cfff';ctx.fillRect((k*137)%W,y,Math.min(W,42+(k*47)%310),height)}for(let k=0;k<5;k++){ctx.globalAlpha=intensity*.34;ctx.fillStyle='#031025';ctx.fillRect(0,(k*113+stage*41)%H,W,Math.round(intensity*20))}ctx.restore()}"""
    focus_needle = "canvas.style.filter=`blur("
    focus_start = text.find("function paintPixelFocusCanvases()")
    focus_end = text.find("function pixelResultsMarkup(", focus_start)
    if focus_start >= 0 and focus_end > focus_start:
        focus_block = text[focus_start:focus_end]
        insertion = focus_block.find(focus_needle)
        if insertion >= 0 and "const intensity=Math.pow(1-progress,1.6)" not in focus_block:
            focus_block = focus_block[:insertion] + focus_glitch + focus_block[insertion:]
            text = text[:focus_start] + focus_block + text[focus_end:]
    # Phase 4V-G: one shared-display strike bank; team strike history is retained.
    survey_old = "const strikes=(cs.strikes||[0,0]).map((n,t)=>"
    survey_new = ("const strikeTeam=Number.isInteger(Number(control)) && control!==null && control!==undefined?"
                  "Number(control):Number(cs.strikes?.[1]||0)>Number(cs.strikes?.[0]||0)?1:0;"
                  "const strikes=[Number(cs.strikes?.[strikeTeam]||0)].map((n,t)=>")
    text = text.replace(survey_old, survey_new)
    # Preserve the entire image in Focus Reveal rather than cropping it to fill.
    text = text.replace(
        "ox.drawImage(img,sx,sy,sw,sh,0,0,lowW,lowH)",
        "ox.fillStyle='#07162b';ox.fillRect(0,0,lowW,lowH);const fit=Math.min(lowW/img.width,lowH/img.height),fitW=img.width*fit,fitH=img.height*fit;ox.drawImage(img,(lowW-fitW)/2,(lowH-fitH)/2,fitW,fitH)",
    )
    origin = effective_origin(request)
    urls = session_urls(origin)
    role = (request.query.get("role") or "teacher").lower()
    authenticated = role == "teacher" and teacher_authorized(request)
    all_store = load_teacher_storage()
    if authenticated:
        store = all_store
    elif role == "student":
        store = {k: v for k, v in all_store.items() if k in PUBLIC_STORAGE_KEYS}
    else:
        store = {}
    # Hydrate only the storage appropriate for this role before the app script runs.
    storage_boot = (
        "(function(){"
        f"const d={json.dumps(store)};"
        "window.__SI_STORAGE_SNAPSHOT__=d;"
        "Object.keys(d).forEach(k=>{try{localStorage.setItem(k,d[k])}catch(e){}});"
        "const persistKeys=new Set(Object.keys(d).concat(["
        + ",".join(json.dumps(k) for k in sorted(PERSISTED_STORAGE_KEYS))
        + "]));"
        "const role=new URLSearchParams(location.search).get('role')||'teacher';"
        "const orig=Storage.prototype.setItem;"
        "const origGet=Storage.prototype.getItem;"
        "Storage.prototype.getItem=function(k){const v=origGet.call(this,k);"
        "if(this===localStorage&&role==='teacher'&&persistKeys.has(k)&&k in d)return d[k];return v;};"
        "Storage.prototype.setItem=function(k,v){"
        "if(this!==localStorage||role!=='teacher'||!persistKeys.has(k))return orig.call(this,k,v);"
        "d[k]=String(v);"
        "try{orig.call(this,k,v)}catch(e){console.warn('Browser storage quota; using Railway storage',k)}"
        "fetch('/api/storage',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},"
        "body:JSON.stringify({key:k,value:String(v)})}).then(r=>{if(!r.ok)throw Error('Server save failed: '+r.status)})"
        ".catch(e=>{console.error(e);window.dispatchEvent(new CustomEvent('si-storage-save-error',{detail:{key:k,message:String(e)}}))});"
        "};"
        "if(role==='teacher'){persistKeys.forEach(k=>{if(!(k in d)){const v=localStorage.getItem(k);if(v!==null)fetch('/api/storage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:k,value:v})}).catch(()=>{});}});}"
        "})();"
    )
    injected = (
        "<script>"
        f"window.__SI_PUBLIC_ORIGIN__={json.dumps(origin)};"
        f"window.__SI_JOIN_CODE__={json.dumps(CURRENT_JOIN_CODE)};"
        f"window.__SI_SESSION_ID__={json.dumps(CURRENT_SESSION_ID)};"
        f"window.__SI_STUDENT_URL__={json.dumps(urls['student_url'])};"
        f"window.__SI_SHARED_URL__={json.dumps(urls['shared_url'])};"
        f"window.__SI_QR_DATA_URI__={json.dumps(urls['qr_data'])};"
        f"window.__SI_TEACHER_AUTHENTICATED__={json.dumps(authenticated)};"
        f"window.__SI_SERVER_AUTH_AVAILABLE__=true;"
        + storage_boot
        + "</script>"
    )
    text = text.replace("<head>", "<head>" + injected, 1)
    # Critical visual skins are embedded in the response, so a failed asset request
    # cannot silently leave teachers on the old appearance. Keep these CSS-only
    # overrides scoped to existing selectors; no layout or application state changes.
    login_skin = (ROOT / "teacher-login-holographic.css").read_text(encoding="utf-8")
    dashboard_skin = (ROOT / "dashboard-polish.css").read_text(encoding="utf-8")
    text = text.replace("</head>", "<style id=\"si-holographic-skins\">" +
                        login_skin + "\n" + dashboard_skin +
                        "</style></head>", 1)
    text = text.replace("</head>", '<link rel="stylesheet" href="/teacher-login-keypad.css?v=5"></head>', 1)
    # Append at the LAST closing body tag. The app contains JavaScript template
    # strings with literal </body> markup for projector windows; replacing the
    # first occurrence corrupts the main script and prints its source on screen.
    body_close = text.lower().rfind("</body>")
    if body_close != -1:
        text = (text[:body_close] +
                '<script src="/teacher-login-keypad.js?v=3" defer></script>' +
                text[body_close:])
    # Quick Poll loads alongside existing games. It does not modify activityRun.
    text = text.replace("</head>",
                        f'<link rel="stylesheet" href="/quick-poll.css?v={QUICK_POLL_ASSET_VERSION}">'
                        '<link rel="stylesheet" href="/dashboard-polish.css?v=art-v4-20261104">'
                        '<link rel="stylesheet" href="/million-studio.css?v=1">'
                        '<link rel="stylesheet" href="/word-grid.css?v=1">'
                        '<link rel="stylesheet" href="/dominoes.css?v=1">'
                        '<link rel="stylesheet" href="/four-in-line.css?v=2">'
                        '<link rel="stylesheet" href="/signal-sequence.css?v=5">'
                        f'<link rel="stylesheet" href="/si-plus-polish.css?v={SI_PLUS_ASSET_VERSION}">'
                        '<link rel="stylesheet" href="/si-plus-teacher-v1.css?v=1">'
                         '<link rel="stylesheet" href="/si-plus-teacher-studio-v2.css?v=2">'
                         f'<link rel="stylesheet" href="/student-companion.css?v={STUDENT_COMPANION_ASSET_VERSION}">'
                         f'<link rel="stylesheet" href="/teacher-unified-controls.css?v={TEACHER_UNIFIED_ASSET_VERSION}">'
                         '<link rel="stylesheet" href="/orbit-polish.css?v=2">'
                         '<link rel="stylesheet" href="/pixel-batch.css?v=1">'
                         '<script src="/orbit-polish.js?v=2" defer></script>'
                         '<script src="/pixel-batch.js?v=1" defer></script>'
                         '<link rel="stylesheet" href="/match-pixel-teacher-art-v1.css?v=1">'
                         '<link rel="stylesheet" href="/match-illustrated-v2.css?v=2">'
                         '<link rel="stylesheet" href="/match-illustrated-v2-png.css?v=1">'
                         '<link rel="stylesheet" href="/activity-library-concept-v2.css?v=1">'
                         '<link rel="stylesheet" href="/minefield-v2.css?v=2"></head>', 1)
    # Insert before the final body close: index.html also contains HTML strings
    # in internal scripts, so replacing the first occurrence would corrupt JS.
    body_close = text.rfind("</body>")
    if body_close >= 0:
        text = (text[:body_close] +
                '<script src="/shared-activity-transitions.js?v=5a4" defer></script>' +
                f'<script src="/student-companion.js?v={STUDENT_COMPANION_ASSET_VERSION}" defer></script>' +
                f'<script src="/teacher-unified-controls.js?v={TEACHER_UNIFIED_ASSET_VERSION}" defer></script>' +
                '<script src="/four-in-line.js?v=2" defer></script>' +
                '<script src="/four-in-line-bridge.js?v=2" defer></script>' +
                '<script src="/signal-sequence.js?v=5" defer></script>' +
                '<script src="/signal-sequence-bridge.js?v=5" defer></script>' +
                f'<script src="/quick-poll.js?v={QUICK_POLL_ASSET_VERSION}" defer></script>' +
                '<script src="/dashboard-polish.js?v=art-fallback-20261104" defer></script>' +
                '<script src="/million-studio.js?v=1" defer></script>' +
                '<script src="/word-grid.js?v=1" defer></script>' +
                '<script src="/dominoes.js?v=1" defer></script>' +
                f'<script src="/si-plus-polish.js?v={SI_PLUS_ASSET_VERSION}" defer></script>'
                '<script src="/si-plus-teacher-v1.js?v=1" defer></script>' +
                '<script src="/si-plus-teacher-studio-v2.js?v=2" defer></script>' +
                '<script src="/match-pixel-teacher-art-v1.js?v=1" defer></script>' +
                '<script src="/activity-library-concept-v2.js?v=1" defer></script>' +
                 '<script src="/minefield-feedback.js?v=1" defer></script>' +
                text[body_close:])
    return web.Response(text=text, content_type="text/html", headers={"Cache-Control": "no-store, no-cache, must-revalidate"})


async def student_device_setup(request: web.Request) -> web.Response:
    """One-time Windows shortcut installer for the separate student app window.

    Does not embed classroom credentials, session IDs, or private roster data.
    Installer creates a normal Desktop .lnk to the public student join page.
    """
    path = ROOT / "student-device-setup.cmd"
    return web.FileResponse(path, headers={
        "Content-Type": "application/octet-stream",
        "Content-Disposition": 'attachment; filename="SI-Mothership-Student-Setup.cmd"',
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
    })


async def teacher_console(request: web.Request) -> web.Response:
    """Dedicated Mission Control entry point, never inheriting student URL parameters.

    This does not bypass the teacher login or grant teacher permissions.
    A teacher must still authenticate normally before controls and stored
    teacher-only material become available.
    """
    if request.query_string:
        raise web.HTTPFound("/teacher")
    return await index(request)


async def scientific_calculator(request: web.Request) -> web.Response:
    """Serve the SI Scientific Calculator with the classroom-modeling visual skin."""
    if not CALCULATOR_INDEX_GZ.exists():
        raise web.HTTPNotFound(text="Scientific Calculator is unavailable.")
    try:
        text = gzip.decompress(CALCULATOR_INDEX_GZ.read_bytes()).decode("utf-8")
    except (OSError, UnicodeDecodeError):
        raise web.HTTPInternalServerError(text="Scientific Calculator could not be loaded.")
    popup_mode = (request.query.get("popup") or "").strip() == "1"
    calculator_skin = CALCULATOR_MODELING_STYLE + (CALCULATOR_POPUP_STYLE if popup_mode else "")
    text = text.replace("</head>", calculator_skin + "</head>", 1)
    return web.Response(
        text=text,
        content_type="text/html",
        headers={"Cache-Control": "no-store, no-cache, must-revalidate"},
    )


async def scientific_calculator_engine(request: web.Request) -> web.Response:
    if not CALCULATOR_ENGINE_GZ.exists():
        raise web.HTTPNotFound(text="Calculator engine is unavailable.")
    return web.Response(
        body=CALCULATOR_ENGINE_GZ.read_bytes(),
        content_type="application/javascript",
        headers={"Content-Encoding": "gzip", "Cache-Control": "public, max-age=3600"},
    )


async def match_arcade_script(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "match-arcade.js", headers={"Cache-Control": "no-store"})


async def match_arcade_style(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "match-arcade.css", headers={"Cache-Control": "no-store"})


async def match_builder_script(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "match-builder.js", headers={"Cache-Control": "no-store"})


async def match_builder_style(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "match-builder.css", headers={"Cache-Control": "no-store"})


async def bingo_board_studio_script(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "bingo-board-studio.js", headers={"Cache-Control": "no-store"})


async def bingo_board_studio_style(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "bingo-board-studio.css", headers={"Cache-Control": "no-store"})


async def cosmic_cards_script(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "cosmic-cards.js", headers={"Cache-Control": "no-store"})

async def cosmic_cards_style(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "cosmic-cards.css", headers={"Cache-Control": "no-store"})



async def minefield_v2_graphic(request: web.Request) -> web.Response:
    """Serve ONLY the approved Minefield-v2 PNG artwork, never arbitrary files."""
    folder = str(request.match_info.get("folder") or "")
    name = str(request.match_info.get("name") or "")
    if folder not in {"backgrounds", "banners", "buttons", "effects", "frames", "icons", "screens", "tiles"}:
        raise web.HTTPNotFound()
    if not re.fullmatch(r"[a-z0-9_-]+\.png", name):
        raise web.HTTPNotFound()
    path = ROOT / "assets" / "minefield-v2" / folder / name
    if not path.is_file():
        raise web.HTTPNotFound()
    return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600"})


async def minefield_feedback_script(request: web.Request) -> web.Response:
    """Read-only Minefield clues shown after safe-sector reveals."""
    return web.FileResponse(ROOT / "minefield-feedback.js", headers={"Cache-Control": "no-store"})


async def minefield_v2_stylesheet(request: web.Request) -> web.Response:
    return web.FileResponse(ROOT / "minefield-v2.css", headers={"Cache-Control": "no-store"})


async def minefield_app_artwork(request: web.Request) -> web.Response:
    """Serve the bundled Minefield app icon; no game state or data access."""
    return web.FileResponse(ROOT / "minefield-app-icon.webp", headers={"Cache-Control": "public, max-age=86400"})


async def cosmic_cards_artwork(request: web.Request) -> web.Response:
    """Only serve the two bundled Cosmic Cards illustration assets."""
    name = request.path.lstrip("/")
    if name not in ("cosmic-cc-emblem.svg", "cosmic-cards-app.svg"):
        raise web.HTTPNotFound()
    return web.FileResponse(ROOT / name, headers={"Cache-Control": "public, max-age=86400"})


async def health(request: web.Request) -> web.Response:
    role_counts = {"teacher": 0, "student": 0, "shared": 0, "other": 0}
    for ws in list(CLIENTS):
        if ws.closed:
            continue
        role = str(CLIENT_META.get(ws, {}).get("role") or "other")
        role_counts[role if role in role_counts else "other"] += 1
    return web.json_response({
        "ok": True,
        "version": APP_VERSION,
        "join_code": CURRENT_JOIN_CODE,
        "session_id": CURRENT_SESSION_ID,
        "public_origin": effective_origin(request),
        "clients": len(CLIENTS),
        "client_roles": role_counts,
        "state_persisted": LATEST_STATE is not None,
        "database": DB_PATH.name,
    }, headers={"Cache-Control": "no-store"})


async def info(request: web.Request) -> web.Response:
    origin = effective_origin(request)
    urls = session_urls(origin)
    return web.json_response({
        "ok": True,
        "join_code": CURRENT_JOIN_CODE,
        "session_id": CURRENT_SESSION_ID,
        "teacher_url": origin + "/",
        "student_url": urls["student_url"],
        "shared_url": urls["shared_url"],
    })


async def join_check(request: web.Request) -> web.Response:
    code = (request.query.get("code") or "").strip().upper()
    sid = (request.query.get("sid") or "").strip()
    ok = code == CURRENT_JOIN_CODE and (not sid or sid == CURRENT_SESSION_ID)
    return web.json_response({"ok": ok, "code": CURRENT_JOIN_CODE if ok else None, "session_id": CURRENT_SESSION_ID if ok else None}, headers={"Cache-Control": "no-store"})


async def session_info(request: web.Request) -> web.Response:
    return web.json_response({"ok": True, **session_urls(effective_origin(request))}, headers={"Cache-Control": "no-store"})


async def shared_display_status(request: web.Request) -> web.Response:
    """Teacher-only summary, with no student identities or session secrets."""
    if not teacher_authorized(request):
        raise web.HTTPUnauthorized(text="Teacher login required")
    displays = [
        meta for ws, meta in CLIENT_META.items()
        if not ws.closed and meta.get("role") == "shared"
        and meta.get("session_id") == CURRENT_SESSION_ID
    ]
    return web.json_response({"ok": True, "connected_displays": len(displays)},
                             headers={"Cache-Control": "no-store"})


async def qr_png(request: web.Request) -> web.Response:
    target = (request.query.get("url") or "").strip()
    if not target:
        target = session_urls(effective_origin(request))["student_url"]
    try:
        parts = urlsplit(target)
        if parts.scheme not in {"http", "https"}:
            raise ValueError("unsupported QR URL")
    except Exception:
        raise web.HTTPBadRequest(text="Invalid QR URL")
    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=2)
    qr.add_data(target)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return web.Response(body=buf.getvalue(), content_type="image/png", headers={"Cache-Control": "no-store"})


async def teacher_login(request: web.Request) -> web.Response:
    data = await request.json()
    if str(data.get("key", "")).strip() != TEACHER_KEY:
        return web.json_response({"ok": False, "error": "invalid_key"}, status=401)
    remember = bool(data.get("remember"))
    response = web.json_response({"ok": True})
    set_teacher_cookie(response, remember, effective_origin(request).startswith("https://"))
    return response


async def teacher_status(request: web.Request) -> web.Response:
    return web.json_response({"ok": True, "authenticated": teacher_authorized(request)})


async def teacher_logout(request: web.Request) -> web.Response:
    response = web.json_response({"ok": True})
    response.del_cookie("si_teacher_session", path="/")
    return response


async def storage_write(request: web.Request) -> web.Response:
    data = await request.json()
    if not teacher_authorized(request, data):
        raise web.HTTPUnauthorized(text="Teacher login required")
    key = str(data.get("key", ""))
    value = str(data.get("value", ""))
    if key not in PERSISTED_STORAGE_KEYS:
        raise web.HTTPBadRequest(text="Unsupported key")
    if len(value.encode("utf-8")) > 24 * 1024 * 1024:
        raise web.HTTPRequestEntityTooLarge(max_size=24 * 1024 * 1024, actual_size=len(value.encode("utf-8")))
    save_teacher_storage(key, value)
    # A portrait update is independent of classroom/game state. Notify clients only
    # after the database write succeeds; they fetch the public avatar catalog.
    if key == "siMothership.customAvatars.v1":
        await broadcast({"type": "avatar_library_changed"})
    return web.json_response({"ok": True, "key": key})


async def avatar_library_snapshot(request: web.Request) -> web.Response:
    # This same catalog is already included in the public storage snapshot.
    # Do not return any unrelated teacher records, even to signed-in browsers.
    key = "siMothership.customAvatars.v1"
    with db() as con:
        row = con.execute("SELECT value FROM teacher_kv WHERE key=?", (key,)).fetchone()
    return web.json_response({"value": row["value"] if row else "[]"},
                             headers={"Cache-Control": "no-store"})


async def storage_snapshot(request: web.Request) -> web.Response:
    items = load_teacher_storage()
    if teacher_authorized(request):
        return web.json_response({"ok": True, "items": items, "scope": "teacher"})
    public_items = {k: v for k, v in items.items() if k in PUBLIC_STORAGE_KEYS}
    return web.json_response({"ok": True, "items": public_items, "scope": "public"})


async def new_session_handler(request: web.Request) -> web.Response:
    data = await request.json()
    if not teacher_authorized(request, data):
        raise web.HTTPUnauthorized(text="Teacher login required")
    code = rotate_session()
    request.app["quick_poll"].reset()
    # Student/shared clients from the prior session are disconnected. Teacher sockets remain.
    stale = []
    for ws in list(CLIENTS):
        meta = CLIENT_META.get(ws, {})
        if meta.get("role") in {"student", "shared"}:
            stale.append(ws)
    for ws in stale:
        try:
            await ws.send_json({"type": "session_reset"})
            await ws.close(code=4001, message=b"New classroom session")
        except Exception:
            pass
        CLIENTS.discard(ws)
        CLIENT_META.pop(ws, None)
    origin = effective_origin(request)
    urls = session_urls(origin)
    await broadcast({"type": "join_code", **urls})
    return web.json_response({"ok": True, **urls})


async def broadcast(payload: dict, exclude: Optional[web.WebSocketResponse] = None) -> None:
    dead = []
    for ws in list(CLIENTS):
        if ws is exclude or ws.closed:
            continue
        try:
            outgoing = payload
            if payload.get("type") == "state" and isinstance(payload.get("state"), dict):
                meta = CLIENT_META.get(ws, {})
                outgoing = dict(payload)
                outgoing["state"] = _state_for_role(
                    payload["state"],
                    str(meta.get("role") or ""),
                    str(meta.get("student_token") or ""),
                    str(meta.get("student_name") or ""),
                )
            await ws.send_str(json.dumps(outgoing, separators=(",", ":")))
        except Exception:
            dead.append(ws)
    for ws in dead:
        CLIENTS.discard(ws)
        CLIENT_META.pop(ws, None)


def student_connection_present(token: str = "", name: str = "") -> bool:
    """Return True when another live student socket represents this student.

    Refreshing a browser can briefly leave the old and new sockets alive at the
    same time. Presence should not flip offline when only the old socket closes.
    """
    token = str(token or "")
    name = str(name or "")
    for candidate in list(CLIENTS):
        if candidate.closed:
            continue
        meta = CLIENT_META.get(candidate, {})
        if meta.get("role") != "student":
            continue
        if token:
            if str(meta.get("student_token") or "") == token:
                return True
        elif name and not str(meta.get("student_token") or "") and str(meta.get("student_name") or "") == name:
            return True
    return False




def _multiplayer_student_identity(state: Optional[dict], token: str, name: str) -> bool:
    """Check a game actor against its enrolled roster identity."""
    if not isinstance(state, dict) or not name:
        return False
    if token:
        enrolled = _student_by_identity(state, token, "")
        return isinstance(enrolled, dict) and str(enrolled.get("n") or "") == name
    legacy = _student_by_identity(state, "", name)
    return isinstance(legacy, dict) and not str(legacy.get("studentToken") or "")


def _multiplayer_action_key(channel: str, actor: str, request: dict) -> str:
    rid = request.get("id")
    if not isinstance(rid, str) or not rid or len(rid) > 120:
        return ""
    return f"{channel}:{actor}:{rid}"


def _multiplayer_action_replayed(run: dict, channel: str, actor: str, request: dict) -> bool:
    # New clients can optionally scope a message to the exact game instance.
    if request.get("runToken") and str(request["runToken"]) != str(run.get("runToken") or ""):
        return True
    key = _multiplayer_action_key(channel, actor, request)
    return bool(key) and key in (run.get("_recentMultiplayerActions") or [])


def _multiplayer_remember_action(run: dict, channel: str, actor: str, request: dict) -> None:
    key = _multiplayer_action_key(channel, actor, request)
    if not key:
        return
    seen = run.get("_recentMultiplayerActions")
    if not isinstance(seen, list):
        seen = []
    if key not in seen:
        seen.append(key)
    # Persist a bounded deduplication window across connection and server restarts.
    run["_recentMultiplayerActions"] = seen[-160:]


def _multiplayer_set_presence(token: str, name: str, online: bool) -> bool:
    """Update authoritative roster presence, preserving scores and game progress."""
    if not _multiplayer_student_identity(LATEST_STATE, token, name):
        return False
    own = _student_by_identity(LATEST_STATE, token, "" if token else name)
    if bool(own.get("offline")) == (not online):
        return False
    current = copy.deepcopy(LATEST_STATE)
    own = _student_by_identity(current, token, "" if token else name)
    own["offline"] = not online
    save_runtime_state(current)
    return True


def _match_connected_names(state: dict, run: Optional[dict] = None) -> list[str]:
    """Stable MATCH turn order even while an enrolled player reconnects.

    The initial launch roster is authoritative for newer rounds. Older saved
    games without playerOrder retain the roster in its original order, including
    temporarily offline students; these can still be skipped by the teacher.
    """
    names = list(dict.fromkeys(
        str(st.get("n") or "") for st in state.get("students", [])
        if isinstance(st, dict) and str(st.get("n") or "")
    ))
    cfg = run.get("matchConfig") if isinstance(run, dict) else None
    order = cfg.get("playerOrder") if isinstance(cfg, dict) else None
    if isinstance(order, list) and order:
        allowed = set(names)
        return list(dict.fromkeys(str(name) for name in order if str(name) in allowed))
    return names


def _match_team_index(run: dict, name: str) -> int:
    cfg = run.get("matchConfig") if isinstance(run.get("matchConfig"), dict) else {}
    if str(cfg.get("mode") or "individual") != "teams":
        return -1
    assignments = cfg.get("teamAssignments") if isinstance(cfg.get("teamAssignments"), dict) else {}
    try:
        return int(assignments.get(name, -1))
    except (TypeError, ValueError):
        return -1


def _match_team_members(state: dict, run: dict, team_index: int) -> list[str]:
    return [
        name for name in _match_connected_names(state, run)
        if _match_team_index(run, name) == int(team_index)
    ]


def _match_snapshot(match: dict) -> dict:
    return {
        "matched": copy.deepcopy(match.get("matched") or []),
        "selected": copy.deepcopy(match.get("selected") or []),
        "activeStudentIndex": int(match.get("activeStudentIndex", 0) or 0),
        "activeTeam": int(match.get("activeTeam", 0) or 0),
        "teamPlayerIndexes": copy.deepcopy(match.get("teamPlayerIndexes") or {}),
        "attempts": int(match.get("attempts", 0) or 0),
        "scores": copy.deepcopy(match.get("scores") or {}),
        "teamScores": copy.deepcopy(match.get("teamScores") or {}),
        "locked": bool(match.get("locked")),
        "teacherLocked": bool(match.get("teacherLocked")),
        "pendingResolution": copy.deepcopy(match.get("pendingResolution")),
        "lastResolved": copy.deepcopy(match.get("lastResolved")),
        "consult": copy.deepcopy(match.get("consult") or {"open": False, "promptCardId": None, "suggestions": {}}),
        "complete": bool(match.get("complete")),
        "message": str(match.get("message") or ""),
    }


def _match_active_name(state: dict, run: dict) -> str:
    match = run.get("match") if isinstance(run.get("match"), dict) else {}
    cfg = run.get("matchConfig") if isinstance(run.get("matchConfig"), dict) else {}
    names = _match_connected_names(state, run)
    if not names:
        return ""
    if str(cfg.get("mode") or "individual") == "teams":
        try:
            team_count = max(2, min(4, int(cfg.get("teamCount", 3) or 3)))
            active_team = int(match.get("activeTeam", 0) or 0) % team_count
        except (TypeError, ValueError):
            team_count, active_team = 3, 0
        members = _match_team_members(state, run, active_team)
        if not members:
            for step in range(1, team_count + 1):
                candidate = (active_team + step) % team_count
                members = _match_team_members(state, run, candidate)
                if members:
                    active_team = candidate
                    match["activeTeam"] = active_team
                    break
        if not members:
            return names[0]
        indexes = match.setdefault("teamPlayerIndexes", {})
        try:
            idx = int(indexes.get(str(active_team), indexes.get(active_team, 0)) or 0) % len(members)
        except (TypeError, ValueError):
            idx = 0
        return members[idx]
    try:
        idx = int(match.get("activeStudentIndex", 0) or 0) % len(names)
    except (TypeError, ValueError):
        idx = 0
    return names[idx]


def _match_advance_turn(state: dict, run: dict, force_team: bool = False) -> None:
    match = run.get("match") if isinstance(run.get("match"), dict) else {}
    cfg = run.get("matchConfig") if isinstance(run.get("matchConfig"), dict) else {}
    if str(cfg.get("mode") or "individual") != "teams":
        match["activeStudentIndex"] = int(match.get("activeStudentIndex", 0) or 0) + 1
        return
    try:
        count = max(2, min(4, int(cfg.get("teamCount", 3) or 3)))
        current = int(match.get("activeTeam", 0) or 0) % count
    except (TypeError, ValueError):
        count, current = 3, 0
    indexes = match.setdefault("teamPlayerIndexes", {})
    members = _match_team_members(state, run, current)
    if not force_team and members:
        try:
            current_idx = int(indexes.get(str(current), indexes.get(current, 0)) or 0)
        except (TypeError, ValueError):
            current_idx = 0
        indexes[str(current)] = (current_idx + 1) % len(members)
    for step in range(1, count + 1):
        candidate = (current + step) % count
        if _match_team_members(state, run, candidate):
            match["activeTeam"] = candidate
            break


def _match_restore(match: dict, snapshot: dict) -> None:
    """Rewind a turn without discarding the immutable cards or presentation data.

    Snapshots intentionally capture only gameplay fields; clearing the entire
    match also discarded the card list, custom avatars and preview settings.
    Overlay the snapshot instead, preserving the current saved-board identity.
    """
    keep_history = match.get("history") if isinstance(match.get("history"), list) else []
    for key, value in snapshot.items():
        match[key] = copy.deepcopy(value)
    match["history"] = keep_history
    match["turnStart"] = None


def _match_apply_request(state: dict, run: dict, actor: str, request: dict, teacher: bool = False) -> None:
    match = run.get("match") if isinstance(run.get("match"), dict) else None
    cfg = run.get("matchConfig") if isinstance(run.get("matchConfig"), dict) else {}
    if not isinstance(match, dict):
        return
    cards = match.get("cards") if isinstance(match.get("cards"), list) else []
    kind = str(request.get("type") or "")
    value = str(request.get("value") or "")
    active_name = _match_active_name(state, run)

    if not teacher or (teacher and kind == "select" and cfg.get("teacherControlled")):
        if kind == "select":
            if not actor or (actor != active_name and not (teacher and cfg.get('teacherControlled'))):
                return
            if match.get("locked") or match.get("complete") or match.get("pendingResolution"):
                return
            if int(match.get("previewUntil") or 0) > int(time.time() * 1000):
                return
            selected = match.get("selected") if isinstance(match.get("selected"), list) else []
            matched = set(str(x) for x in (match.get("matched") if isinstance(match.get("matched"), list) else []))
            if len(selected) >= 2 or value in selected or value in matched:
                return
            card = next((x for x in cards if isinstance(x, dict) and str(x.get("id") or "") == value), None)
            if not card:
                return
            if not selected:
                match["turnStart"] = _match_snapshot(match)
            selected = list(selected) + [value]
            match["selected"] = selected
            card_num = next((i + 1 for i, x in enumerate(cards) if isinstance(x, dict) and str(x.get("id") or "") == value), 0)
            match["message"] = f"{actor} revealed card {card_num}."
            if len(selected) == 2:
                picked = [next((x for x in cards if isinstance(x, dict) and str(x.get("id") or "") == cid), None) for cid in selected]
                is_match = bool(picked[0] and picked[1] and str(picked[0].get("pairId") or "") == str(picked[1].get("pairId") or ""))
                match["attempts"] = int(match.get("attempts", 0) or 0) + 1
                match["locked"] = True
                match["pendingResolution"] = {
                    "result": "match" if is_match else "miss",
                    "cards": selected[:],
                    "player": actor,
                    "nonce": "mr_" + secrets.token_hex(5),
                    "resolveAt": int(time.time() * 1000) + 1300,
                }
                if is_match:
                    match["matched"] = list(dict.fromkeys([*(match.get("matched") or []), *selected]))
                    if str(cfg.get("scoring") or "pairs") != "no_score":
                        scores = match.setdefault("scores", {})
                        scores[actor] = int(scores.get(actor, 0) or 0) + 1
                        team = _match_team_index(run, actor)
                        if team >= 0:
                            team_scores = match.setdefault("teamScores", {})
                            key = str(team)
                            team_scores[key] = int(team_scores.get(key, team_scores.get(team, 0)) or 0) + 1
                    match["message"] = f"MATCH! {actor} found a pair."
                else:
                    match["message"] = "No match — remember those cards."
            return

        if kind == "consult_open":
            if not cfg.get("crewConsult") or actor != active_name:
                return
            selected = match.get("selected") if isinstance(match.get("selected"), list) else []
            if len(selected) != 1:
                return
            match["consult"] = {"open": True, "promptCardId": selected[0], "suggestions": {}}
            match["message"] = "Crew Consult is open — teammates are sending suggestions."
            return

        if kind == "consult_suggest":
            consult = match.get("consult") if isinstance(match.get("consult"), dict) else {}
            if not consult.get("open") or actor == active_name:
                return
            active_team = _match_team_index(run, active_name)
            actor_team = _match_team_index(run, actor)
            if active_team < 0 or actor_team != active_team:
                return
            matched = set(str(x) for x in (match.get("matched") if isinstance(match.get("matched"), list) else []))
            selected = set(str(x) for x in (match.get("selected") if isinstance(match.get("selected"), list) else []))
            card = next((x for x in cards if isinstance(x, dict) and str(x.get("id") or "") == value), None)
            if not card or value in matched or value in selected:
                return
            suggestions = consult.setdefault("suggestions", {})
            suggestions[actor] = value
            return

        if kind == "consult_close":
            if actor != active_name:
                return
            consult = match.get("consult") if isinstance(match.get("consult"), dict) else {}
            consult["open"] = False
            return
        return

    if kind == "preview":
        # An educator may grant eight seconds to memorize the board.
        # Never change cards or scores, and never allow picks during preview.
        if match.get("complete") or match.get("pendingResolution") or match.get("selected"):
            return
        if int(match.get("previewUntil") or 0) > int(time.time() * 1000):
            return
        match["previewUntil"] = int(time.time() * 1000) + 8000
        match["message"] = "MEMORY BOOST — study every card before they hide!"
        return

    if kind == "preview_stop":
        match["previewUntil"] = 0
        match["message"] = "MEMORY BOOST finished. Continue finding pairs."
        return

    if kind == "resolve":
        pending = match.get("pendingResolution")
        if not isinstance(pending, dict):
            return
        if match.get("pauseAfterReveal"):
            return
        match["lastResolved"] = {
            "result": str(pending.get("result") or ""),
            "cards": copy.deepcopy(pending.get("cards") or []),
            "player": str(pending.get("player") or ""),
        }
        turn_start = match.get("turnStart")
        if isinstance(turn_start, dict):
            history = match.setdefault("history", [])
            history.append(copy.deepcopy(turn_start))
            if len(history) > 20:
                del history[:-20]
        match["selected"] = []
        match["pendingResolution"] = None
        match["turnStart"] = None
        match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}
        all_cards = len(cards)
        matched_count = len(match.get("matched") or [])
        if all_cards > 0 and matched_count >= all_cards:
            match["complete"] = True
            match["locked"] = True
            match["message"] = "BOARD CLEARED! Every pair has been found."
        else:
            go_again = str(pending.get("result") or "") == "match" and str(cfg.get("turnRule") or "one_each") == "match_go_again"
            if not go_again:
                _match_advance_turn(state, run)
            match["locked"] = bool(match.get("teacherLocked"))
            if cfg.get("teacherControlled"):
                match["message"] = "Pair found! Call the next two numbers." if go_again else "Ready for the next two numbers — teacher selects the cards."
            else:
                nxt = _match_active_name(state, run) or "Next player"
                match["message"] = f"{nxt} matched — go again!" if go_again else f"{nxt} is up — pick two cards."
        return

    if kind == "toggle_lock":
        match["teacherLocked"] = not bool(match.get("teacherLocked"))
        match["locked"] = bool(match.get("teacherLocked")) or isinstance(match.get("pendingResolution"), dict)
        match["message"] = "Board locked by Mission Control." if match.get("teacherLocked") else "Board resumed."
        return

    if kind == "toggle_pause":
        match["pauseAfterReveal"] = not bool(match.get("pauseAfterReveal"))
        match["message"] = "Pause After Reveal is ON." if match.get("pauseAfterReveal") else "Pause After Reveal is OFF."
        return

    if kind == "continue":
        if isinstance(match.get("pendingResolution"), dict):
            match["pauseAfterReveal"] = False
            _match_apply_request(state, run, actor, {"type": "resolve"}, teacher=True)
        return

    if kind == "undo":
        history = match.get("history") if isinstance(match.get("history"), list) else []
        if history:
            prev = history.pop()
            _match_restore(match, prev)
            match["history"] = history
            match["teacherLocked"] = False
            match["locked"] = False
            match["pendingResolution"] = None
            match["turnStart"] = None
            match["message"] = "Last turn undone by Mission Control."
        return

    if kind == "retry":
        base = match.get("turnStart")
        history = match.get("history") if isinstance(match.get("history"), list) else []
        if not isinstance(base, dict) and history:
            base = history.pop()
        if isinstance(base, dict):
            _match_restore(match, base)
            match["history"] = history
            match["teacherLocked"] = False
            match["locked"] = False
            match["pendingResolution"] = None
            match["turnStart"] = None
            match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}
            match["message"] = ("Teacher may select two numbers again." if cfg.get("teacherControlled") else f"{_match_active_name(state, run) or 'Player'} retries the turn.")
        return

    if kind == "skip":
        # A pending reveal may already have credited the pair. Skipping must
        # discard that in-progress result before rotating the active player.
        turn_start = match.get("turnStart")
        if isinstance(turn_start, dict):
            _match_restore(match, turn_start)
        match["selected"] = []
        match["pendingResolution"] = None
        match["turnStart"] = None
        match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}
        _match_advance_turn(state, run)
        match["locked"] = bool(match.get("teacherLocked"))
        match["message"] = ("Turn skipped. Teacher may select the next two numbers." if cfg.get("teacherControlled") else f"{_match_active_name(state, run) or 'Next player'} is up.")
        return

    if kind == "next_team":
        if str(cfg.get("mode") or "individual") != "teams":
            return
        match["selected"] = []
        match["pendingResolution"] = None
        match["turnStart"] = None
        match["consult"] = {"open": False, "promptCardId": None, "suggestions": {}}
        _match_advance_turn(state, run, force_team=True)
        match["locked"] = bool(match.get("teacherLocked"))
        match["message"] = f"{_match_active_name(state, run) or 'Next player'} is up for the next team."
        return

    if kind == "mark_match":
        # Backward-compatible teacher override: a successful pair has already
        # been matched and scored automatically on the student's second pick.
        # Never award the same pair a second point during a live reveal.
        selected = match.get("selected") if isinstance(match.get("selected"), list) else []
        if len(selected) != 2 or match.get("pendingResolution") or any(
            str(card_id) in {str(x) for x in (match.get("matched") or [])}
            for card_id in selected
        ):
            return
        player = _match_active_name(state, run) or "Player"
        match["matched"] = list(dict.fromkeys([*(match.get("matched") or []), *selected]))
        if str(cfg.get("scoring") or "pairs") != "no_score":
            scores = match.setdefault("scores", {})
            scores[player] = int(scores.get(player, 0) or 0) + 1
            team = _match_team_index(run, player)
            if team >= 0:
                team_scores = match.setdefault("teamScores", {})
                key = str(team)
                team_scores[key] = int(team_scores.get(key, team_scores.get(team, 0)) or 0) + 1
        match["pendingResolution"] = {
            "result": "match",
            "cards": selected[:],
            "player": player,
            "nonce": "mr_" + secrets.token_hex(5),
            "resolveAt": int(time.time() * 1000) + 300,
        }
        match["locked"] = True
        match["message"] = "Mission Control marked this pair as a match."
        return

    if kind == "return_pair":
        last = match.get("lastResolved")
        if isinstance(last, dict) and str(last.get("result") or "") == "match":
            last_cards = set(str(x) for x in (last.get("cards") or []))
            match["matched"] = [x for x in (match.get("matched") or []) if str(x) not in last_cards]
            player = str(last.get("player") or "")
            scores = match.setdefault("scores", {})
            if player and int(scores.get(player, 0) or 0) > 0:
                scores[player] = max(0, int(scores.get(player, 0) or 0) - 1)
            team = _match_team_index(run, player)
            if team >= 0:
                team_scores = match.setdefault("teamScores", {})
                key = str(team)
                if int(team_scores.get(key, team_scores.get(team, 0)) or 0) > 0:
                    team_scores[key] = max(0, int(team_scores.get(key, team_scores.get(team, 0)) or 0) - 1)
            match["complete"] = False
            match["locked"] = bool(match.get("teacherLocked"))
            match["lastResolved"] = None
            match["message"] = "Last matched pair returned to the board."


def _bingo_ensure_card_for_student(state: dict, name: str) -> bool:
    """Give a late-arriving student one persistent private card without resetting the game."""
    run = state.get("activityRun") if isinstance(state, dict) else None
    if not isinstance(run, dict) or run.get("activityId") != "bingo-game" or run.get("phase") not in ("lobby", "running"):
        return False
    config = run.get("bingoConfig") if isinstance(run.get("bingoConfig"), dict) else {}
    bingo = run.get("bingo") if isinstance(run.get("bingo"), dict) else None
    if not isinstance(bingo, dict) or not name:
        return False
    try:
        size = max(3, min(6, int(config.get("size") or 4)))
    except (TypeError, ValueError):
        size = 4
    count = size * size
    center = count // 2 if config.get("free") and size % 2 else -1
    cards = bingo.setdefault("cards", {})
    if not isinstance(cards, dict):
        return False
    existing = cards.get(name)
    if isinstance(existing, list) and len(existing) == count:
        return False
    items = config.get("items") if isinstance(config.get("items"), list) else []
    ids = list(dict.fromkeys(str(item.get("id") or "") for item in items if isinstance(item, dict) and item.get("id")))
    needed = count - (1 if center >= 0 else 0)
    if len(ids) < needed:
        return False
    picked = secrets.SystemRandom().sample(ids, needed)
    card = []
    for index in range(count):
        card.append("free" if index == center else picked.pop(0))
    cards[name] = card
    return True


def _bingo_winning_sets(size: int, pattern: str) -> list[list[int]]:
    n = max(3, min(6, int(size or 4)))
    rows = [[r * n + col for col in range(n)] for r in range(n)]
    cols = [[row * n + col for row in range(n)] for col in range(n)]
    if pattern == "corners":
        return [[0, n - 1, n * (n - 1), n * n - 1]]
    if pattern == "x":
        return [[*(i * n + i for i in range(n)), *(i * n + (n - 1 - i) for i in range(n))]]
    if pattern == "blackout":
        return [list(range(n * n))]
    return rows + cols + [
        [i * n + i for i in range(n)],
        [i * n + (n - 1 - i) for i in range(n)],
    ]


def _bingo_claim_valid(run: dict, name: str) -> bool:
    cfg = run.get("bingoConfig") if isinstance(run.get("bingoConfig"), dict) else {}
    bingo = run.get("bingo") if isinstance(run.get("bingo"), dict) else {}
    cards = bingo.get("cards") if isinstance(bingo.get("cards"), dict) else {}
    ids = cards.get(name) if isinstance(cards.get(name), list) else []
    if not ids:
        return False
    marks_map = bingo.get("marks") if isinstance(bingo.get("marks"), dict) else {}
    marked = {str(x) for x in (marks_map.get(name) if isinstance(marks_map.get(name), list) else [])}
    called = {str(x) for x in (bingo.get("called") if isinstance(bingo.get("called"), list) else [])}
    valid_marked = {
        str(item_id)
        for item_id in ids
        if str(item_id) == "free" or (str(item_id) in marked and str(item_id) in called)
    }
    try:
        size = int(cfg.get("size", 4) or 4)
    except (TypeError, ValueError):
        size = 4
    pattern = str(cfg.get("pattern") or "line")
    for win_set in _bingo_winning_sets(size, pattern):
        if all(0 <= idx < len(ids) and str(ids[idx]) in valid_marked for idx in win_set):
            return True
    return False


def _bingo_apply_request(state: dict, run: dict, actor: str, request: dict, teacher: bool = False) -> None:
    bingo = run.get("bingo") if isinstance(run.get("bingo"), dict) else None
    cfg = run.get("bingoConfig") if isinstance(run.get("bingoConfig"), dict) else {}
    if not isinstance(bingo, dict):
        return
    kind = str(request.get("type") or "")
    value = str(request.get("value") or "")
    items = cfg.get("items") if isinstance(cfg.get("items"), list) else []
    item_ids = {str(x.get("id") or "") for x in items if isinstance(x, dict)}

    if not teacher:
        if not actor:
            return
        cards = bingo.get("cards") if isinstance(bingo.get("cards"), dict) else {}
        card_ids = cards.get(actor) if isinstance(cards.get(actor), list) else []
        if kind == "mark":
            if value == "free" or value not in {str(x) for x in card_ids}:
                return
            called = {str(x) for x in (bingo.get("called") if isinstance(bingo.get("called"), list) else [])}
            if value not in called:
                return
            marks = bingo.setdefault("marks", {})
            own = {str(x) for x in (marks.get(actor) if isinstance(marks.get(actor), list) else [])}
            if value in own:
                own.remove(value)
            else:
                own.add(value)
            marks[actor] = list(own)
            # The old claim is no longer actionable after the student's marks change.
            for old_claim in bingo.get("claims", []):
                if isinstance(old_claim, dict) and old_claim.get("name") == actor and old_claim.get("status") == "pending":
                    old_claim["status"] = "dismissed"
            results = bingo.setdefault("claimResults", {})
            results.pop(actor, None)
            return
        if kind == "claim":
            # Ignore double-taps until the player changes their marks.
            if any(isinstance(claim, dict) and claim.get("name") == actor and claim.get("status") == "pending"
                   for claim in bingo.get("claims", [])):
                return
            valid = _bingo_claim_valid(run, actor)
            claim = {
                "id": "claim_" + secrets.token_hex(6),
                "name": actor,
                "valid": bool(valid),
                "at": int(time.time() * 1000),
                "status": "pending",
            }
            claims = bingo.setdefault("claims", [])
            claims.insert(0, claim)
            results = bingo.setdefault("claimResults", {})
            results[actor] = {
                "valid": bool(valid),
                "at": claim["at"],
                "message": "BINGO verified! Waiting for teacher reveal." if valid else "Not yet — your card does not have a valid Bingo yet.",
            }
            bingo["message"] = f"{actor} has a verified BINGO claim!" if valid else f"{actor} claimed Bingo — not valid yet."
            return
        return

    if kind == "student_call_alerts":
        # Teacher-only visual setting. Never change the canonical called list,
        # card eligibility, marks, claims, or winner validation.
        if value in ("on", "off"):
            bingo["studentCallAlerts"] = value == "on"
        return

    if kind == "call_next":
        called = [str(x) for x in (bingo.get("called") if isinstance(bingo.get("called"), list) else [])]
        order = [str(x) for x in (bingo.get("callOrder") if isinstance(bingo.get("callOrder"), list) else [])]
        next_id = next((x for x in order if x not in called and x in item_ids), "")
        if not next_id:
            bingo["message"] = "All call items have been used."
            return
        bingo["current"] = next_id
        bingo["called"] = called + [next_id]
        bingo["callNonce"] = int(bingo.get("callNonce", 0) or 0) + 1
        item = next((x for x in items if isinstance(x, dict) and str(x.get("id") or "") == next_id), None)
        call_side = item.get("call") if isinstance(item, dict) and isinstance(item.get("call"), dict) else {}
        label = str(call_side.get("label") or call_side.get("value") or "next item")
        bingo["message"] = f"Called {label}."
        return

    if kind == "repeat":
        if bingo.get("current"):
            bingo["callNonce"] = int(bingo.get("callNonce", 0) or 0) + 1
            bingo["message"] = "Repeating the last call."
        return

    if kind == "reveal_claim":
        claims = bingo.get("claims") if isinstance(bingo.get("claims"), list) else []
        claim = next((x for x in claims if isinstance(x, dict) and str(x.get("id") or "") == value
                      and x.get("valid") and x.get("status") != "dismissed"), None)
        if not claim:
            return
        name = str(claim.get("name") or "")
        # Verify again at reveal time: a previous valid claim may have gone stale.
        if not _bingo_claim_valid(run, name):
            claim["status"] = "dismissed"
            claim["valid"] = False
            bingo.setdefault("claimResults", {})[name] = {
                "valid": False,
                "at": int(time.time() * 1000),
                "message": "Your card changed. Keep playing, then claim BINGO again.",
            }
            bingo["message"] = f"{name}'s earlier claim is no longer a winning pattern."
            return
        cards = bingo.get("cards") if isinstance(bingo.get("cards"), dict) else {}
        marks = bingo.get("marks") if isinstance(bingo.get("marks"), dict) else {}
        bingo["reveal"] = {
            "name": name,
            "claimId": str(claim.get("id") or ""),
            "card": copy.deepcopy(cards.get(name) if isinstance(cards.get(name), list) else []),
            "marks": copy.deepcopy(marks.get(name) if isinstance(marks.get(name), list) else []),
            "at": int(time.time() * 1000),
        }
        claim["status"] = "revealed"
        bingo.setdefault("claimResults", {})[name] = {
            "valid": True,
            "at": int(time.time() * 1000),
            "message": "YOU WON! Your Bingo card is on the shared screen!",
        }
        bingo["message"] = f"{name} has BINGO!"
        return

    if kind == "dismiss_claim":
        claims = bingo.get("claims") if isinstance(bingo.get("claims"), list) else []
        claim = next((x for x in claims if isinstance(x, dict) and str(x.get("id") or "") == value), None)
        if claim:
            claim["status"] = "dismissed"
        return

    if kind == "clear_reveal":
        bingo["reveal"] = None
        bingo["message"] = "Continue calling when ready."


def _stale_si_plus_navigation(current: Optional[dict], incoming: dict) -> bool:
    """Reject delayed teacher snapshots from an older SI+ slide navigation.

    Each Next, Previous or Jump increments siPlusNavRevision in the live
    presentation run. An older teacher tab must not rewind the server's
    authoritative slide index while students are answering.
    """
    if not isinstance(current, dict) or not isinstance(incoming, dict):
        return False
    active = current.get("activityRun")
    candidate = incoming.get("activityRun")
    if not isinstance(active, dict) or not isinstance(candidate, dict):
        return False
    if str(active.get("activityId") or "") != str(candidate.get("activityId") or ""):
        return False
    if str(active.get("runToken") or "") != str(candidate.get("runToken") or ""):
        return False
    aid = str(active.get("activityId") or "")
    if not any(isinstance(item, dict) and item.get("type") == "presentation" and
               str(item.get("id") or "") == aid for item in current.get("activities", [])
               if isinstance(current.get("activities"), list)):
        return False

    def revision(run):
        value = run.get("siPlusNavRevision", 0)
        try:
            parsed = int(value)
            return parsed if isinstance(value, (int, float)) and 0 < parsed <= 1_000_000_000 else 0
        except (TypeError, ValueError, OverflowError):
            return 0

    latest, incoming_revision = revision(active), revision(candidate)
    if incoming_revision < latest:
        return True
    if latest and incoming_revision == latest:
        try:
            return int(active.get("slideIndex", 0)) != int(candidate.get("slideIndex", 0))
        except (TypeError, ValueError):
            return True
    return False


async def websocket_handler(request: web.Request) -> web.WebSocketResponse:
    role = (request.query.get("role") or "client").lower()
    if role == "teacher" and not teacher_authorized(request):
        raise web.HTTPUnauthorized(text="Teacher login required")
    code = (request.query.get("code") or "").strip().upper()
    sid = (request.query.get("sid") or "").strip()
    if role == "student" and (code != CURRENT_JOIN_CODE or (sid and sid != CURRENT_SESSION_ID)):
        raise web.HTTPForbidden(text="Class code expired or invalid")
    if role == "shared" and sid and sid != CURRENT_SESSION_ID:
        raise web.HTTPForbidden(text="Shared-screen session expired")

    ws = web.WebSocketResponse(heartbeat=20, receive_timeout=None, max_msg_size=32 * 1024 * 1024)
    await ws.prepare(request)
    CLIENTS.add(ws)
    CLIENT_META[ws] = {"role": role, "code": code, "session_id": sid or CURRENT_SESSION_ID, "connected_at": time.time()}

    await _send_current_state(ws)
    await ws.send_json({"type": "join_code", **session_urls(effective_origin(request))})

    try:
        async for msg in ws:
            if msg.type == WSMsgType.TEXT:
                try:
                    data = json.loads(msg.data)
                except json.JSONDecodeError:
                    continue
                mtype = data.get("type")
                if mtype == "hello":
                    meta = CLIENT_META.get(ws, {})
                    if data.get("student_token") and not meta.get("student_token"):
                        meta["student_token"] = str(data.get("student_token"))
                    if data.get("student_name") and not meta.get("student_name"):
                        meta["student_name"] = str(data.get("student_name"))
                    CLIENT_META[ws] = meta
                    if role == "student" and _multiplayer_student_identity(
                        LATEST_STATE, str(meta.get("student_token") or ""), str(meta.get("student_name") or "")
                    ):
                        token = str(meta.get("student_token") or "")
                        name = str(meta.get("student_name") or "")
                        if _multiplayer_set_presence(token, name, True):
                            await broadcast({"type": "state", "state": LATEST_STATE})
                        await broadcast({"type": "presence", "student_token": token, "student_name": name, "online": True}, exclude=ws)
                    await _send_current_state(ws)
                elif mtype == "starwheel_action" and isinstance(data.get("request"), dict):
                    request_data = copy.deepcopy(data["request"])
                    if role == "student":
                        meta = CLIENT_META.get(ws, {})
                        token = str(meta.get("student_token") or data.get("student_token") or "")
                        name = str(meta.get("student_name") or data.get("student_name") or "")
                        if token and not meta.get("student_token"):
                            meta["student_token"] = token
                        if name and not meta.get("student_name"):
                            meta["student_name"] = name
                        CLIENT_META[ws] = meta
                    elif role == "teacher":
                        name = str(data.get("student_name") or request_data.get("name") or "")
                    else:
                        continue
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    run = current.get("activityRun") if isinstance(current, dict) else None
                    if isinstance(run, dict) and str(run.get("activityId") or "") == "starwheel-game" and str(run.get("phase") or "") == "running" and name:
                        if role == "student" and not _multiplayer_student_identity(
                            current, str(CLIENT_META.get(ws, {}).get("student_token") or ""), name
                        ):
                            continue
                        if _multiplayer_action_replayed(run, "starwheel", name, request_data):
                            continue
                        request_data["name"] = name
                        _starwheel_apply_request(current, run, name, request_data)
                        _multiplayer_remember_action(run, "starwheel", name, request_data)
                        save_runtime_state(current)
                        await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "match_action" and isinstance(data.get("request"), dict):
                    request_data = copy.deepcopy(data["request"])
                    meta = CLIENT_META.get(ws, {})
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    run = current.get("activityRun") if isinstance(current, dict) else None
                    if not isinstance(run, dict) or str(run.get("activityId") or "") != "match-game" or str(run.get("phase") or "") != "running":
                        continue
                    if role == "student":
                        token = str(meta.get("student_token") or data.get("student_token") or "")
                        name = str(meta.get("student_name") or data.get("student_name") or "")
                        if token and not meta.get("student_token"):
                            meta["student_token"] = token
                        if name and not meta.get("student_name"):
                            meta["student_name"] = name
                        CLIENT_META[ws] = meta
                        if not _multiplayer_student_identity(current, token, name):
                            continue
                        actor = name
                    elif role == "teacher":
                        actor = "Teacher"
                    else:
                        continue
                    if _multiplayer_action_replayed(run, "match", actor, request_data):
                        continue
                    request_data["name"] = actor
                    if role == "teacher":
                        _match_apply_request(current, run, actor, request_data, teacher=True)
                    else:
                        _match_apply_request(current, run, actor, request_data, teacher=False)
                    _multiplayer_remember_action(run, "match", actor, request_data)
                    save_runtime_state(current)
                    await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "bingo_action" and isinstance(data.get("request"), dict):
                    request_data = copy.deepcopy(data["request"])
                    meta = CLIENT_META.get(ws, {})
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    run = current.get("activityRun") if isinstance(current, dict) else None
                    if not isinstance(run, dict) or str(run.get("activityId") or "") != "bingo-game" or str(run.get("phase") or "") != "running":
                        continue
                    if role == "student":
                        token = str(meta.get("student_token") or data.get("student_token") or "")
                        name = str(meta.get("student_name") or data.get("student_name") or "")
                        if token and not meta.get("student_token"):
                            meta["student_token"] = token
                        if name and not meta.get("student_name"):
                            meta["student_name"] = name
                        CLIENT_META[ws] = meta
                        identity = _student_by_identity(current, token, "") if token else None
                        if identity is None and not token and name:
                            legacy = _student_by_identity(current, "", name)
                            if isinstance(legacy, dict) and not legacy.get("studentToken"):
                                identity = legacy
                        if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                            continue
                        request_data["name"] = name
                        actor = name
                    elif role == "teacher":
                        actor = "Teacher"
                    else:
                        continue
                    if _multiplayer_action_replayed(run, "bingo", actor, request_data):
                        continue
                    if role == "teacher":
                        _bingo_apply_request(current, run, actor, request_data, teacher=True)
                    else:
                        _bingo_apply_request(current, run, actor, request_data, teacher=False)
                    _multiplayer_remember_action(run, "bingo", actor, request_data)
                    save_runtime_state(current)
                    await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "signal_sequence_action" and isinstance(data.get("request"), dict):
                    if role != "student":
                        continue
                    meta = CLIENT_META.get(ws, {})
                    token = str(meta.get("student_token") or data.get("student_token") or "")
                    name = str(meta.get("student_name") or data.get("student_name") or "")
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    if not isinstance(current, dict) or not token or not name:
                        continue
                    identity = _student_by_identity(current, token, "")
                    if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                        continue
                    run = current.get("activityRun")
                    if not isinstance(run, dict):
                        continue
                    if _multiplayer_action_replayed(run, "signal", name, data["request"]):
                        # A retry is already processed: preserve the one accepted
                        # press while reporting this repeat as unaccepted.
                        await ws.send_json({
                            "type": "signal_sequence_ack",
                            "id": str(data["request"].get("id") or "")[:100],
                            "ok": False,
                        })
                        continue
                    # A confirmed response lets the student distinguish an
                    # accepted press from an unavailable or stale round.
                    accepted = apply_signal_sequence_action(current, run, name, data["request"])
                    if accepted:
                        _multiplayer_remember_action(run, "signal", name, data["request"])
                        save_runtime_state(current)
                    await ws.send_json({
                        "type": "signal_sequence_ack",
                        "id": str(data["request"].get("id") or "")[:100],
                        "ok": bool(accepted),
                    })
                    if accepted:
                        await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "four_in_line_action" and isinstance(data.get("request"), dict):
                    if role != "student":
                        continue
                    meta = CLIENT_META.get(ws, {})
                    token = str(meta.get("student_token") or data.get("student_token") or "")
                    name = str(meta.get("student_name") or data.get("student_name") or "")
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    if not isinstance(current, dict) or not token or not name:
                        continue
                    identity = _student_by_identity(current, token, "")
                    if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                        continue
                    run = current.get("activityRun")
                    if not isinstance(run, dict):
                        continue
                    if _multiplayer_action_replayed(run, "four", name, data["request"]):
                        continue
                    if apply_four_in_line_action(current, run, name, data["request"]):
                        _multiplayer_remember_action(run, "four", name, data["request"])
                        save_runtime_state(current)
                        await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "dominoes_action" and isinstance(data.get("request"), dict):
                    if role != "student":
                        continue
                    meta = CLIENT_META.get(ws, {})
                    token = str(meta.get("student_token") or data.get("student_token") or "")
                    name = str(meta.get("student_name") or data.get("student_name") or "")
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    if not isinstance(current, dict) or not token or not name:
                        continue
                    identity = _student_by_identity(current, token, "")
                    if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                        continue
                    run = current.get("activityRun")
                    if not isinstance(run, dict):
                        continue
                    if _multiplayer_action_replayed(run, "dominoes", name, data["request"]):
                        continue
                    if apply_dominoes_action(current, run, name, data["request"]):
                        _multiplayer_remember_action(run, "dominoes", name, data["request"])
                        save_runtime_state(current)
                        await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "cosmic_action" and isinstance(data.get("request"), dict):
                    if role != "student":
                        continue
                    meta = CLIENT_META.get(ws, {})
                    token = str(meta.get("student_token") or data.get("student_token") or "")
                    name = str(meta.get("student_name") or data.get("student_name") or "")
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    if not isinstance(current, dict) or not token or not name:
                        continue
                    identity = _student_by_identity(current, token, "")
                    if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                        continue
                    run = current.get("activityRun")
                    if not isinstance(run, dict):
                        continue
                    if _multiplayer_action_replayed(run, "cosmic", name, data["request"]):
                        continue
                    if apply_cosmic_action(current, run, name, data["request"]):
                        _multiplayer_remember_action(run, "cosmic", name, data["request"])
                        save_runtime_state(current)
                        await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "game_show_action" and isinstance(data.get("request"), dict):
                    if role != "student":
                        continue
                    request_data = copy.deepcopy(data["request"])
                    meta = CLIENT_META.get(ws, {})
                    token = str(meta.get("student_token") or data.get("student_token") or "")
                    name = str(meta.get("student_name") or data.get("student_name") or "")
                    if token and not meta.get("student_token"):
                        meta["student_token"] = token
                    if name and not meta.get("student_name"):
                        meta["student_name"] = name
                    CLIENT_META[ws] = meta
                    current = copy.deepcopy(LATEST_STATE) if isinstance(LATEST_STATE, dict) else None
                    run = current.get("activityRun") if isinstance(current, dict) else None
                    if not isinstance(run, dict) or str(run.get("phase") or "") != "running" or not name:
                        continue
                    # Bind Survey/Million requests to an enrolled student, just like
                    # Bingo. A socket cannot submit a buzzer or answer for an
                    # arbitrary name supplied in a message.
                    identity = _student_by_identity(current, token, "") if token else None
                    if identity is None and not token and name:
                        legacy = _student_by_identity(current, "", name)
                        if isinstance(legacy, dict) and not legacy.get("studentToken"):
                            identity = legacy
                    if not isinstance(identity, dict) or str(identity.get("n") or "") != name:
                        continue
                    request_data["name"] = name
                    game = str(request_data.get("game") or "")
                    activity_id = str(run.get("activityId") or "")
                    if _multiplayer_action_replayed(run, "game-show-" + game, name, request_data):
                        continue
                    if game == "crew-survey" and activity_id == "crew-survey-game":
                        _crew_survey_apply_request(current, run, name, request_data)
                    elif game == "million" and activity_id == "million-game":
                        _million_apply_request(current, run, name, request_data)
                    else:
                        continue
                    _multiplayer_remember_action(run, "game-show-" + game, name, request_data)
                    save_runtime_state(current)
                    await broadcast({"type": "state", "state": LATEST_STATE}, exclude=None)
                elif mtype == "state" and isinstance(data.get("state"), dict):
                    if role == "teacher":
                        if _stale_si_plus_navigation(LATEST_STATE, data["state"]):
                            # The latest valid teacher slide is already stored.
                            # Resync the stale teacher window without broadcasting
                            # a rewind to students or the classroom projector.
                            await _send_current_state(ws)
                            continue
                        save_runtime_state(data["state"])
                    elif role == "student":
                        meta = CLIENT_META.get(ws, {})
                        # Lock the socket to its first established student identity.
                        # Later whole-state messages cannot switch to another student.
                        token = str(meta.get("student_token") or data.get("student_token") or "")
                        name = str(meta.get("student_name") or data.get("student_name") or "")
                        if token and not meta.get("student_token"):
                            meta["student_token"] = token
                        if name and not meta.get("student_name"):
                            meta["student_name"] = name
                        CLIENT_META[ws] = meta
                        merged = merge_student_snapshot(LATEST_STATE, data["state"], token, name)
                        save_runtime_state(merged)
                        if _multiplayer_student_identity(LATEST_STATE, token, name):
                            _multiplayer_set_presence(token, name, True)
                            await broadcast({"type": "presence", "student_token": token, "student_name": name, "online": True}, exclude=ws)
                    else:
                        # Shared-screen clients are view-only.
                        continue
                    await broadcast({"type": "state", "state": LATEST_STATE}, exclude=ws)
                    if role == "student":
                        await _send_current_state(ws)
                elif mtype == "session_reset" and role == "teacher":
                    save_runtime_state(None)
                    request.app["quick_poll"].reset()
                    await broadcast({"type": "session_reset"}, exclude=ws)
            elif msg.type in (WSMsgType.ERROR, WSMsgType.CLOSE, WSMsgType.CLOSED):
                break
    finally:
        meta = CLIENT_META.get(ws, {})
        CLIENTS.discard(ws)
        CLIENT_META.pop(ws, None)
        if role == "student" and meta.get("student_name"):
            token = str(meta.get("student_token") or "")
            name = str(meta.get("student_name") or "")
            if not student_connection_present(token, name):
                try:
                    if _multiplayer_set_presence(token, name, False):
                        await broadcast({"type": "state", "state": LATEST_STATE})
                    if _multiplayer_student_identity(LATEST_STATE, token, name):
                        await broadcast({"type": "presence", "student_token": token, "student_name": name, "online": False})
                except Exception:
                    pass
    return ws


def create_app() -> web.Application:
    app = web.Application(client_max_size=190 * 1024 * 1024)
    quick_poll = QuickPollService(db, lambda: CURRENT_SESSION_ID, lambda: LATEST_STATE,
                                  teacher_authorized, lambda: CURRENT_JOIN_CODE)
    app["quick_poll"] = quick_poll
    app.router.add_get("/", index)
    app.router.add_get("/index.html", index)
    # Explicit routes for the holographic login and dashboard assets.
    # Missing routes previously caused silent CSS/JS 404s in production.
    app.router.add_get("/d0971a35-bfe5-452f-aee5-a335312d36ad.png", lambda request: web.FileResponse(ROOT / "d0971a35-bfe5-452f-aee5-a335312d36ad.png", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/bridge.jpg", lambda request: web.FileResponse(ROOT / "bridge.jpg", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-login-keypad.js", lambda request: web.FileResponse(ROOT / "teacher-login-keypad.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-login-keypad.css", lambda request: web.FileResponse(ROOT / "teacher-login-keypad.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-login-bridge.svg", lambda request: web.FileResponse(ROOT / "teacher-login-bridge.svg", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-login-holographic.css", lambda request: web.FileResponse(ROOT / "teacher-login-holographic.css", headers={"Cache-Control": "no-store"}))
    # Whitelisted icons from the approved dashboard artwork pack. No arbitrary files served.
    dashboard_art_names = {
        "navigation_icons": {"lobby", "activities", "agenda", "ready_check", "raise_hand", "buzz", "ask_for_help", "picture_prompt", "quick_poll"},
        "activity_icons": {"si_plus", "star_wheel", "bingo", "board", "crew_survey", "cosmic_cards", "signal", "match", "pixel_reveal"},
        "details": {"space_window_left_reference", "space_window_right_reference"},
        "reference": {"approved_dashboard_concept"},
    }
    async def dashboard_art(request):
        kind = request.match_info["kind"]
        filename = request.match_info["filename"]
        if not filename.endswith(".png") or filename[:-4] not in dashboard_art_names.get(kind, set()):
            raise web.HTTPNotFound()
        asset = ROOT / "SI_Mothership_Dashboard_Visual_Assets" / kind / filename
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"Cache-Control": "public, max-age=3600"})
    app.router.add_get("/dashboard-art/{kind}/{filename}", dashboard_art)

    # Review console artwork: fixed allowlist; no runtime classroom data or arbitrary file reads.
    review_console_art = {
        "chassis.png": ROOT / "MATCH_PIXEL_REVEAL_Art_Pack_V1" / "implementation" / "shared" / "panels" / "large_ui_panel_frame.png",
        "bridge.webp": ROOT / "assets" / "si-plus-teacher-v1" / "backgrounds" / "si_home_primary_1600x900.webp",
    }
    # Original concept crops uploaded for the teacher review build.
    original_review_root = ROOT / "mothership-original-concept-assets" / "mission-review-art" / "original"
    review_console_art.update({
        name + ".png": original_review_root / (name + ".png")
        for name in ("header-logo", "chassis-bottom", "si-plus", "star-wheel", "bingo",
                     "board", "crew-survey", "cosmic-cards", "signal", "match", "pixel-reveal")
    })
    async def review_console_asset(request):
        path = review_console_art.get(request.match_info["filename"])
        if path is None or not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600"})
    review_console_art["activity-art.json"] = ROOT / "mothership-activity-art.json"
    app.router.add_get("/mission-review-art/{filename}", review_console_asset)

    # Review 40: immutable, real WebP portraits. Load the six small JSON
    # bundles once; do not place large data URLs into classroom snapshots.
    cinematic_avatars = []
    for part in range(1, 7):
        bundle = json.loads((ROOT / "cinematic-avatar-art" / f"part-{part:02d}.json").read_text(encoding="utf-8"))
        if not isinstance(bundle, list) or len(bundle) != (30 if part < 6 else 20):
            raise RuntimeError("Invalid cinematic avatar bundle")
        for encoded in bundle:
            portrait = base64.b64decode(encoded, validate=True)
            if portrait[:4] != b"RIFF" or portrait[8:12] != b"WEBP":
                raise RuntimeError("Invalid cinematic WebP portrait")
            cinematic_avatars.append(portrait)
    if len(cinematic_avatars) != 170 or len(set(cinematic_avatars)) != 170:
        raise RuntimeError("Cinematic avatar library must have 170 distinct portraits")

    async def cinematic_avatar(request):
        name = request.match_info["filename"]
        if not re.fullmatch(r"[0-9]{3}\.webp", name):
            raise web.HTTPNotFound()
        number = int(name[:3])
        if not 1 <= number <= len(cinematic_avatars):
            raise web.HTTPNotFound()
        return web.Response(body=cinematic_avatars[number - 1], content_type="image/webp",
                            headers={"Cache-Control": "public, max-age=31536000, immutable"})

    app.router.add_get("/cinematic-avatar-v40/{filename}", cinematic_avatar)



    # Dedicated decorative command deck graphics; only known files are exposed.
    deck_art_names = {"radar-scanner.svg", "alerts-monitor.svg", "holographic-action.svg", "panel-frame.svg", "deck-floor-trim.svg"}
    async def deck_art(request):
        name = request.match_info["filename"]
        if name not in deck_art_names:
            raise web.HTTPNotFound()
        path = ROOT / "assets" / "command-deck-v2" / name
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600", "Content-Type": "image/svg+xml"})
    app.router.add_get("/command-deck-art/{filename}", deck_art)

    # Raster graphics generated from repository-owned source illustrations.
    # Whitelist fixed names; these images never contain classroom data.
    deck_raster_names = {"roster-scanner.png", "alerts-platform.png", "action-face.png", "deck-trim.png"}
    async def deck_raster(request):
        name = request.match_info["filename"]
        if name not in deck_raster_names:
            raise web.HTTPNotFound()
        path = ROOT / "assets" / "command-deck-v3" / name
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600", "Content-Type": "image/png"})
    app.router.add_get("/command-deck-raster/{filename}", deck_raster)


    app.router.add_get("/dashboard-polish.css", lambda request: web.FileResponse(ROOT / "dashboard-polish.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/dashboard-polish.js", lambda request: web.FileResponse(ROOT / "dashboard-polish.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/spotlight.html", lambda request: web.FileResponse(ROOT / "spotlight.html", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/randomizer", lambda request: web.FileResponse(ROOT / "randomizer.html", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/randomizer-v4.css", lambda request: web.FileResponse(ROOT / "randomizer-v4.css", headers={"Cache-Control": "no-store", "Content-Type": "text/css"}))
    # Whitelisted visual-only Randomizer assets uploaded by the teacher.
    # Never expose arbitrary files from the repository or persisted student data.
    randomizer_art_allowlist = {
        "backgrounds": {"wheel_bridge_bg.webp", "slot_bridge_bg.webp", "lottery_bridge_bg.webp", "cards_bridge_bg.webp"},
        "mode-thumbnails": {"wheel_mode_tile.webp", "slot_mode_tile.webp", "lottery_mode_tile.webp", "cards_mode_tile.webp"},
        "components": {
            "wheel_rim_overlay.svg", "wheel_rim_overlay.png",
            "wheel_pointer.svg", "wheel_pointer.png",
            "slot_machine_chassis.svg", "slot_machine_chassis.png",
            "lottery_machine_frame.svg", "lottery_machine_frame.png",
            "lottery_ball_blank.svg", "lottery_ball_blank.png",
            "mystery_card_back.svg", "mystery_card_back.png",
            "mystery_card_face_blank.svg", "mystery_card_face_blank.png",
            "winner_plaque_blank.svg", "winner_plaque_blank.png",
            "stage_pedestal_blank.svg", "stage_pedestal_blank.png",
            "teacher_studio_panel.svg", "teacher_studio_panel.png",
            "randomizer_app_icon.svg", "randomizer_app_icon.png",
        },
        "overlays": {"shared_display_hud.svg", "shared_display_hud.png"},
    }
    async def randomizer_art(request):
        category, filename = request.match_info["category"], request.match_info["filename"]
        if filename not in randomizer_art_allowlist.get(category, set()):
            raise web.HTTPNotFound()
        asset = ROOT / "SI_Mothership_Randomizer_Art_Pack" / "assets" / category / filename
        if not asset.is_file():
            raise web.HTTPNotFound()
        content_type = "image/svg+xml" if filename.endswith(".svg") else ("image/webp" if filename.endswith(".webp") else ("image/png" if filename.endswith(".png") else "application/octet-stream"))
        return web.FileResponse(asset, headers={"Cache-Control": "public, max-age=3600", "Content-Type": content_type})
    app.router.add_get("/randomizer-art/{category}/{filename}", randomizer_art)

    # Approved cinematic concept crops. The client uses these as art textures
    # behind live controls, never as screenshots replacing real choices.
    async def randomizer_concept_art(request):
        mode = request.match_info["mode"]
        if mode not in {"wheel", "slot", "lottery", "cards"}:
            raise web.HTTPNotFound()
        asset = ROOT / "references" / (mode + "_approved_concept.png")
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"Cache-Control": "public, max-age=3600", "Content-Type": "image/png"})
    app.router.add_get("/randomizer-concept/{mode}.png", randomizer_concept_art)

    # Textured, independent visual layers for the classroom Randomizer.
    # Explicit allowlist prevents arbitrary file access to project/student data.
    textured_randomizer_files = {
        "lottery_machine_shell.png", "lottery_glass_overlay.png", "lottery_ball_blank.png",
        "slot_machine_shell.png", "slot_reel_window_overlay.png",
        "wheel_housing.png", "mystery_card_back.png",
        "mystery_card_face_blank.png", "cards_stage_base.png", "winner_plaque_blank.png",
    }
    async def randomizer_textured_art(request):
        name = request.match_info["filename"]
        if name not in textured_randomizer_files:
            raise web.HTTPNotFound()
        asset = ROOT / "assets" / "randomizer-v3" / name
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={
            "Cache-Control": "public, max-age=3600",
            "Content-Type": "image/png",
        })
    app.router.add_get("/randomizer-textured/{filename}", randomizer_textured_art)
    app.router.add_get("/randomizer-textures-v9.css", lambda request: web.FileResponse(
        ROOT / "randomizer-textures-v9.css",
        headers={"Cache-Control": "no-store", "Content-Type": "text/css"},
    ))



    app.router.add_get("/teacher", teacher_console)
    app.router.add_get("/teacher/", teacher_console)
    app.router.add_get("/student-device-setup.cmd", student_device_setup)
    app.router.add_get("/million-studio.js", lambda request: web.FileResponse(Path(__file__).with_name("million-studio.js"), headers={"Cache-Control": "no-store"}))
    app.router.add_get("/million-studio.css", lambda request: web.FileResponse(Path(__file__).with_name("million-studio.css"), headers={"Cache-Control": "no-store"}))
    app.router.add_get("/orbit-polish.js", lambda request: web.FileResponse(ROOT / "orbit-polish.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/orbit-polish.css", lambda request: web.FileResponse(ROOT / "orbit-polish.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/pixel-batch.js", lambda request: web.FileResponse(ROOT / "pixel-batch.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/pixel-batch.css", lambda request: web.FileResponse(ROOT / "pixel-batch.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/orbit-nebula.svg", lambda request: web.FileResponse(ROOT / "orbit-nebula.svg", headers={"Cache-Control": "no-store"}))
    # ORBIT v5 graphical surfaces (decorative, safely allowlisted).
    orbit_art_files = frozenset((
        "orbit-galaxy-stage.svg", "orbit-question-planet.svg",
        "orbit-hull-panel.svg", "orbit-response-pod.svg",
        "orbit-moon-badge.svg", "orbit-graphic-button.svg",
        "orbit-student-terminal.svg", "orbit-solar-chamber.svg",
    ))
    async def orbit_art_v5(request):
        name = request.match_info["asset"]
        if name not in orbit_art_files:
            raise web.HTTPNotFound()
        path = ROOT / "assets" / "orbit-v5" / name
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={
            "Content-Type": "image/svg+xml",
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
        })
    app.router.add_get("/orbit-v5/{asset}", orbit_art_v5)
    # ORBIT v6: uploaded cinematic PNG components, never render the full
    # reference mockup as live gameplay. Text and classroom state stay native.
    orbit_v6_pngs = frozenset((
        "01_orbit_logo.png", "02_awaiting_crew_ideas_badge.png",
        "03_transmitted_counter_badge.png", "04_question_planet_with_orbits.png",
        "05_response_pod_shell.png", "06_footer_banner.png",
        "07_teacher_mission_control_shell.png",
        "08_student_response_terminal_shell.png",
        "09_solar_grouping_chamber.png",
    ))
    async def orbit_art_v6(request):
        asset = request.match_info["asset"]
        if asset not in orbit_v6_pngs:
            raise web.HTTPNotFound()
        path = ROOT / "orbit_asset_pack" / asset
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
        })
    app.router.add_get("/orbit-v6/{asset}", orbit_art_v6)


    app.router.add_get("/word-grid.js", lambda request: web.FileResponse(ROOT / "word-grid.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/word-grid.css", lambda request: web.FileResponse(ROOT / "word-grid.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/dominoes.js", lambda request: web.FileResponse(ROOT / "dominoes.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/dominoes.css", lambda request: web.FileResponse(ROOT / "dominoes.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/four-in-line.js", lambda request: web.FileResponse(ROOT / "four-in-line.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/four-in-line-bridge.js", lambda request: web.FileResponse(ROOT / "four-in-line-bridge.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/four-in-line.css", lambda request: web.FileResponse(ROOT / "four-in-line.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/signal-sequence.js", lambda request: web.FileResponse(ROOT / "signal-sequence.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/signal-sequence-bridge.js", lambda request: web.FileResponse(ROOT / "signal-sequence-bridge.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/signal-sequence.css", lambda request: web.FileResponse(ROOT / "signal-sequence.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/student-companion.css", lambda request: web.FileResponse(ROOT / "student-companion.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/shared-activity-transitions.js", lambda request: web.FileResponse(ROOT / "shared-activity-transitions.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/student-companion.js", lambda request: web.FileResponse(ROOT / "student-companion.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-unified-controls.js", lambda request: web.FileResponse(ROOT / "teacher-unified-controls.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/teacher-unified-controls.css", lambda request: web.FileResponse(ROOT / "teacher-unified-controls.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/si-plus-polish.js", lambda request: web.FileResponse(ROOT / "si-plus-polish.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/si-plus-polish.css", lambda request: web.FileResponse(ROOT / "si-plus-polish.css", headers={"Cache-Control": "no-store"}))
    async def si_plus_teacher_art(request):
        category, name = request.match_info["category"], request.match_info["filename"]
        if category not in {"backgrounds", "panels", "buttons", "branding", "icons"} or not re.fullmatch(r"[A-Za-z0-9_-]+[.](?:png|webp|svg)", name):
            raise web.HTTPNotFound()
        file = ROOT / "assets" / "si-plus-teacher-v1" / category / name
        if not file.is_file():
            raise web.HTTPNotFound()
        mime = "image/svg+xml" if name.endswith(".svg") else ("image/webp" if name.endswith(".webp") else "image/png")
        return web.FileResponse(file, headers={"Content-Type": mime, "Cache-Control": "public, max-age=3600"})
    app.router.add_get("/si-plus-teacher-art/{category}/{filename}", si_plus_teacher_art)
    app.router.add_get("/si-plus-teacher-v1.css", lambda request: web.FileResponse(ROOT / "si-plus-teacher-v1.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/si-plus-teacher-v1.js", lambda request: web.FileResponse(ROOT / "si-plus-teacher-v1.js", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/si-plus-teacher-studio-v2.css", lambda request: web.FileResponse(ROOT / "si-plus-teacher-studio-v2.css", headers={"Cache-Control": "no-store"}))
    app.router.add_get("/si-plus-teacher-studio-v2.js", lambda request: web.FileResponse(ROOT / "si-plus-teacher-studio-v2.js", headers={"Cache-Control": "no-store"}))

    # Public, allowlisted teacher-view art from the uploaded MATCH/PIXEL pack.
    async def match_pixel_teacher_art(request):
        section = request.match_info["section"]
        group = request.match_info["group"]
        filename = request.match_info["filename"]
        allowed = (section == "match" and group == "backgrounds") or (section == "pixel_reveal" and group == "backgrounds") or (section == "shared" and group in {"branding", "buttons", "panels"})
        if not allowed or not re.fullmatch(r"[A-Za-z0-9_-]+[.]png", filename):
            raise web.HTTPNotFound()
        path = ROOT / "MATCH_PIXEL_REVEAL_Art_Pack_V1" / "implementation" / section / group / filename
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600", "Content-Type": "image/png"})
    app.router.add_get("/mp-teacher-art/{section}/{group}/{filename}", match_pixel_teacher_art)
    app.router.add_get("/match-pixel-teacher-art-v1.css", lambda request: web.FileResponse(ROOT / "match-pixel-teacher-art-v1.css", headers={"Cache-Control": "no-store", "Content-Type": "text/css"}))
    app.router.add_get("/match-pixel-teacher-art-v1.js", lambda request: web.FileResponse(ROOT / "match-pixel-teacher-art-v1.js", headers={"Cache-Control": "no-store", "Content-Type": "application/javascript"}))

    # MATCH Illustrated V2: use newly uploaded PNGs with existing root SVG fallback.
    # Explicit file patterns and directory checks prevent path traversal.
    async def match_illustrated_v2_asset(request):
        filename = request.match_info["filename"]
        if not re.fullmatch(r"[a-z0-9_-]+[.](?:svg|png)", filename):
            raise web.HTTPNotFound()
        if filename.endswith(".png"):
            asset = ROOT / "MATCH_Illustrated_V2_GitHub" / "assets" / "match-illustrated-v2" / filename
            mimetype = "image/png"
        else:
            asset = ROOT / "assets" / "match-illustrated-v2" / filename
            mimetype = "image/svg+xml"
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"Cache-Control": "public,max-age=3600", "Content-Type": mimetype})
    app.router.add_get("/match-v2-art/{filename}", match_illustrated_v2_asset)
    app.router.add_get("/match-illustrated-v2.css", lambda request: web.FileResponse(ROOT / "match-illustrated-v2.css", headers={"Cache-Control": "no-store", "Content-Type": "text/css"}))
    app.router.add_get("/match-illustrated-v2-png.css", lambda request: web.FileResponse(ROOT / "match-illustrated-v2-png.css", headers={"Cache-Control": "no-store", "Content-Type": "text/css"}))

    # Activity Library V2: allowlisted, text-free SVG artwork and browse-only UI.
    async def activity_library_v2_art(request):
        filename = request.match_info["filename"]
        if not re.fullmatch(r"[a-z0-9_-]+[.]svg", filename):
            raise web.HTTPNotFound()
        asset = ROOT / "assets" / "activity-library-v2" / filename
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600"})
    app.router.add_get("/activity-library-v2-art/{filename}", activity_library_v2_art)

    async def activity_library_v3_art(request):
        filename = request.match_info["filename"]
        if not re.fullmatch(r"[a-z0-9-]+[.]svg", filename):
            raise web.HTTPNotFound()
        asset = ROOT / "assets" / "activity-library-v3" / filename
        if not asset.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(asset, headers={"Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600"})
    app.router.add_get("/activity-library-v3-art/{filename}", activity_library_v3_art)
    app.router.add_get("/activity-library-concept-v2.css", lambda request: web.FileResponse(ROOT / "activity-library-concept-v2.css", headers={"Content-Type": "text/css", "Cache-Control": "no-store"}))
    app.router.add_get("/activity-library-concept-v2.js", lambda request: web.FileResponse(ROOT / "activity-library-concept-v2.js", headers={"Content-Type": "application/javascript", "Cache-Control": "no-store"}))




    app.router.add_get("/match-arcade.js", match_arcade_script)
    app.router.add_get("/match-arcade.css", match_arcade_style)
    app.router.add_get("/match-builder.js", match_builder_script)
    app.router.add_get("/match-builder.css", match_builder_style)
    app.router.add_get("/bingo-board-studio.js", bingo_board_studio_script)
    app.router.add_get("/bingo-board-studio.css", bingo_board_studio_style)
    # Strictly allowlisted, generated from the approved Bingo Studio art pack.
    async def bingo_studio_artwork(request: web.Request) -> web.Response:
        from bingo_studio_art import get_art_path
        filename = request.match_info["filename"]
        path = get_art_path(filename)
        if path is None:
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "public, max-age=3600", "Content-Type": "image/webp"})
    app.router.add_get("/bingo-studio-art/{filename}", bingo_studio_artwork)
    app.router.add_get("/cosmic-cards.js", cosmic_cards_script)
    app.router.add_get("/cosmic-cards.css", cosmic_cards_style)
    app.router.add_get("/cosmic-cc-emblem.svg", cosmic_cards_artwork)
    app.router.add_get("/cosmic-cards-app.svg", cosmic_cards_artwork)
    app.router.add_get("/minefield-app-icon.webp", minefield_app_artwork)
    app.router.add_get("/assets/minefield-v2/{folder}/{name}", minefield_v2_graphic)
    app.router.add_get("/minefield-v2.css", minefield_v2_stylesheet)
    app.router.add_get("/minefield-feedback.js", minefield_feedback_script)
    app.router.add_get("/tools/scientific-calculator", scientific_calculator)
    app.router.add_get("/tools/scientific-calculator/", scientific_calculator)
    app.router.add_get("/tools/scientific-calculator/engine.js", scientific_calculator_engine)
    app.router.add_get("/api/health", health)
    app.router.add_get("/api/info", info)
    app.router.add_get("/api/join-check", join_check)
    app.router.add_get("/api/session/info", session_info)
    app.router.add_get("/api/teacher/shared-displays", shared_display_status)
    app.router.add_get("/api/qr", qr_png)
    app.router.add_post("/api/teacher/login", teacher_login)
    app.router.add_get("/api/teacher/status", teacher_status)
    app.router.add_post("/api/teacher/logout", teacher_logout)
    app.router.add_get("/api/storage", storage_snapshot)
    app.router.add_get("/api/avatar-library", avatar_library_snapshot)
    app.router.add_post("/api/storage", storage_write)
    app.router.add_post("/api/session/new", new_session_handler)
    app.router.add_get("/ws", websocket_handler)
    aac_plus_server.install(app, DATA_DIR, teacher_authorized, ROOT, PUBLIC_BASE_URL)
    quick_poll.install(app)
    si_plus_video_server.install(app, DATA_DIR, teacher_authorized)
    return app


async def open_browser_later() -> None:
    if NO_BROWSER or PUBLIC_BASE_URL or os.getenv("RENDER") or os.getenv("RAILWAY_ENVIRONMENT"):
        return
    await asyncio.sleep(1.0)
    try:
        webbrowser.open(LOCAL_ORIGIN + "/")
    except Exception:
        pass


async def main() -> None:
    init_db()
    app = create_app()
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, HOST, PORT)
    await site.start()

    urls = session_urls(PUBLIC_ORIGIN)
    print("\n" + "=" * 72)
    print(f" SI MOTHERSHIP v{APP_VERSION} — LARGER SHARED SCREEN PREVIEW")
    print("=" * 72)
    print(f" Teacher:       {PUBLIC_ORIGIN}/")
    print(f" Student:       {urls['student_url']}")
    print(f" 2nd Screen:    {urls['shared_url']}")
    print(" Teacher key:   configured (not displayed)")
    print(f" Student code:  {CURRENT_JOIN_CODE}")
    print(f" Data file:     {DB_PATH.name}")
    print("\nHosted-ready session server. Use PUBLIC_BASE_URL behind HTTPS if your host does not forward headers.")
    print("Starting a new session creates a fresh join code and clears old runtime state.")
    print("Keep this window open while using Mothership.")
    print("=" * 72 + "\n")
    sys.stdout.flush()

    asyncio.create_task(open_browser_later())
    stop = asyncio.Event()
    try:
        await stop.wait()
    except (KeyboardInterrupt, asyncio.CancelledError):
        pass
    finally:
        await runner.cleanup()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
