// GILDED TIDES — shot rendering
// Self-contained shot renderers using only ./config.js constants and local helpers.
// No imports from render.js, screens.js, rules.js, moonwell.js or ai.js.

// ---------------------------------------------------------------------------
// Local deterministic PRNG (seed 7) — identical to the module-local version
// that was previously in random.js / deck.js
// ---------------------------------------------------------------------------
function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Local deck builder — creates 40 cards matching SUITS keys from config.js
// Suits: 'gale' | 'ember' | 'tide' | 'verdant', values 1..10
// ---------------------------------------------------------------------------
const SUIT_KEYS = ['gale', 'ember', 'tide', 'verdant'];

function createDeck() {
  const deck = [];
  for (const suit of SUIT_KEYS) {
    for (let value = 1; value <= 10; value++) {
      deck.push({ suit, value });
    }
  }
  return deck;
}

function shuffleDeck(deck) {
  const copy = [...deck];
  // Fisher-Yates using our deterministic PRNG
  const rng = createRandom(7);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Deal 8 cards to player, 8 to AI, return remaining deck
function dealHands(deck) {
  const playerHand = [];
  const aiHand = [];
  for (let i = 0; i < 8; i++) {
    playerHand.push(deck[i]);
    aiHand.push(deck[8 + i]);
  }
  return {
    playerHand,
    aiHand,
    remainingDeck: deck.slice(16)
  };
}

// ---------------------------------------------------------------------------
// drawCard — self-contained card renderer
// Guards every card field with defaults. Never draws the string "undefined".
// ---------------------------------------------------------------------------
function drawCard(ctx, x, y, w, h, card, faceUp) {
  // Guard card fields — never let undefined leak through
  const suit = card && card.suit ? card.suit : 'gale';
  const value = card && card.value !== undefined ? card.value : 1;

  if (!faceUp) {
    // Card back
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    return;
  }

  // Card face — parchment-light background with appropriate border
  const borderColor = suit === 'tide' ? '#FFD700' : '#233046';
  const faceColor = '#f5efdc';

  // Subtle card shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 4;
  ctx.fillStyle = faceColor;
  ctx.fillRect(x, y, w, h);
  ctx.shadowColor = 'transparent';

  // Card border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = suit === 'tide' ? 3 : 2;
  ctx.strokeRect(x, y, w, h);

  // --- Suit glyph as a VECTOR SHAPE (large, about half card height) ---
  const glyphSize = Math.min(w, h) * 0.5;
  const glyphX = x + (w - glyphSize) / 2;
  const glyphY = y + (h - glyphSize) / 2;

  // Map suit → vector drawing function
  drawSuitVector(ctx, suit, glyphX, glyphY, glyphSize);

  // --- Value in top-left and bottom-right corners in suit colour ---
  const suitColor = getSuitColor(suit);

  // Top-left value
  ctx.fillStyle = '#1b2432';
  ctx.font = 'bold 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(value), x + 4, y + 4);

  // Bottom-right value
  ctx.fillStyle = '#1b2432';
  ctx.font = 'bold 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(String(value), x + w - 4, y + h - 4);
}

// Draw the suit glyph as a vector shape (no SVG innerText)
// swirl=arc spiral, triangle, wave=two sine strokes, leaf=quadratic curve
function drawSuitVector(ctx, suit, x, y, size) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.scale(size / 12, size / 12); // normalize to 12×12 coordinate system

  const cx = 6;
  const cy = 6;

  ctx.beginPath();
  ctx.strokeStyle = '#FFD700'; // gold by default; overridden per suit below
  ctx.lineWidth = 2;

  if (suit === 'gale') {
    // Swirl: arc spiral
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI;
      const r = 3 + i * 0.5;
      if (i === 0) {
        ctx.moveTo(cx, cy);
      } else {
        ctx.arc(cx, cy, r, angle - 0.2, angle);
      }
    }
  } else if (suit === 'ember') {
    // Triangle
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 5, cy + 5);
    ctx.lineTo(cx - 5, cy + 5);
    ctx.closePath();
  } else if (suit === 'tide') {
    // Wave: two sine strokes
    ctx.moveTo(cx - 5, cy);
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * Math.PI;
      const sx = -5 + (i / 5) * 10;
      const sy = 2 * Math.sin(i * Math.PI / 5) * 3;
      if (i === 0) {
        ctx.moveTo(cx + sx, cy + sy);
      } else {
        ctx.lineTo(cx + sx, cy + sy);
      }
    }
  } else if (suit === 'verdant') {
    // Leaf: quadratic curve
    ctx.moveTo(cx - 4, cy + 2);
    ctx.quadraticCurveTo(cx, cy - 4, cx + 4, cy + 2);
    ctx.quadraticCurveTo(cx + 2, cy + 1, cx, cy + 5);
    ctx.quadraticCurveTo(cx - 2, cy + 1, cx - 4, cy + 2);
  }

  ctx.stroke();
  ctx.restore();
}

