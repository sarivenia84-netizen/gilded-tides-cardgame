// GILDED TIDES — shot rendering
// Supports URL query ?shot=start (title screen), ?shot=play (mid-deal table state),
// ?shot=win, ?shot=loss: renders the fully settled state instantly
// with deterministic seed 7.

import { SUITS, GAME, MOONWELL, isBonusSuit } from './config.js';
import { createDeck, shuffleDeck, dealHands, drawBonusCard } from './deck.js';
import { initDeck, calculateScore } from './rules.js';
import { moonwell } from './moonwell.js';
import { renderCard, renderTable, renderHand, renderScore, renderMoonwell, renderTrick, renderGameOver } from './render.js';
import { AI, showAIIntent } from './ai.js';

// Shots configuration with deterministic seed
const SHOT_SEED = 7;

// Shot types
export const SHOT_TYPES = {
  START: 'start',
  PLAY: 'play',
  WIN: 'win',
  LOSS: 'loss'
};

// Parse shot from URL
export function getShotFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || null;
}

// Get shot type
export function getShotType() {
  const shot = getShotFromURL();
  return shot && SHOT_TYPES[shot] ? shot : null;
}

// Initialize shot state
let shotType = SHOT_TYPES.START;
let shotWorld = null;

// Start a new shot (deterministic seed 7)
export function initShot() {
  shotType = getShotType() || SHOT_TYPES.START;
  shotWorld = null;
  
  // Create deterministic random with seed 7
  const random = createRandom(SHOT_SEED);
  
  // Build deck and deal
  const deck = shuffleDeck(createDeck());
  const hands = dealHands(deck, GAME.DEAL_HAND_SIZE);
  
  // Get bonus Tide card
  const bonusCard = drawBonusCardWithSeed(deck, random);
  
  // Set up the world state for the shot
  shotWorld = {
    deck,
    playerHand: hands.playerHand,
    aiHand: hands.aiHand,
    bonusCard,
    trick: [],
    playerCaptured: [],
    aiCaptured: [],
    dealNumber: 1,
    moonwell: { ...moonwell }
  };
  
  // Play through the deal deterministically
  playDealDeterministic(shotWorld, random);
}

// Create random function from seed (same as random.js in starter)
function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Draw bonus Tide card with deterministic seed
function drawBonusCardWithSeed(deck, random) {
  const tideIndex = deck.findIndex(card => card.suit === SUITS.TIDE);
  if (tideIndex === -1) return null;
  
  const bonus = deck[tideIndex];
  const newDeck = [...deck];
  newDeck.splice(tideIndex, 1);
  return bonus;
}

// Play through a deal deterministically
function playDealDeterministic(world, random) {
  const NUM_TRICKS = 8;
  
  for (let trickNum = 0; trickNum < NUM_TRICKS; trickNum++) {
    // Reset trick
    world.trick = [];
    world.ledSuit = null;
    
    // AI leads first card (deterministic)
    const ledCard = aiLeadDeterministic(world.aiHand, world.trick, random);
    world.trick.push(ledCard);
    world.aiHand = world.aiHand.filter(c => c !== ledCard);
    
    if (!world.ledSuit) world.ledSuit = ledCard.suit;
    
    // Player plays (dump lowest card of led suit for shot determinism)
    const playerHand = world.playerHand;
    const mustFollow = playerHand.some(c => c.suit === world.ledSuit);
    let playable = mustFollow 
      ? playerHand.filter(c => c.suit === world.ledSuit)
      : [...playerHand];
    
    // Sort and pick lowest card of led suit, or lowest overall
    if (playable.length > 0) {
      playable.sort((a, b) => a.value - b.value);
      const cardToPlay = playable[0];
      world.trick.push(cardToPlay);
      world.playerHand = world.playerHand.filter(c => c !== cardToPlay);
    }
    
    // Determine winner
    const winnerIdx = determineTrickWinnerDeterministic(world.trick);
    const winner = winnerIdx === 0 ? 'ai' : 'player';
    
    // Cards are captured by the winner
    if (winner === 'player') {
      world.playerCaptured.push(...world.trick);
    } else {
      world.aiCaptured.push(...world.trick);
    }
    
    // Moonwell wager check (deterministic: AI wagers if it has high Tide cards)
    if (trickNum < 2 && world.aiCaptured.length === trickNum * 2 + 1) {
      const hasHighTide = world.aiHand.some(c => c.suit === SUITS.TIDE && c.value >= 7);
      if (hasHighTide && !world.moonwell.aiWagered) {
        // AI stakes highest Tide card
        const tideCard = world.aiHand.find(c => c.suit === SUITS.TIDE && c.value >= 7);
        if (tideCard) {
          const idx = world.aiHand.findIndex(c => c.value === tideCard.value && c.suit === SUITS.TIDE);
          if (idx !== -1) {
            world.aiHand.splice(idx, 1);
            world.moonwell.stakedByAI = tideCard;
            world.moonwell.aiWagered = true;
          }
        }
      }
    }
    
    // Switch leader for next trick
    // (winner leads next, but for shot we alternate deterministically)
  }
}

// Determine trick winner deterministically
function determineTrickWinnerDeterministic(trick) {
  const ledSuit = trick[0].suit;
  let winningIndex = 0;
  
  for (let i = 1; i < trick.length; i++) {
    const card = trick[i];
    if (card.suit === ledSuit && card.value > trick[winningIndex].value) {
      winningIndex = i;
    }
  }
  
  return winningIndex;
}

