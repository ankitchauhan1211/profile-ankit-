import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';

/* =========================================================================
   ROYAL CHESS — single-file React implementation (no external chess libs)
   Theme: matte-black palace room, walnut/maple inlaid board, gold accents,
   glassmorphism panels, Cinzel + Inter typography.
   =========================================================================
   Board coordinates: row 0 = rank 8 (top, black side), row 7 = rank 1
   (bottom, white side). col 0 = file 'a', col 7 = file 'h'.
   A piece is stored as { type: 'K'|'Q'|'R'|'B'|'N'|'P', color: 'w'|'b' }.
   ========================================================================= */

const ROYAL_STYLES = `@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Cinzel+Decorative:wght@700&family=Inter:wght@400;500;600;700&display=swap');

:root {
  --bg-black: #0a0908;
  --bg-vignette: #050403;
  --gold: #d4af37;
  --gold-bright: #f3d98a;
  --gold-deep: #8a6a1f;
  --gold-soft: rgba(212, 175, 55, 0.35);
  --gold-faint: rgba(212, 175, 55, 0.14);
  --walnut-dark: #241207;
  --walnut: #3a1e0f;
  --walnut-light: #5a3418;
  --maple: #e6cd9e;
  --maple-light: #f2e2bd;
  --maple-shadow: #c9a568;
  --glass-bg: rgba(18, 15, 12, 0.55);
  --glass-border: rgba(212, 175, 55, 0.22);
  --ivory: #f7f1e1;
  --jet: #0c0b0a;
  --text-primary: #f1e9d6;
  --text-secondary: #c8b98f;
  --text-dim: #8a7c5c;
  --success: #9fd6a0;
  --danger: #d4595a;
  --warning: #e0b155;
  --radius-lg: 16px;
  --radius-md: 10px;
  --radius-sm: 7px;
}

* {
  box-sizing: border-box;
}

html, body, #root {
  height: 100%;
}

body {
  margin: 0;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}

.app-chess {
  min-height: 100vh;
  width: 100%;
  color: var(--text-primary);
  background:
    radial-gradient(ellipse 900px 500px at 50% -8%, rgba(212, 175, 55, 0.10) 0%, transparent 55%),
    radial-gradient(ellipse 700px 700px at 8% 100%, rgba(90, 52, 24, 0.16) 0%, transparent 55%),
    radial-gradient(ellipse 700px 700px at 95% 90%, rgba(90, 52, 24, 0.12) 0%, transparent 55%),
    radial-gradient(circle at 50% 40%, #14100c 0%, var(--bg-black) 55%, var(--bg-vignette) 100%);
  padding: 24px;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 90px;
  position: relative;
}

.app-chess::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image:
    repeating-linear-gradient(0deg, rgba(255,255,255,0.012) 0px, transparent 1px, transparent 2px),
    repeating-linear-gradient(90deg, rgba(255,255,255,0.012) 0px, transparent 1px, transparent 2px);
  opacity: 0.5;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

.chess-container {
  width: 100%;
  max-width: 1300px;
  display: grid;
  grid-template-columns: 300px minmax(320px, 720px) 300px;
  gap: 22px;
  align-items: start;
  justify-content: center;
}

.glass {
  background: var(--glass-bg);
  backdrop-filter: blur(20px) saturate(1.15);
  -webkit-backdrop-filter: blur(20px) saturate(1.15);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  box-shadow:
    0 14px 40px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 223, 150, 0.06),
    inset 0 0 40px rgba(212, 175, 55, 0.03);
  position: relative;
}

.glass::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  background: linear-gradient(160deg, rgba(243, 217, 138, 0.35), rgba(212, 175, 55, 0) 30%, rgba(212, 175, 55, 0) 70%, rgba(243, 217, 138, 0.15));
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}

.side-panel {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 17px;
  min-height: 500px;
  animation: panel-fade-in 0.6s ease both;
}

@keyframes panel-fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ------------------------------------------------------------------ */
/* Title / status                                                      */
/* ------------------------------------------------------------------ */

.app-title {
  margin: 0;
  font-family: 'Cinzel Decorative', 'Cinzel', serif;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 1px;
}

.title-accent {
  background: linear-gradient(120deg, var(--gold-deep) 0%, var(--gold-bright) 35%, var(--gold) 55%, var(--gold-bright) 75%, var(--gold-deep) 100%);
  background-size: 220% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 18px var(--gold-soft));
  animation: shimmer-gold 6s linear infinite;
}

@keyframes shimmer-gold {
  to { background-position: 220% center; }
}

.status-badge {
  padding: 11px 14px;
  border-radius: var(--radius-md);
  font-family: 'Cinzel', serif;
  font-weight: 600;
  font-size: 13px;
  letter-spacing: 0.4px;
  text-align: center;
  border: 1px solid transparent;
  transition: all 0.25s ease;
}

.status-playing {
  background: rgba(212, 175, 55, 0.08);
  border-color: var(--gold-soft);
  color: var(--gold-bright);
}

.status-check {
  background: rgba(224, 177, 85, 0.12);
  border-color: rgba(224, 177, 85, 0.55);
  color: var(--warning);
  animation: pulse-warning 1s ease-in-out infinite;
}

.status-checkmate {
  background: rgba(212, 89, 90, 0.15);
  border-color: rgba(212, 89, 90, 0.6);
  color: var(--danger);
}

.status-stalemate,
.status-draw {
  background: rgba(200, 185, 143, 0.1);
  border-color: rgba(200, 185, 143, 0.35);
  color: var(--text-secondary);
}

@keyframes pulse-warning {
  0%, 100% { box-shadow: 0 0 0 rgba(224, 177, 85, 0); }
  50% { box-shadow: 0 0 18px rgba(224, 177, 85, 0.5); }
}

.mode-badge {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  background: rgba(212, 175, 55, 0.05);
  border: 1px solid rgba(212, 175, 55, 0.14);
  font-size: 11px;
  letter-spacing: 0.3px;
  color: var(--text-secondary);
  font-family: 'Inter', sans-serif;
}

.mode-change-link {
  background: none;
  border: none;
  color: var(--gold);
  font-size: 11px;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
  font-family: 'Inter', sans-serif;
}

.mode-change-link:hover {
  color: var(--gold-bright);
}

.turn-indicator {
  display: flex;
  gap: 10px;
}

.turn-chip {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(212, 175, 55, 0.1);
  font-size: 12px;
  font-family: 'Cinzel', serif;
  letter-spacing: 0.3px;
  color: var(--text-dim);
  transition: all 0.3s ease;
}

.turn-chip.active {
  border-color: var(--gold-soft);
  color: var(--gold-bright);
  box-shadow: 0 0 16px var(--gold-faint), inset 0 0 12px rgba(212, 175, 55, 0.06);
  background: rgba(212, 175, 55, 0.07);
}

.turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.turn-dot-white {
  background: radial-gradient(circle at 35% 30%, var(--ivory), #cbb98c);
  box-shadow: 0 0 6px rgba(247, 241, 225, 0.7);
}

.turn-dot-black {
  background: radial-gradient(circle at 35% 30%, #2a2622, var(--jet));
  border: 1px solid var(--gold-deep);
}

/* ------------------------------------------------------------------ */
/* Info grid + captured pieces                                         */
/* ------------------------------------------------------------------ */

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.info-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 9px 4px;
  border-radius: var(--radius-sm);
  background: rgba(212, 175, 55, 0.04);
  border: 1px solid rgba(212, 175, 55, 0.08);
}

.info-label {
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-dim);
  font-family: 'Inter', sans-serif;
}

.info-value {
  font-family: 'Cinzel', serif;
  font-size: 16px;
  font-weight: 700;
  color: var(--gold-bright);
}

.captured-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 6px;
  border-top: 1px solid var(--glass-border);
}

.captured-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.captured-label {
  font-size: 10.5px;
  color: var(--text-dim);
  letter-spacing: 0.2px;
}

.captured-pieces {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  min-height: 26px;
  font-size: 19px;
  line-height: 1;
}

.captured-piece {
  animation: piece-drop 0.4s ease both;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.6));
}

@keyframes piece-drop {
  from { opacity: 0; transform: translateY(-6px) scale(0.6); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.none-captured {
  color: var(--text-dim);
  font-size: 12px;
  font-style: italic;
}

/* ------------------------------------------------------------------ */
/* Controls                                                             */
/* ------------------------------------------------------------------ */

.controls-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
  margin-top: auto;
}

.btn {
  cursor: pointer;
  border: 1px solid var(--glass-border);
  background: rgba(212, 175, 55, 0.045);
  color: var(--text-primary);
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  font-family: 'Inter', sans-serif;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.2px;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease, border-color 0.18s ease;
}

.btn:hover:not(:disabled) {
  transform: translateY(-2px);
  border-color: var(--gold);
  box-shadow: 0 6px 20px var(--gold-faint), 0 0 0 1px var(--gold-soft) inset;
  background: rgba(212, 175, 55, 0.1);
  color: var(--gold-bright);
}

.btn:active:not(:disabled) {
  transform: translateY(0);
}

.btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, var(--gold-deep), var(--gold), var(--gold-bright));
  color: #1a1206;
  border: 1px solid var(--gold-bright);
  font-weight: 700;
  box-shadow: 0 6px 22px var(--gold-faint);
}

.btn-primary:hover:not(:disabled) {
  box-shadow: 0 8px 28px var(--gold-soft);
  filter: brightness(1.08);
  color: #1a1206;
}

.btn-sound {
  grid-column: span 2;
}

.btn-small {
  padding: 6px 10px;
  font-size: 15px;
}

.viewing-note {
  font-size: 11.5px;
  color: var(--warning);
  text-align: center;
  padding: 8px;
  border-radius: var(--radius-sm);
  background: rgba(224, 177, 85, 0.07);
  border: 1px solid rgba(224, 177, 85, 0.28);
  font-style: italic;
}

/* ------------------------------------------------------------------ */
/* Board                                                                */
/* ------------------------------------------------------------------ */

.board-wrapper {
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.board {
  position: relative;
  width: min(100%, 640px);
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  overflow: hidden;
  border: 10px solid;
  border-image: linear-gradient(135deg, var(--gold-deep), var(--gold-bright) 20%, var(--gold) 45%, var(--gold-bright) 55%, var(--gold-deep) 75%, var(--gold) 100%) 1;
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.5),
    0 24px 70px rgba(0, 0, 0, 0.7),
    0 0 46px rgba(212, 175, 55, 0.18),
    inset 0 0 24px rgba(0, 0, 0, 0.5);
  animation: board-in 0.7s ease both;
  background: var(--walnut-dark);
}

.board-squares {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(8, 1fr);
  transition: filter 0.25s ease;
}

@keyframes board-in {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}

.board-squares-blurred {
  filter: blur(2px) brightness(0.5);
}

.square {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s ease;
}

.square.light {
  background:
    repeating-linear-gradient(100deg, rgba(255,255,255,0.05) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, var(--maple-light), var(--maple) 55%, var(--maple-shadow) 100%);
}

.square.dark {
  background:
    repeating-linear-gradient(100deg, rgba(0,0,0,0.14) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, var(--walnut-light), var(--walnut) 55%, var(--walnut-dark) 100%);
}

.square.light:hover {
  background:
    repeating-linear-gradient(100deg, rgba(255,255,255,0.06) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, var(--maple-light), #d9bd85 55%, var(--maple-shadow) 100%);
}

.square.dark:hover {
  background:
    repeating-linear-gradient(100deg, rgba(0,0,0,0.14) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, #6b3f1e, var(--walnut) 55%, var(--walnut-dark) 100%);
}

.square.selected {
  box-shadow: inset 0 0 0 3px var(--gold-bright), inset 0 0 22px rgba(212, 175, 55, 0.35);
}

.square.last-move {
  background:
    linear-gradient(rgba(212, 175, 55, 0.22), rgba(212, 175, 55, 0.22));
}

.square.last-move.light {
  background:
    repeating-linear-gradient(100deg, rgba(255,255,255,0.05) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, rgba(230, 205, 158, 0.9), rgba(212, 175, 55, 0.35));
}

.square.last-move.dark {
  background:
    repeating-linear-gradient(100deg, rgba(0,0,0,0.14) 0px, transparent 3px, transparent 7px),
    linear-gradient(155deg, rgba(90, 52, 24, 0.9), rgba(138, 106, 31, 0.4));
}

.square.king-check {
  box-shadow: inset 0 0 0 3px var(--danger);
  animation: check-glow 1s ease-in-out infinite;
}

@keyframes check-glow {
  0%, 100% { box-shadow: inset 0 0 0 3px var(--danger), inset 0 0 12px rgba(212, 89, 90, 0.3); }
  50% { box-shadow: inset 0 0 0 3px var(--danger), inset 0 0 28px rgba(212, 89, 90, 0.75); }
}

.move-dot {
  position: absolute;
  width: 24%;
  height: 24%;
  border-radius: 50%;
  background: radial-gradient(circle, var(--gold-bright) 0%, rgba(212, 175, 55, 0.45) 70%);
  box-shadow: 0 0 12px var(--gold-soft);
  pointer-events: none;
  animation: dot-in 0.2s ease both;
}

.capture-ring {
  position: absolute;
  inset: 6%;
  border-radius: 50%;
  border: 4px solid var(--gold-bright);
  box-shadow: 0 0 14px rgba(243, 217, 138, 0.6);
  pointer-events: none;
  animation: dot-in 0.2s ease both;
}

@keyframes dot-in {
  from { opacity: 0; transform: scale(0.4); }
  to { opacity: 1; transform: scale(1); }
}

.coord {
  position: absolute;
  font-size: 9.5px;
  font-family: 'Cinzel', serif;
  font-weight: 700;
  color: rgba(0, 0, 0, 0.3);
  pointer-events: none;
}

.square.dark .coord {
  color: rgba(255, 223, 150, 0.35);
}

.coord-rank {
  top: 3px;
  left: 4px;
}

.coord-file {
  bottom: 3px;
  right: 5px;
}

.piece {
  font-size: min(9vmin, 56px);
  line-height: 1;
  transition: transform 0.14s ease;
  will-change: transform;
}

.piece-white {
  color: var(--ivory);
  text-shadow:
    0 1px 0 #fffdf5,
    0 -1px 1px rgba(0,0,0,0.15),
    0 4px 6px rgba(0, 0, 0, 0.55),
    0 0 14px rgba(255, 245, 210, 0.25);
}

.piece-black {
  color: var(--jet);
  text-shadow:
    0 1px 0 #2a2622,
    0 -1px 1px rgba(212, 175, 55, 0.25),
    0 4px 8px rgba(0, 0, 0, 0.7),
    0 0 10px rgba(212, 175, 55, 0.12);
  -webkit-text-stroke: 0.5px rgba(212, 175, 55, 0.35);
}

.square:hover .piece {
  transform: scale(1.1) translateY(-2px);
}

.piece-pop {
  animation: piece-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes piece-pop {
  0% { transform: scale(0.35); opacity: 0.4; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

/* ------------------------------------------------------------------ */
/* Overlays: pause + promotion                                         */
/* ------------------------------------------------------------------ */

.pause-overlay,
.promotion-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 3, 2, 0.68);
  z-index: 10;
  animation: overlay-in 0.2s ease both;
}

@keyframes overlay-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.pause-card,
.promotion-card {
  background: rgba(18, 15, 12, 0.75);
  backdrop-filter: blur(22px);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  padding: 26px 30px;
  text-align: center;
  box-shadow: 0 16px 50px rgba(0, 0, 0, 0.7), 0 0 36px var(--gold-faint);
  animation: card-in 0.28s ease both;
}

@keyframes card-in {
  from { opacity: 0; transform: translateY(10px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.pause-title,
.promotion-title {
  font-family: 'Cinzel', serif;
  font-size: 15px;
  letter-spacing: 0.4px;
  font-weight: 600;
  margin-bottom: 16px;
  color: var(--gold-bright);
}

.promotion-options {
  display: flex;
  gap: 10px;
}

.promotion-btn {
  width: 56px;
  height: 56px;
  font-size: 32px;
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border);
  background: rgba(212, 175, 55, 0.06);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.18s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.promotion-btn:hover {
  border-color: var(--gold-bright);
  box-shadow: 0 0 18px var(--gold-soft);
  transform: translateY(-3px);
  background: rgba(212, 175, 55, 0.14);
}

/* ------------------------------------------------------------------ */
/* Mode-select overlay                                                 */
/* ------------------------------------------------------------------ */

.mode-select-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 3, 2, 0.78);
  z-index: 12;
  animation: overlay-in 0.25s ease both;
  padding: 16px;
}

.mode-select-card {
  background: rgba(18, 15, 12, 0.82);
  backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  padding: 30px 32px;
  text-align: center;
  max-width: 420px;
  width: 100%;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.75), 0 0 40px var(--gold-faint);
  animation: card-in 0.3s ease both;
}

.mode-select-title {
  font-family: 'Cinzel Decorative', 'Cinzel', serif;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.6px;
  color: var(--gold-bright);
  margin-bottom: 22px;
  filter: drop-shadow(0 0 12px var(--gold-faint));
}

.mode-select-options {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.mode-option-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 18px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border);
  background: rgba(212, 175, 55, 0.045);
  color: var(--text-primary);
  transition: all 0.2s ease;
}

.mode-option-btn:hover {
  border-color: var(--gold);
  background: rgba(212, 175, 55, 0.1);
  transform: translateY(-3px);
  box-shadow: 0 8px 24px var(--gold-faint);
}

.mode-option-icon {
  font-size: 26px;
  letter-spacing: 2px;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
}

.mode-option-label {
  font-family: 'Cinzel', serif;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--gold-bright);
  letter-spacing: 0.3px;
}

.mode-option-desc {
  font-size: 10.5px;
  color: var(--text-dim);
  line-height: 1.3;
}

.mode-select-difficulty {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-top: 1px solid var(--glass-border);
  padding-top: 18px;
}

.mode-select-difficulty-label {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-dim);
}

.difficulty-options {
  display: flex;
  gap: 8px;
}

.difficulty-btn {
  flex: 1;
  cursor: pointer;
  padding: 8px 6px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.02);
  color: var(--text-secondary);
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.18s ease;
}

.difficulty-btn:hover {
  border-color: var(--gold-soft);
  color: var(--gold-bright);
}

.difficulty-btn.active {
  background: linear-gradient(135deg, var(--gold-deep), var(--gold));
  border-color: var(--gold-bright);
  color: #1a1206;
  box-shadow: 0 4px 16px var(--gold-faint);
}

/* ------------------------------------------------------------------ */
/* Move history                                                        */
/* ------------------------------------------------------------------ */

.panel-title {
  margin: 0;
  font-family: 'Cinzel', serif;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--gold-bright);
  border-bottom: 1px solid var(--glass-border);
  padding-bottom: 11px;
}

.move-list {
  flex: 1;
  overflow-y: auto;
  max-height: 460px;
  padding-right: 4px;
}

.move-list::-webkit-scrollbar {
  width: 6px;
}

.move-list::-webkit-scrollbar-thumb {
  background: var(--gold-soft);
  border-radius: 4px;
}

.move-list-empty {
  color: var(--text-dim);
  font-size: 12.5px;
  font-style: italic;
  text-align: center;
  padding: 20px 0;
}

.move-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.move-table tr:nth-child(odd) {
  background: rgba(212, 175, 55, 0.025);
}

.move-number {
  color: var(--text-dim);
  padding: 6px 4px 6px 8px;
  width: 32px;
  font-variant-numeric: tabular-nums;
  font-family: 'Cinzel', serif;
}

.move-cell {
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 4px;
  color: var(--text-secondary);
  transition: background 0.15s ease, color 0.15s ease;
  font-variant-numeric: tabular-nums;
}

.move-cell:hover {
  background: rgba(212, 175, 55, 0.09);
  color: var(--gold-bright);
}

.move-cell.current-move {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.22), rgba(212, 175, 55, 0.1));
  color: var(--gold-bright);
  font-weight: 700;
  box-shadow: inset 0 0 0 1px var(--gold-soft);
}

.history-nav {
  display: flex;
  gap: 8px;
  justify-content: center;
  border-top: 1px solid var(--glass-border);
  padding-top: 12px;
}

/* ------------------------------------------------------------------ */
/* Responsive                                                           */
/* ------------------------------------------------------------------ */

@media (max-width: 1100px) {
  .chess-container {
    grid-template-columns: 260px minmax(300px, 600px) 260px;
    gap: 14px;
  }
}

@media (max-width: 860px) {
  .chess-container {
    grid-template-columns: 1fr;
    justify-items: center;
  }

  .side-panel {
    width: 100%;
    max-width: 640px;
    min-height: unset;
  }

  .history-panel .move-list {
    max-height: 220px;
  }

  .board-wrapper {
    width: 100%;
    order: -1;
  }
}

@media (max-width: 480px) {
  .app-chess {
    padding: 12px;
    padding-top: 120px;
  }

  .chess-container {
    gap: 12px;
  }

  .app-title {
    font-size: 21px;
  }

  .controls-grid {
    grid-template-columns: 1fr 1fr;
  }

  .piece {
    font-size: min(11vmin, 44px);
  }

  .promotion-btn {
    width: 46px;
    height: 46px;
    font-size: 26px;
  }
}

@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const UNICODE_PIECES = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};
const PROMOTION_CHOICES = ['Q', 'R', 'B', 'N'];

const KNIGHT_OFFSETS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_OFFSETS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];

/* -------------------------------------------------------------------------
   Pure helpers (board setup, cloning, coordinate math)
   ------------------------------------------------------------------------- */

function createInitialBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: backRank[c], color: 'b' };
    board[1][c] = { type: 'P', color: 'b' };
    board[6][c] = { type: 'P', color: 'w' };
    board[7][c] = { type: backRank[c], color: 'w' };
  }
  return board;
}

function cloneBoard(board) {
  return board.map((row) => row.map((sq) => (sq ? { ...sq } : null)));
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function opposite(color) {
  return color === 'w' ? 'b' : 'w';
}

function fileLetter(col) {
  return FILES[col];
}

function rankNumber(row) {
  return 8 - row;
}

function squareName(row, col) {
  return `${fileLetter(col)}${rankNumber(row)}`;
}

/* -------------------------------------------------------------------------
   Move generation
   ------------------------------------------------------------------------- */

function slideMoves(board, row, col, color, directions) {
  const moves = [];
  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      if (!board[r][c]) {
        moves.push({ row: r, col: c });
      } else {
        if (board[r][c].color !== color) moves.push({ row: r, col: c, capture: true });
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return moves;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c].type === 'K' && board[r][c].color === color) return { row: r, col: c };
    }
  }
  return null;
}

// Is (row,col) attacked by any piece of `byColor`?
function isSquareAttacked(board, row, col, byColor) {
  const pawnDir = byColor === 'w' ? -1 : 1;
  const attackerRow = row - pawnDir;
  for (const dc of [-1, 1]) {
    const r = attackerRow;
    const c = col + dc;
    if (inBounds(r, c) && board[r][c] && board[r][c].type === 'P' && board[r][c].color === byColor) return true;
  }
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inBounds(r, c) && board[r][c] && board[r][c].type === 'N' && board[r][c].color === byColor) return true;
  }
  for (const [dr, dc] of KING_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inBounds(r, c) && board[r][c] && board[r][c].type === 'K' && board[r][c].color === byColor) return true;
  }
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) {
        if (board[r][c].color === byColor && (board[r][c].type === 'R' || board[r][c].type === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) {
        if (board[r][c].color === byColor && (board[r][c].type === 'B' || board[r][c].type === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return false;
}

function isInCheck(state, color) {
  const king = findKing(state.board, color);
  if (!king) return false;
  return isSquareAttacked(state.board, king.row, king.col, opposite(color));
}

// Pseudo-legal moves for the piece at (row,col) — does not yet check for
// self-check. Includes special flags: capture, promotion, enPassant, castle.
function getPseudoMoves(state, row, col) {
  const board = state.board;
  const piece = board[row][col];
  if (!piece) return [];
  const { type, color } = piece;
  let moves = [];

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;
    if (inBounds(row + dir, col) && !board[row + dir][col]) {
      moves.push({ row: row + dir, col, promotion: row + dir === promoRow });
      if (row === startRow && !board[row + 2 * dir][col]) {
        moves.push({ row: row + 2 * dir, col, doubleStep: true });
      }
    }
    for (const dc of [-1, 1]) {
      const r = row + dir;
      const c = col + dc;
      if (inBounds(r, c)) {
        if (board[r][c] && board[r][c].color !== color) {
          moves.push({ row: r, col: c, capture: true, promotion: r === promoRow });
        } else if (state.enPassant && state.enPassant.row === r && state.enPassant.col === c) {
          moves.push({ row: r, col: c, capture: true, enPassant: true });
        }
      }
    }
  } else if (type === 'N') {
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c) && (!board[r][c] || board[r][c].color !== color)) {
        moves.push({ row: r, col: c, capture: !!board[r][c] });
      }
    }
  } else if (type === 'B') {
    moves = slideMoves(board, row, col, color, BISHOP_DIRS);
  } else if (type === 'R') {
    moves = slideMoves(board, row, col, color, ROOK_DIRS);
  } else if (type === 'Q') {
    moves = slideMoves(board, row, col, color, QUEEN_DIRS);
  } else if (type === 'K') {
    for (const [dr, dc] of KING_OFFSETS) {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c) && (!board[r][c] || board[r][c].color !== color)) {
        moves.push({ row: r, col: c, capture: !!board[r][c] });
      }
    }
    // Castling — king must not currently be in check, squares in between
    // must be empty, and the king may not pass through or land on an
    // attacked square.
    const rights = state.castling;
    const homeRow = color === 'w' ? 7 : 0;
    if (row === homeRow && col === 4 && !isInCheck(state, color)) {
      const canK = color === 'w' ? rights.wK : rights.bK;
      const canQ = color === 'w' ? rights.wQ : rights.bQ;
      if (canK) {
        if (
          !board[homeRow][5] && !board[homeRow][6] &&
          board[homeRow][7] && board[homeRow][7].type === 'R' && board[homeRow][7].color === color
        ) {
          if (
            !isSquareAttacked(board, homeRow, 5, opposite(color)) &&
            !isSquareAttacked(board, homeRow, 6, opposite(color))
          ) {
            moves.push({ row: homeRow, col: 6, castle: 'K' });
          }
        }
      }
      if (canQ) {
        if (
          !board[homeRow][3] && !board[homeRow][2] && !board[homeRow][1] &&
          board[homeRow][0] && board[homeRow][0].type === 'R' && board[homeRow][0].color === color
        ) {
          if (
            !isSquareAttacked(board, homeRow, 3, opposite(color)) &&
            !isSquareAttacked(board, homeRow, 2, opposite(color))
          ) {
            moves.push({ row: homeRow, col: 2, castle: 'Q' });
          }
        }
      }
    }
  }
  return moves;
}

// Applies a move descriptor to a board and returns a NEW board.
// Handles en passant capture removal, castling rook movement, and promotion.
function applyMoveToBoard(board, move) {
  const newBoard = cloneBoard(board);
  const { from, to } = move;
  const piece = newBoard[from.row][from.col];
  if (move.enPassant) {
    newBoard[from.row][to.col] = null; // remove the captured pawn
  }
  newBoard[to.row][to.col] = piece;
  newBoard[from.row][from.col] = null;
  if (move.promotion && move.promotionPiece) {
    newBoard[to.row][to.col] = { type: move.promotionPiece, color: piece.color };
  }
  if (move.castle === 'K') {
    const row = from.row;
    newBoard[row][5] = newBoard[row][7];
    newBoard[row][7] = null;
  } else if (move.castle === 'Q') {
    const row = from.row;
    newBoard[row][3] = newBoard[row][0];
    newBoard[row][0] = null;
  }
  return newBoard;
}

// Fully legal moves for the piece at (row,col): pseudo-legal moves filtered
// to exclude any move that would leave the mover's own king in check.
function getLegalMoves(state, row, col) {
  const piece = state.board[row][col];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = getPseudoMoves(state, row, col);
  const legal = [];
  for (const m of pseudo) {
    const testBoard = applyMoveToBoard(state.board, {
      from: { row, col },
      to: { row: m.row, col: m.col },
      enPassant: m.enPassant,
      castle: m.castle,
    });
    const kingPos = findKing(testBoard, piece.color);
    if (kingPos && !isSquareAttacked(testBoard, kingPos.row, kingPos.col, opposite(piece.color))) {
      legal.push(m);
    }
  }
  return legal;
}

function getAllLegalMoves(state, color) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === color) {
        const lm = getLegalMoves(state, r, c);
        for (const m of lm) moves.push({ from: { row: r, col: c }, ...m });
      }
    }
  }
  return moves;
}

function isInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'K') pieces.push({ ...p, r, c });
    }
  }
  if (pieces.length === 0) return true; // K vs K
  if (pieces.length === 1 && (pieces[0].type === 'B' || pieces[0].type === 'N')) return true; // K+minor vs K
  if (pieces.length === 2 && pieces.every((p) => p.type === 'B')) {
    const squareColor = (p) => (p.r + p.c) % 2;
    if (pieces[0].color !== pieces[1].color && squareColor(pieces[0]) === squareColor(pieces[1])) return true;
  }
  return false;
}

function getPositionKey(state) {
  let key = '';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      key += p ? p.color + p.type : '--';
    }
  }
  key += `|${state.turn}|${state.castling.wK ? 1 : 0}${state.castling.wQ ? 1 : 0}${state.castling.bK ? 1 : 0}${state.castling.bQ ? 1 : 0}`;
  key += `|${state.enPassant ? state.enPassant.row + ',' + state.enPassant.col : '-'}`;
  return key;
}

// Builds standard algebraic notation for a move, including disambiguation.
// `state` must be the position BEFORE the move is applied.
function buildNotation(state, moveInfo) {
  const { from, to, piece, capturedPiece, enPassant, castle, promotion, promotionPiece } = moveInfo;
  if (castle === 'K') return 'O-O';
  if (castle === 'Q') return 'O-O-O';

  const pieceLetter = piece.type === 'P' ? '' : piece.type;
  const isCapture = !!capturedPiece || !!enPassant;
  let disambiguation = '';

  if (piece.type !== 'P' && piece.type !== 'K') {
    const others = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (r === from.row && c === from.col) continue;
        const p = state.board[r][c];
        if (p && p.type === piece.type && p.color === piece.color) {
          const lm = getLegalMoves(state, r, c);
          if (lm.some((m) => m.row === to.row && m.col === to.col)) others.push({ row: r, col: c });
        }
      }
    }
    if (others.length > 0) {
      const sameFile = others.some((o) => o.col === from.col);
      const sameRank = others.some((o) => o.row === from.row);
      if (!sameFile) disambiguation = fileLetter(from.col);
      else if (!sameRank) disambiguation = String(rankNumber(from.row));
      else disambiguation = fileLetter(from.col) + rankNumber(from.row);
    }
  }

  const pawnCaptureFile = piece.type === 'P' && isCapture ? fileLetter(from.col) : '';
  const destination = squareName(to.row, to.col);
  const promoStr = promotion ? `=${promotionPiece}` : '';
  return `${pieceLetter}${disambiguation}${pawnCaptureFile}${isCapture ? 'x' : ''}${destination}${promoStr}`;
}

// Executes a full move against a game state, returning the resulting state,
// the captured piece (if any), and the algebraic notation (without the
// trailing +/# suffix, which depends on the resulting position).
function applyFullMove(state, moveChoice) {
  const { from, to, enPassant, castle, promotion, promotionPiece } = moveChoice;
  const piece = state.board[from.row][from.col];
  const color = piece.color;

  let capturedPiece = null;
  if (enPassant) {
    capturedPiece = state.board[from.row][to.col];
  } else if (state.board[to.row][to.col]) {
    capturedPiece = state.board[to.row][to.col];
  }

  const notation = buildNotation(state, { from, to, piece, capturedPiece, enPassant, castle, promotion, promotionPiece });

  const newBoard = applyMoveToBoard(state.board, { from, to, enPassant, castle, promotion, promotionPiece });

  const castling = { ...state.castling };
  if (piece.type === 'K') {
    if (color === 'w') { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (piece.type === 'R') {
    if (color === 'w' && from.row === 7 && from.col === 0) castling.wQ = false;
    if (color === 'w' && from.row === 7 && from.col === 7) castling.wK = false;
    if (color === 'b' && from.row === 0 && from.col === 0) castling.bQ = false;
    if (color === 'b' && from.row === 0 && from.col === 7) castling.bK = false;
  }
  if (to.row === 7 && to.col === 0) castling.wQ = false;
  if (to.row === 7 && to.col === 7) castling.wK = false;
  if (to.row === 0 && to.col === 0) castling.bQ = false;
  if (to.row === 0 && to.col === 7) castling.bK = false;

  let newEnPassant = null;
  if (piece.type === 'P' && Math.abs(to.row - from.row) === 2) {
    newEnPassant = { row: (from.row + to.row) / 2, col: from.col };
  }

  const halfMove = piece.type === 'P' || capturedPiece ? 0 : state.halfMove + 1;
  const nextTurn = opposite(color);
  const fullMove = color === 'b' ? state.fullMove + 1 : state.fullMove;

  const newState = { board: newBoard, turn: nextTurn, castling, enPassant: newEnPassant, halfMove, fullMove };
  return { newState, capturedPiece, notation, moverColor: color, moveNumber: state.fullMove };
}

/* -------------------------------------------------------------------------
   Computer opponent — simple minimax with alpha-beta pruning.
   Depth is driven by difficulty: easy=1 (+ randomness), medium=2, hard=3.
   ------------------------------------------------------------------------- */

const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

// Small positional tables (from White's point of view; mirrored for Black)
// encourage the engine toward center control and safer development instead
// of pure material shuffling.
const PAWN_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];
const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];
const CENTER_TABLE = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

function pieceSquareValue(type, color, row, col) {
  const r = color === 'w' ? row : 7 - row;
  if (type === 'P') return PAWN_TABLE[r][col];
  if (type === 'N') return KNIGHT_TABLE[r][col];
  if (type === 'B' || type === 'Q') return CENTER_TABLE[r][col];
  return 0;
}

// Positive = good for White, negative = good for Black.
function evaluateBoard(board) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const value = PIECE_VALUES[p.type] + pieceSquareValue(p.type, p.color, r, c);
      score += p.color === 'w' ? value : -value;
    }
  }
  return score;
}

function orderMoves(moves) {
  // Try captures first — cheap move-ordering heuristic that makes
  // alpha-beta pruning far more effective.
  return [...moves].sort((a, b) => (b.capture ? 1 : 0) - (a.capture ? 1 : 0));
}

function minimax(state, depth, alpha, beta, maximizing) {
  const moves = orderMoves(getAllLegalMoves(state, state.turn));

  if (moves.length === 0) {
    const inCheck = isInCheck(state, state.turn);
    if (!inCheck) return 0; // stalemate
    // Checkmate: heavily penalize/reward, slightly preferring faster mates.
    return state.turn === 'w' ? -100000 - depth : 100000 + depth;
  }

  if (depth === 0) {
    return evaluateBoard(state.board);
  }

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const promotionPiece = m.promotion ? 'Q' : undefined;
      const { newState } = applyFullMove(state, {
        from: m.from, to: { row: m.row, col: m.col },
        enPassant: m.enPassant, castle: m.castle, promotion: m.promotion, promotionPiece,
      });
      const val = minimax(newState, depth - 1, alpha, beta, false);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const promotionPiece = m.promotion ? 'Q' : undefined;
      const { newState } = applyFullMove(state, {
        from: m.from, to: { row: m.row, col: m.col },
        enPassant: m.enPassant, castle: m.castle, promotion: m.promotion, promotionPiece,
      });
      const val = minimax(newState, depth - 1, alpha, beta, true);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
}

const DIFFICULTY_DEPTH = { easy: 1, medium: 2, hard: 3 };

// Picks a move for `state.turn` using minimax. On 'easy' it also mixes in
// randomness so the computer doesn't play with perfect precision.
function chooseAiMove(state, difficulty) {
  const color = state.turn;
  const depth = DIFFICULTY_DEPTH[difficulty] || 2;
  const moves = orderMoves(getAllLegalMoves(state, color));
  if (moves.length === 0) return null;

  if (difficulty === 'easy' && Math.random() < 0.35) {
    // Occasionally just grab a reasonable-looking move rather than the
    // engine's best, so easy mode feels beatable.
    const captures = moves.filter((m) => m.capture);
    const pool = captures.length > 0 && Math.random() < 0.6 ? captures : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const maximizing = color === 'w';
  let bestMoves = [];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const m of moves) {
    const promotionPiece = m.promotion ? 'Q' : undefined;
    const { newState } = applyFullMove(state, {
      from: m.from, to: { row: m.row, col: m.col },
      enPassant: m.enPassant, castle: m.castle, promotion: m.promotion, promotionPiece,
    });
    const val = minimax(newState, depth - 1, -Infinity, Infinity, !maximizing);
    if (maximizing ? val > bestScore : val < bestScore) {
      bestScore = val;
      bestMoves = [m];
    } else if (val === bestScore) {
      bestMoves.push(m);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

/* -------------------------------------------------------------------------
   Sound effects — synthesized with the Web Audio API (no external assets)
   ------------------------------------------------------------------------- */

function playTone(ctx, freq, startTime, duration, type, gainValue) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(gainValue, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playSound(kind) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    switch (kind) {
      case 'move':
        playTone(ctx, 420, now, 0.09, 'sine', 0.12);
        break;
      case 'capture':
        playTone(ctx, 260, now, 0.12, 'square', 0.12);
        playTone(ctx, 180, now + 0.03, 0.1, 'square', 0.08);
        break;
      case 'check':
        playTone(ctx, 660, now, 0.12, 'triangle', 0.14);
        playTone(ctx, 880, now + 0.1, 0.14, 'triangle', 0.12);
        break;
      case 'checkmate':
        playTone(ctx, 500, now, 0.16, 'sawtooth', 0.14);
        playTone(ctx, 350, now + 0.15, 0.2, 'sawtooth', 0.13);
        playTone(ctx, 180, now + 0.32, 0.4, 'sawtooth', 0.14);
        break;
      case 'promotion':
        playTone(ctx, 523, now, 0.1, 'triangle', 0.12);
        playTone(ctx, 659, now + 0.09, 0.1, 'triangle', 0.12);
        playTone(ctx, 784, now + 0.18, 0.18, 'triangle', 0.13);
        break;
      default:
        break;
    }
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch (e) {
    // Audio not available in this environment — fail silently.
  }
}

/* -------------------------------------------------------------------------
   Initial timeline snapshot
   ------------------------------------------------------------------------- */

function makeInitialState() {
  return {
    board: createInitialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMove: 0,
    fullMove: 1,
  };
}

function makeInitialSnapshot() {
  const state = makeInitialState();
  const key = getPositionKey(state);
  return { state, move: null, positionCounts: { [key]: 1 } };
}

/* =========================================================================
   MAIN APPLICATION COMPONENT
   ========================================================================= */

export default function Chess() {
  const [timeline, setTimeline] = useState(() => [makeInitialSnapshot()]);
  const [pointer, setPointer] = useState(0);
  const [selected, setSelected] = useState(null); // {row,col}
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null); // {from,to}
  const [flipped, setFlipped] = useState(false);
  const [paused, setPaused] = useState(false);
  const [promotionChoice, setPromotionChoice] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [justMovedSquare, setJustMovedSquare] = useState(null); // for pop animation
  const [mode, setMode] = useState(null); // null | 'two' | 'ai' — null shows the mode-select overlay
  const [difficulty, setDifficulty] = useState('medium'); // 'easy' | 'medium' | 'hard'
  const [aiThinking, setAiThinking] = useState(false);
  const moveListRef = useRef(null);

  const current = timeline[pointer].state;
  const positionCounts = timeline[pointer].positionCounts;
  const atLatest = pointer === timeline.length - 1;
  const aiColor = 'b'; // the computer always plays Black
  const isAiTurn = mode === 'ai' && current.turn === aiColor;

  /* ---- Derived game status (memoized so it's only recomputed when the
     position actually changes) ---- */
  const status = useMemo(() => {
    const inCheck = isInCheck(current, current.turn);
    const allMoves = getAllLegalMoves(current, current.turn);
    const noMoves = allMoves.length === 0;
    const repetition = Object.values(positionCounts).some((v) => v >= 3);
    const fiftyMove = current.halfMove >= 100;
    const insufficient = isInsufficientMaterial(current.board);

    let text = '';
    let phase = 'playing';
    let over = false;
    const turnName = current.turn === 'w' ? 'White' : 'Black';

    if (inCheck && noMoves) {
      const winner = current.turn === 'w' ? 'Black' : 'White';
      text = `Checkmate — ${winner} wins`;
      phase = 'checkmate';
      over = true;
    } else if (!inCheck && noMoves) {
      text = 'Stalemate — draw';
      phase = 'stalemate';
      over = true;
    } else if (fiftyMove) {
      text = 'Draw — fifty-move rule';
      phase = 'draw';
      over = true;
    } else if (repetition) {
      text = 'Draw — threefold repetition';
      phase = 'draw';
      over = true;
    } else if (insufficient) {
      text = 'Draw — insufficient material';
      phase = 'draw';
      over = true;
    } else if (inCheck) {
      text = `${turnName} is in check`;
      phase = 'check';
    } else {
      text = `${turnName} to move`;
      phase = 'playing';
    }
    return { text, phase, over, inCheck, allMovesCount: allMoves.length };
  }, [current, positionCounts]);

  const kingInCheckSquare = useMemo(() => {
    if (!status.inCheck) return null;
    return findKing(current.board, current.turn);
  }, [current, status.inCheck]);

  // Captured pieces accrued up to the current pointer in the timeline.
  const { capturedWhite, capturedBlack } = useMemo(() => {
    const cw = [];
    const cb = [];
    for (let i = 1; i <= pointer; i++) {
      const mv = timeline[i].move;
      if (mv && mv.capturedPiece) {
        if (mv.capturedPiece.color === 'w') cw.push(mv.capturedPiece.type);
        else cb.push(mv.capturedPiece.type);
      }
    }
    return { capturedWhite: cw, capturedBlack: cb };
  }, [timeline, pointer]);

  // Paired move-history rows: [{ number, white, black }]
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 1; i < timeline.length; i++) {
      const mv = timeline[i].move;
      if (!mv) continue;
      if (mv.color === 'w') {
        pairs.push({ number: mv.moveNumber, white: mv.notation, whiteIndex: i, black: null, blackIndex: null });
      } else {
        if (pairs.length > 0 && pairs[pairs.length - 1].black === null && pairs[pairs.length - 1].number === mv.moveNumber) {
          pairs[pairs.length - 1].black = mv.notation;
          pairs[pairs.length - 1].blackIndex = i;
        } else {
          pairs.push({ number: mv.moveNumber, white: null, whiteIndex: null, black: mv.notation, blackIndex: i });
        }
      }
    }
    return pairs;
  }, [timeline]);

  useEffect(() => {
    if (moveListRef.current) {
      moveListRef.current.scrollTop = moveListRef.current.scrollHeight;
    }
  }, [movePairs.length]);

  /* ---- Reset selection whenever the pointer moves (undo/redo/new game) --- */
  useEffect(() => {
    setSelected(null);
    setLegalMoves([]);
  }, [pointer]);

  /* ---- Warn before reload/close so an in-progress game isn't lost by
     accident. The browser shows its own native confirmation dialog; if the
     person cancels, nothing happens and the game continues untouched. If
     they confirm, the page reloads and the game naturally resets. ---- */
  useEffect(() => {
    const hasActiveGame = mode && pointer > 0 && !status.over;
    if (!hasActiveGame) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [mode, pointer, status.over]);

  /* ---- Core move execution ---- */
  const doMove = useCallback((from, to, moveMeta, promotionPiece) => {
    setTimeline((prevTimeline) => {
      const base = prevTimeline[pointer];
      const baseState = base.state;
      const { newState, capturedPiece, notation, moverColor, moveNumber } = applyFullMove(baseState, {
        from, to, enPassant: moveMeta.enPassant, castle: moveMeta.castle, promotion: moveMeta.promotion, promotionPiece,
      });

      const opponentColor = newState.turn;
      const inCheckNow = isInCheck(newState, opponentColor);
      const opponentMoves = getAllLegalMoves(newState, opponentColor);
      const suffix = inCheckNow ? (opponentMoves.length === 0 ? '#' : '+') : '';

      let sound = 'move';
      if (moveMeta.promotion) sound = 'promotion';
      else if (capturedPiece) sound = 'capture';
      if (inCheckNow) sound = opponentMoves.length === 0 ? 'checkmate' : 'check';
      if (soundOn) playSound(sound);

      const posKey = getPositionKey(newState);
      const prevCounts = base.positionCounts;
      const newCounts = { ...prevCounts, [posKey]: (prevCounts[posKey] || 0) + 1 };

      const entry = {
        state: newState,
        move: {
          notation: notation + suffix,
          from, to,
          color: moverColor,
          moveNumber,
          capturedPiece,
          promotion: moveMeta.promotion,
          promotionPiece,
          castle: moveMeta.castle,
        },
        positionCounts: newCounts,
      };

      const truncated = prevTimeline.slice(0, pointer + 1);
      return [...truncated, entry];
    });
    setPointer((p) => p + 1);
    setLastMove({ from, to });
    setJustMovedSquare(to);
  }, [pointer, soundOn]);

  /* ---- Square click handling ---- */
  const handleSquareClick = useCallback((displayRow, displayCol) => {
    if (paused || status.over || promotionChoice || !mode || isAiTurn || aiThinking) return;
    const row = flipped ? 7 - displayRow : displayRow;
    const col = flipped ? 7 - displayCol : displayCol;

    if (selected) {
      const move = legalMoves.find((m) => m.row === row && m.col === col);
      if (move) {
        if (move.promotion) {
          setPromotionChoice({ from: selected, to: { row, col }, ...move });
          return;
        }
        doMove(selected, { row, col }, move);
        setSelected(null);
        setLegalMoves([]);
        return;
      }
      const piece = current.board[row][col];
      if (piece && piece.color === current.turn) {
        setSelected({ row, col });
        setLegalMoves(getLegalMoves(current, row, col));
      } else {
        setSelected(null);
        setLegalMoves([]);
      }
    } else {
      const piece = current.board[row][col];
      if (piece && piece.color === current.turn) {
        setSelected({ row, col });
        setLegalMoves(getLegalMoves(current, row, col));
      }
    }
  }, [paused, status.over, promotionChoice, mode, isAiTurn, aiThinking, flipped, selected, legalMoves, current, doMove]);

  /* ---- Computer opponent: make a move whenever it becomes its turn ---- */
  useEffect(() => {
    if (mode !== 'ai' || !isAiTurn || status.over || paused || promotionChoice || !atLatest) return;
    setAiThinking(true);
    const timer = setTimeout(() => {
      const chosen = chooseAiMove(current, difficulty);
      if (chosen) {
        const promotionPiece = chosen.promotion ? 'Q' : undefined;
        doMove(chosen.from, { row: chosen.row, col: chosen.col }, chosen, promotionPiece);
      }
      setAiThinking(false);
    }, 450 + Math.random() * 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, isAiTurn, status.over, paused, promotionChoice, atLatest, current, difficulty]);

  const resolvePromotion = useCallback((promotionPiece) => {
    if (!promotionChoice) return;
    const { from, to, ...rest } = promotionChoice;
    doMove(from, to, rest, promotionPiece);
    setPromotionChoice(null);
    setSelected(null);
    setLegalMoves([]);
  }, [promotionChoice, doMove]);

  /* ---- Controls ---- */
  const resetGame = useCallback(() => {
    setTimeline([makeInitialSnapshot()]);
    setPointer(0);
    setSelected(null);
    setLegalMoves([]);
    setLastMove(null);
    setPromotionChoice(null);
    setPaused(false);
    setJustMovedSquare(null);
    setAiThinking(false);
  }, []);

  const startGame = useCallback((selectedMode, selectedDifficulty) => {
    setMode(selectedMode);
    if (selectedDifficulty) setDifficulty(selectedDifficulty);
    resetGame();
  }, [resetGame]);

  const backToMenu = useCallback(() => {
    setMode(null);
    resetGame();
  }, [resetGame]);

  const undoMove = useCallback(() => {
    setPointer((p) => Math.max(0, p - 1));
  }, []);

  const redoMove = useCallback(() => {
    setPointer((p) => Math.min(timeline.length - 1, p + 1));
  }, [timeline.length]);

  const flipBoard = useCallback(() => setFlipped((f) => !f), []);
  const togglePause = useCallback(() => setPaused((p) => !p), []);
  const jumpToMove = useCallback((index) => setPointer(index), []);

  /* ---- Rendering helpers ---- */
  const legalTargetInfo = (row, col) => legalMoves.find((m) => m.row === row && m.col === col);

  const squares = [];
  for (let displayRow = 0; displayRow < 8; displayRow++) {
    for (let displayCol = 0; displayCol < 8; displayCol++) {
      const row = flipped ? 7 - displayRow : displayRow;
      const col = flipped ? 7 - displayCol : displayCol;
      const piece = current.board[row][col];
      const isLight = (row + col) % 2 === 0;
      const isSelected = selected && selected.row === row && selected.col === col;
      const legalInfo = legalTargetInfo(row, col);
      const isLastMoveSquare = lastMove && ((lastMove.from.row === row && lastMove.from.col === col) || (lastMove.to.row === row && lastMove.to.col === col));
      const isCheckSquare = kingInCheckSquare && kingInCheckSquare.row === row && kingInCheckSquare.col === col;
      const isJustMoved = justMovedSquare && justMovedSquare.row === row && justMovedSquare.col === col;

      const classes = ['square', isLight ? 'light' : 'dark'];
      if (isSelected) classes.push('selected');
      if (isLastMoveSquare) classes.push('last-move');
      if (isCheckSquare) classes.push('king-check');

      squares.push(
        <div
          key={`${row}-${col}`}
          className={classes.join(' ')}
          onClick={() => handleSquareClick(displayRow, displayCol)}
        >
          {displayCol === 0 && (
            <span className="coord coord-rank">{rankNumber(row)}</span>
          )}
          {displayRow === 7 && (
            <span className="coord coord-file">{fileLetter(col)}</span>
          )}
          {legalInfo && !piece && <span className="move-dot" />}
          {legalInfo && piece && <span className="capture-ring" />}
          {piece && (
            <span
              className={`piece ${piece.color === 'w' ? 'piece-white' : 'piece-black'} ${isJustMoved ? 'piece-pop' : ''}`}
            >
              {UNICODE_PIECES[`${piece.color}${piece.type}`]}
            </span>
          )}
        </div>
      );
    }
  }

  return (
    <>
      <style>{ROYAL_STYLES}</style>
      <div className="app-chess">
        <div className="chess-container">
          {/* -------------------- LEFT PANEL: game info -------------------- */}
          <aside className="side-panel info-panel glass">
            <h1 className="app-title">
              <span className="title-accent">Royal Chess</span>
            </h1>

            <div className={`status-badge status-${status.phase}`}>
              {aiThinking ? 'Computer is thinking…' : status.text}
            </div>

            {mode && (
              <div className="mode-badge">
                {mode === 'ai' ? `Vs Computer · ${difficulty[0].toUpperCase()}${difficulty.slice(1)}` : 'Two Players'}
                <button className="mode-change-link" onClick={backToMenu}>change</button>
              </div>
            )}

            <div className="turn-indicator">
              <div className={`turn-chip ${current.turn === 'w' ? 'active' : ''}`}>
                <span className="turn-dot turn-dot-white" /> White
              </div>
              <div className={`turn-chip ${current.turn === 'b' ? 'active' : ''}`}>
                <span className="turn-dot turn-dot-black" /> Black
              </div>
            </div>

            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Move</span>
                <span className="info-value">{current.fullMove}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Ply</span>
                <span className="info-value">{pointer}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Half-move</span>
                <span className="info-value">{current.halfMove}/100</span>
              </div>
            </div>

            <div className="captured-section">
              <div className="captured-row">
                <span className="captured-label">Taken by Black:</span>
                <div className="captured-pieces">
                  {capturedWhite.length === 0 && <span className="none-captured">—</span>}
                  {capturedWhite.map((t, i) => (
                    <span key={i} className="captured-piece">{UNICODE_PIECES[`w${t}`]}</span>
                  ))}
                </div>
              </div>
              <div className="captured-row">
                <span className="captured-label">Taken by White:</span>
                <div className="captured-pieces">
                  {capturedBlack.length === 0 && <span className="none-captured">—</span>}
                  {capturedBlack.map((t, i) => (
                    <span key={i} className="captured-piece">{UNICODE_PIECES[`b${t}`]}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="controls-grid">
              <button className="btn btn-primary" onClick={resetGame}>Restart</button>
              <button className="btn" onClick={backToMenu}>New Game</button>
              <button className="btn" onClick={undoMove} disabled={pointer === 0}>Undo</button>
              <button className="btn" onClick={redoMove} disabled={atLatest}>Redo</button>
              <button className="btn" onClick={flipBoard}>Flip Board</button>
              <button className="btn" onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
              <button className="btn btn-sound" onClick={() => setSoundOn((s) => !s)}>
                {soundOn ? 'Sound: On' : 'Sound: Off'}
              </button>
            </div>

            {!atLatest && (
              <div className="viewing-note">Viewing history — make a move to branch from here.</div>
            )}
          </aside>

          {/* -------------------- CENTER: board -------------------- */}
          <div className="board-wrapper">
            <div className="board">
              <div className={`board-squares ${paused || !mode ? 'board-squares-blurred' : ''}`}>
                {squares}
              </div>
              {!mode && (
                <div className="mode-select-overlay">
                  <div className="mode-select-card">
                    <div className="mode-select-title">Choose Your Match</div>
                    <div className="mode-select-options">
                      <button className="mode-option-btn" onClick={() => startGame('two')}>
                        <span className="mode-option-icon">♔ ♚</span>
                        <span className="mode-option-label">Two Players</span>
                        <span className="mode-option-desc">Share the board, take turns</span>
                      </button>
                      <button className="mode-option-btn" onClick={() => startGame('ai', difficulty)}>
                        <span className="mode-option-icon">♔ 🤖</span>
                        <span className="mode-option-label">Vs Computer</span>
                        <span className="mode-option-desc">Challenge the royal engine</span>
                      </button>
                    </div>
                    <div className="mode-select-difficulty">
                      <span className="mode-select-difficulty-label">Computer difficulty</span>
                      <div className="difficulty-options">
                        {['easy', 'medium', 'hard'].map((d) => (
                          <button
                            key={d}
                            className={`difficulty-btn ${difficulty === d ? 'active' : ''}`}
                            onClick={() => setDifficulty(d)}
                          >
                            {d[0].toUpperCase() + d.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {mode && paused && (
                <div className="pause-overlay">
                  <div className="pause-card">
                    <div className="pause-title">Game Paused</div>
                    <button className="btn btn-primary" onClick={togglePause}>Resume</button>
                  </div>
                </div>
              )}
              {promotionChoice && (
                <div className="promotion-overlay">
                  <div className="promotion-card">
                    <div className="promotion-title">Promote pawn to:</div>
                    <div className="promotion-options">
                      {PROMOTION_CHOICES.map((p) => (
                        <button
                          key={p}
                          className="promotion-btn"
                          onClick={() => resolvePromotion(p)}
                        >
                          {UNICODE_PIECES[`${current.turn}${p}`]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* -------------------- RIGHT PANEL: move history -------------------- */}
          <aside className="side-panel history-panel glass">
            <h2 className="panel-title">Move History</h2>
            <div className="move-list" ref={moveListRef}>
              {movePairs.length === 0 && <div className="move-list-empty">No moves yet</div>}
              <table className="move-table">
                <tbody>
                  {movePairs.map((pair) => (
                    <tr key={pair.number}>
                      <td className="move-number">{pair.number}.</td>
                      <td
                        className={`move-cell ${pair.whiteIndex === pointer ? 'current-move' : ''}`}
                        onClick={() => pair.whiteIndex !== null && jumpToMove(pair.whiteIndex)}
                      >
                        {pair.white || ''}
                      </td>
                      <td
                        className={`move-cell ${pair.blackIndex === pointer ? 'current-move' : ''}`}
                        onClick={() => pair.blackIndex !== null && jumpToMove(pair.blackIndex)}
                      >
                        {pair.black || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="history-nav">
              <button className="btn btn-small" onClick={() => jumpToMove(0)} disabled={pointer === 0}>⏮</button>
              <button className="btn btn-small" onClick={undoMove} disabled={pointer === 0}>◀</button>
              <button className="btn btn-small" onClick={redoMove} disabled={atLatest}>▶</button>
              <button className="btn btn-small" onClick={() => jumpToMove(timeline.length - 1)} disabled={atLatest}>⏭</button>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}