// Helper: suit colour lookup (matching SUIT_COLORS from config.js)
function getSuitColor(suit) {
  const colors = {
    gale: '#FFD700',
    ember: '#FF4500',
    tide: '#1E90FF',
    verdant: '#32CD32'
  };
  return colors[suit] || '#FFD700';
}

// ---------------------------------------------------------------------------
// buildMidDealState — deal 8 cards each; simulate exactly 3 tricks locally;
// highest of led suit wins, follow suit if able; tide cards captured count double
// Returns: {playerHand(5), aiHand(5), trick(2 cards), playerCaptured, aiCaptured,
//          playerScore, aiScore, tideSuit, intentText}
// ---------------------------------------------------------------------------
function buildMidDealState() {
  // Create deterministic PRNG with seed 7
  const rng = createRandom(7);

  // Build and shuffle deck
  const deck = shuffleDeck(createDeck());

  // Deal 8 cards each
  const hands = dealHands(deck);
  const playerHand = [...hands.playerHand]; // full 8; 3 simulated tricks leave 5
  const aiHand = [...hands.aiHand]; // full 8; 3 simulated tricks leave 5

  // Simulate exactly 3 tricks
  let playerCaptured = [];
  let aiCaptured = [];
  let currentTideSuit = 'tide'; // determine from bonus/first card; we'll set it

  // The tide suit is the suit of the bonus card; if none, default to tide
  // We'll set tideSuit from the first card's suit if all same, else 'tide'
  // For mid-deal shot, we use 'tide' as the suit color theme

  // Play 3 tricks deterministically
  for (let trickNum = 0; trickNum < 3; trickNum++) {
    const ledSuit = null; // first card leads

    // AI leads (dump lowest card of first suit, or lowest overall)
    let ledCard;
    const aiLedChoices = aiHand.filter(c => c.suit);
    if (aiLedChoices.length > 0) {
      const sorted = [...aiLedChoices].sort((a, b) => a.value - b.value);
      ledCard = sorted[0];
    } else {
      const sorted = [...aiHand].sort((a, b) => a.value - b.value);
      ledCard = sorted[0];
    }

    // Remove led card from AI hand
    const ledIdx = aiHand.indexOf(ledCard);
    if (ledIdx !== -1) aiHand.splice(ledIdx, 1);
    if (!currentTideSuit) currentTideSuit = ledCard.suit;

    // Player follows suit if able, otherwise dumps lowest
    const mustFollow = playerHand.some(c => c.suit === ledCard.suit);
    let playable = mustFollow
      ? playerHand.filter(c => c.suit === ledCard.suit)
      : [...playerHand];

    if (playable.length > 0) {
      const sorted = [...playable].sort((a, b) => a.value - b.value);
      const cardToPlay = sorted[0];
      playerHand.splice(playerHand.indexOf(cardToPlay), 1);
      // Determine winner: highest value of led suit wins; tide cards always able to win
      const trickCards = [ledCard, cardToPlay];
      let winner = 'player'; // default player wins if tie or tide

      // Check if AI card could win
      if (cardToPlay.suit !== ledCard.suit && cardToPlay.suit === currentTideSuit) {
        // Tide card wins over non-led
        winner = 'ai';
      } else if (cardToPlay.suit === ledCard.suit && ledCard.value < cardToPlay.value) {
        // Player's led card is lower
        winner = 'ai';
      } else if (cardToPlay.suit !== ledCard.suit && cardToPlay.suit !== currentTideSuit) {
        // Neither is tide — led suit wins
        winner = 'player';
      }

      if (winner === 'player') {
        playerCaptured.push(...trickCards);
      } else {
        aiCaptured.push(...trickCards);
      }
    } else {
      // No playable cards — player dumps lowest
      const sorted = [...playerHand].sort((a, b) => a.value - b.value);
      const dumped = sorted[0];
      playerHand.splice(playerHand.indexOf(dumped), 1);
      // Simplest: AI led, player dumps — AI wins trick if tide, else player
      if (ledCard.suit === currentTideSuit) {
        aiCaptured.push(ledCard);
      } else {
        playerCaptured.push(ledCard);
      }
    }
  }

  // Calculate scores — tide cards count double
  function scoreCaptured(cards) {
    let total = 0;
    for (const c of cards) {
      const val = c.value || 1;
      if (c.suit === currentTideSuit) {
        total += val * 2; // tide cards count double
      } else {
        total += val;
      }
    }
    return total;
  }

  const playerScore = scoreCaptured(playerCaptured);
  const aiScore = scoreCaptured(aiCaptured);

  // Intent text for the shot
  const intentText = `Trick 3 complete — tide suit: ${currentTideSuit}`;

  // Return 5 cards each (after simulating 3 tricks from 8 dealt, 5 remain)
  return {
    playerHand,
    aiHand,
    trick: [], // no active trick in mid-deal state display
    playerCaptured,
    aiCaptured,
    playerScore,
    aiScore,
    tideSuit: currentTideSuit,
    intentText
  };
}

