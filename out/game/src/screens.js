// GILDED TIDES — screen management
// Handles title screen, deal screen, in-play screen, and end-of-deal screens

import { SUITS, GAME, RENDER } from './config.js';
import { renderTable, renderHand, renderScore, renderMoonwell, renderGameOver } from './render.js';
import { dealHands, initDeck, drawBonusCard } from './deck.js';
import { moonwell } from './moonwell.js';
import { AI, showAIIntent } from './ai.js';

// Screen states
export const SCREENS = {
  TITLE: 'title',
  DEAL: 'deal',
  PLAY: 'play',
  DEAL_END: 'deal_end',
  GAME_OVER: 'game_over'
};

// Current screen
let currentScreen = SCREENS.TITLE;

// Game state
export let gameState = {
  screen: currentScreen,
  playerScore: 0,
  aiScore: 0,
  dealNumber: 0,
  totalDeals: 3, // Best of 3 deals
  playerCaptured: [],
  aCaptured: [],
  inTrick: [],
  ledSuit: null,
  tricksWonByPlayer: 0,
  tricksWonByAI: 0,
  moonwellActive: false,
  moonwellStakedByPlayer: null,
  moonwellStakedByAI: null
};

// Initialize a new deal
export function startNewDeal() {
  initDeck();
  const hands = dealHands();
  
  gameState = {
    ...gameState,
    screen: SCREENS.PLAY,
    playerHand: hands.playerHand,
    aiHand: hands.aiHand,
    remainingDeck: hands.remainingDeck,
    ledSuit: null,
    inTrick: [],
    playerCaptured: [],
    aCaptured: [],
    tricksWonByPlayer: gameState.tricksWonByPlayer,
    tricksWonByAI: gameState.tricksWonByAI,
    dealNumber: gameState.dealNumber + 1,
    moonwellActive: false,
    moonwellStakedByPlayer: null,
    moonwellStakedByAI: null
  };
}

// Advance to next trick or end deal
export function nextTrick() {
  if (gameState.inTrick.length < GAME.NUM_TRICKS) {
    // Start a new trick
    gameState.ledSuit = gameState.inTrick[0]?.suit;
    showAIIntent('dumping');
    return true;
  }
  
  // Deal over - score and end
  endDeal();
  return false;
}

// End the current deal and score
function endDeal() {
  // Calculate scores
  const playerScore = calculateScore(gameState.playerCaptured);
  const aiScore = calculateScore(gameState.aCaptured);
  
  gameState.playerScore += playerScore;
  gameState.aiScore += aiScore;
  
  // Determine deal winner
  const dealWinner = playerScore > aiScore ? 'player' : aiScore > playerScore ? 'ai' : 'tie';
  
  gameState.screen = SCREENS.DEAL_END;
  gameState.dealWinner = dealWinner;
  gameState.playerScoreDetails = playerScore;
  gameState.aiScoreDetails = aiScore;
}

// Calculate score from captured cards
function calculateScore(capturedCards) {
  let total = 0;
  let tideCards = 0;
  
  for (const card of capturedCards) {
    if (card.suit === SUITS.TIDE) {
      tideCards++;
      total += card.value * 2; // Tide cards count double
    } else {
      total += card.value; // Other cards count face value
    }
  }
  
  // Moonwell bonus - if player staked a Tide card and won tricks with it
  if (gameState.moonwellStakedByPlayer && gameState.moonwellStakedByPlayer.suit === SUITS.TIDE) {
    // Check if the staked card would be tripled (player won the trick)
    // This is simplified - full logic would need per-trick tracking
    total += gameState.moonwellStakedByPlayer.value; // Extra bonus
  }
  
  return total;
}

// Render the current screen
export function renderScreen(context, canvasWidth, canvasHeight) {
  switch (gameState.screen) {
    case SCREENS.TITLE:
      renderTitleScreen(context, canvasWidth, canvasHeight);
      break;
    case SCREENS.DEAL:
      renderDealScreen(context, canvasWidth, canvasHeight);
      break;
    case SCREENS.PLAY:
      renderPlayScreen(context, canvasWidth, canvasHeight);
      break;
    case SCREENS.DEAL_END:
      renderDealEndScreen(context, canvasWidth, canvasHeight);
      break;
    case SCREENS.GAME_OVER:
      renderGameOverScreen(context, canvasWidth, canvasHeight);
      break;
  }
}