// AI lead deterministic card
function aiLeadDeterministic(aiHand, trickSoFar, random) {
  // If Moonwell is staked by AI, fight harder
  if (world.moonwell && world.moonwell.stakedByAI) {
    // AI tries to win with Tide card
    const tideCards = aiHand.filter(c => c.suit === SUITS.TIDE);
    if (tideCards.length > 0) {
      return tideCards.sort((a, b) => b.value - a.value)[0];
    }
  }
  
  // Otherwise, dump lowest card of led suit if possible
  const ledSuit = trickSoFar.length > 0 ? trickSoFar[0].suit : SUITS.GALE;
  const followSuit = aiHand.filter(c => c.suit === ledSuit);
  
  if (followSuit.length > 0) {
    // Dump lowest card of led suit
    return followSuit.sort((a, b) => a.value - b.value)[0];
  }
  
  // Can't follow suit - dump lowest card overall
  return aiHand.sort((a, b) => a.value - b.value)[0];
}

// Render start screen shot
export function renderShotStart(context, canvasWidth, canvasHeight) {
  initShot();
  return renderShotPlay(context, canvasWidth, canvasHeight);
}

// Render play shot (mid-deal state with deterministic seed 7)
export function renderShotPlay(context, canvasWidth, canvasHeight) {
  if (!shotWorld) initShot();
  
  renderTable(context, canvasWidth, canvasHeight);
  
  // Player hand (dealt)
  renderHand(context, shotWorld.playerHand, canvasWidth / 2 - 150, canvasHeight - 120);
  
  // AI hand (open, some cards already played)
  renderHand(context, shotWorld.aiHand, canvasWidth / 2 + 80, canvasHeight - 120, 72, 96, true);
  
  // Current trick
  if (shotWorld.trick.length > 0) {
    renderTrick(context, shotWorld.trick, canvasWidth / 2 - 180, canvasHeight / 2 - 60);
  }
  
  // Score
  const playerScore = calculateScore(shotWorld.playerCaptured);
  const aiScore = calculateScore(shotWorld.aiCaptured);
  renderScore(context, playerScore, 30, 30);
  renderScore(context, aiScore, canvasWidth - 150, 30);
  
  // Bonus suit indicator
  if (shotWorld.bonusCard) {
    context.fillStyle = '#1E90FF';
    context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.fillText(`Bonus Tide: ${shotWorld.bonusCard.value}`, canvasWidth / 2, canvasHeight / 2 + 80);
  }
  
  // Moonwell status
  if (shotWorld.moonwell.stakedByAI) {
    renderMoonwell(context, canvasWidth - 150, canvasHeight - 80);
  }
  
  // AI intent
  showAIIntent('dumping');
  
  return context;
}

// Render win shot (fully settled state)
export function renderShotWin(context, canvasWidth, canvasHeight) {
  if (!shotWorld) initShot();
  
  // Calculate final scores
  const playerScore = calculateScore(shotWorld.playerCaptured);
  const aiScore = calculateScore(shotWorld.aiCaptured);
  
  renderTable(context, canvasWidth, canvasHeight);
  
  // Show final captured cards
  renderTrick(context, [...shotWorld.playerCaptured, ...shotWorld.aiCaptured], canvasWidth / 2 - 200, canvasHeight / 2 - 40);
  
  // Determine winner
  const winner = playerScore > aiScore ? 'player' : 'ai';
  
  // Display result
  context.fillStyle = winner === 'player' ? '#FFD700' : '#1E90FF';
  context.font = 'bold 32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(winner === 'player' ? 'YOU WIN!' : 'KEEPER WINS', canvasWidth / 2, canvasHeight / 2 - 40);
  
  context.fillStyle = '#FFD700';
  context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`You: ${playerScore} - Keeper: ${aiScore}`, canvasWidth / 2, canvasHeight / 2 + 20);
  
  // Moonwell result
  if (shotWorld.moonwell.stakedByPlayer || shotWorld.moonwell.stakedByAI) {
    context.fillStyle = '#FFD700';
    context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.fillText(`Moonwell was ${shotWorld.moonwell.stakedByAI ? 'AI' : 'player'} staked`, canvasWidth / 2, canvasHeight / 2 + 60);
  }
  
  return context;
}

// Render loss shot (fully settled state)
export function renderShotLoss(context, canvasWidth, canvasHeight) {
  if (!shotWorld) initShot();
  
  // Calculate final scores - AI wins
  const playerScore = calculateScore(shotWorld.playerCaptured);
  const aiScore = calculateScore(shotWorld.aiCaptured);
  
  renderTable(context, canvasWidth, canvasHeight);
  
  // Show final captured cards
  renderTrick(context, [...shotWorld.playerCaptured, ...shotWorld.aiCaptured], canvasWidth / 2 - 200, canvasHeight / 2 - 40);
  
  // Determine loser (player loses)
  context.fillStyle = '#E53935'; // red for loss
  context.font = 'bold 32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('YOU LOSE', canvasWidth / 2, canvasHeight / 2 - 40);
  
  context.fillStyle = '#FFD700';
  context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`You: ${playerScore} - Keeper: ${aiScore}`, canvasWidth / 2, canvasHeight / 2 + 20);
  
  // Moonwell result - card lost
  if (shotWorld.moonwell.stakedByPlayer) {
    context.fillStyle = '#FFD700';
    context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.fillText(`Moonwell card lost forever`, canvasWidth / 2, canvasHeight / 2 + 60);
  }
  
  return context;
}