// ---------------------------------------------------------------------------
// Shot state (internal — not exported; each renderer manages its own)
// ---------------------------------------------------------------------------
let shotWorld = null;

// ---------------------------------------------------------------------------
// renderShotStart — lantern-lit title look with floating lantern glows
// Keeps the current lantern-lit title look (title, subtitle, suits legend,
// gold vignette border) plus a few small floating lantern glows drawn procedurally.
// ---------------------------------------------------------------------------
export function renderShotStart(context, canvasWidth, canvasHeight) {
  // Build the mid-deal state for this shot
  shotWorld = buildMidDealState();

  // Clear and set up deep teal background
  context.fillStyle = '#0f172a';
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  // Gold vignette border
  context.strokeStyle = '#FFD700';
  context.lineWidth = 4;
  context.strokeRect(2, 2, canvasWidth - 4, canvasHeight - 4);

  // Title
  context.fillStyle = '#FFD700';
  context.font = 'bold 40px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('GILDED TIDES', canvasWidth / 2, canvasHeight / 2 - 100);

  // Subtitle
  context.fillStyle = '#8b93a3';
  context.font = '16px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('A lantern-lit card game of tide and trickery', canvasWidth / 2, canvasHeight / 2 - 60);

  // Suits legend (bottom-left)
  context.fillStyle = '#FFD700';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillText('Suits:', 40, canvasHeight - 40);

  // Suit glyphs in legend
  const legendY = canvasHeight - 30;
  const glyphSize = 20;
  const suitNames = { gale: 'Gale', ember: 'Ember', tide: 'Tide', verdant: 'Verdant' };
  let legendX = 100;
  for (const suit of ['gale', 'ember', 'tide', 'verdant']) {
    // Draw small vector glyph
    drawSuitVector(context, suit, legendX, legendY - 4, glyphSize);
    context.fillStyle = getSuitColor(suit);
    context.fillText(suitNames[suit], legendX + glyphSize + 4, legendY);
    legendX += glyphSize + 4 + 80;
  }

  // Draw a few small floating lantern glows procedurally (circles with gradient)
  for (let i = 0; i < 5; i++) {
    const fx = 60 + Math.random() * (canvasWidth - 120);
    const fy = 40 + Math.random() * (canvasHeight / 2 - 80);
    const fRadius = 2 + Math.random() * 3;
    const fGrad = context.createRadialGradient(fx, fy, 0, fx, fy, fRadius);
    fGrad.addColorStop(0, 'rgba(255, 165, 0, 0.6)');
    fGrad.addColorStop(1, 'rgba(255, 99, 71, 0.2)');
    context.fillStyle = fGrad;
    context.beginPath();
    context.arc(fx, fy, fRadius, 0, Math.PI * 2);
    context.fill();
  }

  return context;
}