// Render title screen
function renderTitleScreen(context, width, height) {
  renderTable(context, width, height);
  
  // Game title
  context.fillStyle = '#FFD700';
  context.font = 'bold 48px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('GILDED TIDES', width / 2, height / 2 - 80);
  
  // Instructions
  context.fillStyle = '#8b93a3';
  context.font = '16px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('A 2-player lantern-lit card game', width / 2, height / 2 - 20);
  context.fillText('Press any key or click to start', width / 2, height / 2 + 20);
  
  // Suit info
  context.fillStyle = '#FFD700';
  context.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('Suits: Gale (gold swirl) | Ember (red triangle) | Tide (blue wave) | Verdant (green leaf)', width / 2, height / 2 + 80);
}

// Render deal screen (setup)
function renderDealScreen(context, width, height) {
  renderTable(context, width, height);
  
  // Deal text
  context.fillStyle = '#FFD700';
  context.font = 'bold 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`Deal ${gameState.dealNumber}`, width / 2, height / 2 - 40);
  
  // Hands
  renderHand(context, gameState.playerHand, width / 2 - 150, height - 120);
  renderHand(context, gameState.aiHand, width / 2 + 80, height - 120, 72, 96, true);
  
  // Bonus suit indicator
  const bonusCard = drawBonusCard();
  if (bonusCard) {
    context.fillStyle = '#1E90FF';
    context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'center';
    context.fillText('Bonus Tide Card: ' + bonusCard.value, width / 2, height / 2 + 60);
  }
  
  // Moonwell status
  if (moonwell.canWager(gameState.playerHand)) {
    context.fillStyle = '#FFD700';
    context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
    context.textAlign = 'left';
    context.fillText('Press M to stake a Tide card into the Moonwell', 30, height - 30);
  }
}

// Render play screen (in-progress trick)
function renderPlayScreen(context, width, height) {
  renderTable(context, width, height);
  
  // Trick area
  if (gameState.inTrick.length > 0) {
    renderTrick(context, gameState.inTrick, width / 2 - 180, height / 2 - 60);
  }
  
  // Player hand
  renderHand(context, gameState.playerHand, width / 2 - 150, height - 120);
  
  // AI hand (face up, but cards played are removed)
  renderHand(context, gameState.aiHand, width / 2 + 80, height - 120, 72, 96, true);
  
  // Score
  renderScore(context, gameState.playerScore, 30, 30);
  renderScore(context, gameState.aiScore, width - 150, 30);
  
  // Moonwell status
  if (gameState.moonwellActive) {
    renderMoonwell(context, width - 150, height - 80);
  }
  
  // Instructions
  context.fillStyle = '#8b93a3';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'left';
  context.fillText('Follow suit (1-8 to play card, M to Moonwell)', 30, height - 30);
}

// Render deal end screen
function renderDealEndScreen(context, width, height) {
  renderTable(context, width, height);
  
  // Deal results
  context.fillStyle = '#FFD700';
  context.font = 'bold 32px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  
  const winnerText = gameState.dealWinner === 'player' 
    ? 'YOU WIN THE DEAL!' 
    : gameState.dealWinner === 'ai'
      ? 'KEEPER WINS THE DEAL'
      : 'TIE';
  context.fillText(winnerText, width / 2, height / 2 - 40);
  
  context.fillStyle = '#1E90FF';
  context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(`You: ${gameState.playerScoreDetails}  Keeper: ${gameState.aiScoreDetails}`, width / 2, height / 2 + 20);
  
  // Buttons
  context.fillStyle = '#FFD700';
  context.font = '16px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText('Press C to continue or R for new game', width / 2, height / 2 + 80);
}

// Render game over screen
function renderGameOverScreen(context, width, height) {
  const result = gameState.playerScore > gameState.aiScore ? 'win' : 'loss';
  renderGameOver(context, width, height, result);
  
  // Final scores
  context.fillStyle = '#FFD700';
  context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.fillText(`Final: You ${gameState.playerScore} - ${gameState.aiScore} Keeper`, width / 2, height - 40);
  context.fillText('Press R for new game or Q to quit', width / 2, height - 10);
}