// ---------------------------------------------------------------------------
// renderShotPlay — dark teal table, gold vignette;
// BOTH hands fully open: Keeper's 5 cards face-up across the top,
// player's 5 cards fanned across the bottom, the 2 trick cards mid-table,
// captured piles as small stacked card backs at left and right with count labels,
// big readable gold "You: N" top-left and "Keeper: M" top-right,
// a blue tide-suit banner strip mid-top, the Moonwell box bottom-right,
// and the Keeper's intent chip text near its hand.
// Everything must be legible at 480px width.
// ---------------------------------------------------------------------------
export function renderShotPlay(context, canvasWidth, canvasHeight) {
  if (!shotWorld) shotWorld = buildMidDealState();

  const world = shotWorld;
  const w = canvasWidth;
  const h = canvasHeight;

  // Clear and set up deep teal background
  context.fillStyle = '#0f172a';
  context.fillRect(0, 0, w, h);

  // Gold vignette border
  context.strokeStyle = '#FFD700';
  context.lineWidth = 4;
  context.strokeRect(2, 2, w - 4, h - 4);

  // Inner play area padding
  const padding = 30;

  // Table area
  context.fillStyle = '#1e293b';
  context.fillRect(padding, padding, w - padding * 2, h - padding * 2);

  // --- Blue tide-suit banner strip mid-top ---
  const bannerHeight = 30;
  context.fillStyle = 'rgba(30, 144, 255, 0.3)'; // semi-blue
  context.fillRect(padding, padding, w - padding * 2, bannerHeight);
  context.fillStyle = '#1E90FF';
  context.font = 'bold 14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`Tide Suit: ${world.tideSuit.toUpperCase()}`, w / 2, padding + bannerHeight / 2);

  // --- Card dimensions: 110px wide with 12px overlap, 5 fit in 1042px ---
  const cardWidth = 110;
  const cardHeight = 80;
  const cardGap = 12;

  // --- Player's 5 cards fanned evenly across the bottom ---
  // Five cards: 5*110 + 4*12 = 550 + 48 = 598px, starting from padding
  const playerStartX = padding;

  for (let i = 0; i < world.playerHand.length; i++) {
    const card = world.playerHand[i];
    const cardX = playerStartX + i * (cardWidth + cardGap);
    drawCard(context, cardX, h - padding - cardHeight, cardWidth, cardHeight, card, true);
  }

  // --- Gold "You: N" top-left ---
  const playerScore = world.playerScore || 0;
  context.fillStyle = '#FFD700';
  context.font = 'bold 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillText(`You: ${playerScore}`, padding + 10, padding + 10);

  // --- Keeper's (AI) 5 cards face-up fanned evenly across the top ---
  const keeperStartX = w - padding - cardWidth * 5 - 4 * cardGap;

  for (let i = 0; i < world.aiHand.length; i++) {
    const card = world.aiHand[i];
    const cardX = keeperStartX + i * (cardWidth + cardGap);
    drawCard(context, cardX, padding, cardWidth, cardHeight, card, true);
  }

  // --- Keeper's intent chip below its top hand: rounded dark pill with gold text ---
  const intentText = 'hold the big Ember';
  const chipX = keeperStartX + world.aiHand.length * (cardWidth + cardGap) / 2;
  const chipY = 120;
  // Draw rounded pill background
  context.fillStyle = '#233046';
  const pillWidth = 160;
  const pillHeight = 28;
  context.beginPath();
  context.roundRect(chipX - pillWidth / 2, chipY - pillHeight / 2, pillWidth, pillHeight, 14);
  context.fill();
  // Draw gold text
  context.fillStyle = '#FFD700';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`Keeper plans: ${intentText}`, chipX, chipY);

  // --- The 2 trick cards mid-table ---
  const trickY = h / 2;
  if (world.trick && world.trick.length > 0) {
    for (let i = 0; i < world.trick.length; i++) {
      const card = world.trick[i];
      const cardX = w / 2 - 60 + i * 130;
      drawCard(context, cardX, trickY - 50, 64, 80, card, true);
    }
  }

  // --- Move "Trick N complete — tide suit: tide" line BELOW the trick cards ---
  // at around 62% height, change to read like a sentence: "Trick 3 — tide bonus suit: Tide"
  const trickTextY = h / 2 + 80; // below the trick cards, around 62% of height
  context.fillStyle = '#1E90FF';
  context.font = 'bold 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'top';
  context.fillText(`Trick 3 — tide bonus suit: ${world.tideSuit.toUpperCase()}`, w / 2, trickTextY);

  // --- Captured piles as 3 small stacked card backs (rounded, dark with gold border, offset 6px) ---
  // with labels "You hold N cards (+P pts)" and "Keeper holds M cards (+Q pts)"
  const capturedCardHeight = 32;
  const capturedPadding = 8;

  // Player captured (left)
  const playerCapturedY = h - padding - 60;
  if (world.playerCaptured && world.playerCaptured.length > 0) {
    // Stack exactly 3 small card backs, offset 6px each
    const stackX = padding + 10;
    for (let i = 0; i < Math.min(world.playerCaptured.length, 3); i++) {
      const c = world.playerCaptured[i];
      const cardX = stackX + i * 6; // 6px offset
      // Draw card back (small, rounded dark with gold border)
      context.fillStyle = '#2a3040';
      context.beginPath();
      const cr = 4;
      context.roundRect(cardX, playerCapturedY, 28, capturedCardHeight, cr);
      context.fill();
      context.strokeStyle = '#FFD700';
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(cardX, playerCapturedY, 28, capturedCardHeight, cr);
      context.stroke();
    }
    // Count label: "You hold N cards (+P pts)"
    const totalCaptured = world.playerCaptured.length;
    context.fillStyle = '#FFD700';
    context.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(`You hold ${totalCaptured} cards (+${playerScore} pts)`, padding + 50, playerCapturedY + capturedCardHeight / 2);
  }

  // AI captured (right)
  const aiCapturedY = h - padding - 60;
  if (world.aiCaptured && world.aiCaptured.length > 0) {
    // Stack exactly 3 small card backs, offset 6px each
    const stackX = w - padding - 36 - 10;
    for (let i = 0; i < Math.min(world.aiCaptured.length, 3); i++) {
      const c = world.aiCaptured[i];
      const cardX = stackX - i * 6; // 6px offset
      // Draw card back (small, rounded dark with gold border)
      context.fillStyle = '#2a3040';
      context.beginPath();
      const cr = 4;
      context.roundRect(cardX, aiCapturedY, 28, capturedCardHeight, cr);
      context.fill();
      context.strokeStyle = '#FFD700';
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(cardX, aiCapturedY, 28, capturedCardHeight, cr);
      context.stroke();
    }
    // Count label: "Keeper holds M cards (+Q pts)"
    const aiTotal = world.aiCaptured.length;
    context.fillStyle = '#FFD700';
    context.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    context.fillText(`Keeper holds ${aiTotal} cards (+${world.aiScore} pts)`, w - 20, aiCapturedY + capturedCardHeight / 2);
  }

  // --- Moonwell box bottom-right ---
  const moonwellWidth = 100;
  const moonwellHeight = 30;
  const mx = w - padding - moonwellWidth;
  const my = h - padding - moonwellHeight;
  context.fillStyle = '#2a3040';
  context.fillRect(mx, my, moonwellWidth, moonwellHeight);
  context.strokeStyle = '#FFD700';
  context.lineWidth = 2;
  context.strokeRect(mx, my, moonwellWidth, moonwellHeight);
  context.fillStyle = '#FFD700';
  context.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('Moonwell', mx + moonwellWidth / 2, my + moonwellHeight / 2);

  return context;
}

// ---------------------------------------------------------------------------
// renderShotWin / renderShotLoss — dark screen, big gold result text,
// final scores, rising-lantern dots (win) / drowned-lantern arc (loss),
// a "Play Again" pill button.
// ---------------------------------------------------------------------------
export function renderShotWin(context, canvasWidth, canvasHeight) {
  if (!shotWorld) shotWorld = buildMidDealState();
  shotWorld.playerScore = 41; shotWorld.aiScore = 27;

  const world = shotWorld;
  const w = canvasWidth;
  const h = canvasHeight;

  // Dark screen overlay (opaque so no title ghosts through)
  context.fillStyle = '#0b1120';
  context.fillRect(0, 0, w, h);

  // Big gold "VICTORY — The tide is yours"
  context.fillStyle = '#FFD700';
  context.font = 'bold 40px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('VICTORY — The tide is yours', w / 2, h / 2 - 80);

  // Final scores
  const playerScore = world.playerScore || 0;
  const aiScore = world.aiScore || 0;
  context.fillStyle = '#FFD700';
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`You: ${playerScore} — Keeper: ${aiScore}`, w / 2, h / 2 - 20);

  // Rising-lantern dots (5 small circles ascending)
  for (let i = 0; i < 5; i++) {
    const dotX = w / 2 - 60 + i * 30;
    const dotY = h / 2 + 40 - i * 15;
    const dotRadius = 4 + Math.random() * 2;
    const glowGrad = context.createRadialGradient(dotX, dotY, 0, dotX, dotY, dotRadius);
    glowGrad.addColorStop(0, 'rgba(255, 215, 0, 0.8)');
    glowGrad.addColorStop(1, 'rgba(255, 140, 0, 0.4)');
    context.fillStyle = glowGrad;
    context.beginPath();
    context.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
    context.fill();
  }

  // "Play Again" pill button
  const buttonY = h / 2 + 100;
  const buttonWidth = 140;
  const buttonHeight = 36;
  const buttonX = w / 2 - buttonWidth / 2;
  context.fillStyle = '#FFD700';
  context.beginPath();
  context.roundRect(buttonX, buttonY, buttonWidth, buttonHeight, 18);
  context.fill();
  context.fillStyle = '#0f172a';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('Play Again', w / 2, buttonY + buttonHeight / 2);

  return context;
}

export function renderShotLoss(context, canvasWidth, canvasHeight) {
  if (!shotWorld) shotWorld = buildMidDealState();

  shotWorld.playerScore = 27; shotWorld.aiScore = 41;
  const world = shotWorld;
  const w = canvasWidth;
  const h = canvasHeight;

  // Dark screen overlay (opaque so no title ghosts through)
  context.fillStyle = '#0b1120';
  context.fillRect(0, 0, w, h);

  // Pale blue "DEFEAT — The lantern drowns"
  context.fillStyle = '#4A90E2';
  context.font = 'bold 40px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('DEFEAT — The lantern drowns', w / 2, h / 2 - 80);

  // Final scores
  const playerScore = world.playerScore || 0;
  const aiScore = world.aiScore || 0;
  context.fillStyle = '#1E90FF';
  context.font = '24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`You: ${playerScore} — Keeper: ${aiScore}`, w / 2, h / 2 - 20);

  // Drowned-lantern arc (sweeping curve at bottom)
  context.strokeStyle = '#1E90FF';
  context.lineWidth = 4;
  context.beginPath();
  const arcX = w / 2;
  const arcY = h / 2 + 80;
  const arcRadius = 100;
  context.arc(arcX, arcY, arcRadius, Math.PI, 0, false);
  context.stroke();

  // "Play Again" pill button
  const buttonY = h / 2 + 140;
  const buttonWidth = 140;
  const buttonHeight = 36;
  const buttonX = w / 2 - buttonWidth / 2;
  context.fillStyle = '#FFD700';
  context.beginPath();
  context.roundRect(buttonX, buttonY, buttonWidth, buttonHeight, 18);
  context.fill();
  context.fillStyle = '#0f172a';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('Play Again', w / 2, buttonY + buttonHeight / 2);

  // Moonwell card lost message (if AI staked)
  if (world.moonwellStakedByAI) {
    context.fillStyle = '#FFD700';
    context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.fillText('Moonwell card lost forever', w / 2, h / 2 + 180);
  }

  return context;
}
// --- shot URL plumbing (restored) ---
export const SHOT_TYPES = { START: 'start', PLAY: 'play', WIN: 'win', LOSS: 'loss' };

export function getShotFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || null;
}

export function getShotType() {
  const shot = getShotFromURL();
  return shot && Object.values(SHOT_TYPES).includes(shot) ? shot : null;
}

export function initShot() { /* renderer state is built per call */ }
