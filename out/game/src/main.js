// GILDED TIDES — main game loop
// 40-card deck: 4 suits (Gale, Ember, Tide, Verdant), values 1..10 each
// Two-player duel: human vs AI "Lantern Keeper". Hands are OPEN.

import { SUITS, GAME, MOONWELL, isBonusSuit } from './config.js';
import { initDeck, dealHands, drawBonusCard, cardColor, cardGlyph, cardValueString } from './deck.js';
import { startNewDeal, nextTrick, endDeal, calculateScore, gameState } from './rules.js';
import { moonwell } from './moonwell.js';
import { renderScreen, SCREENS } from './screens.js';
import { initUI, onCardPlayed, onMoonwellWager } from './ui.js';
import { getShotType, renderShotStart, renderShotPlay, renderShotWin, renderShotLoss } from './shots.js';

// Canvas setup
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

// Game state management
let gamePhase = 'title'; // title, dealing, playing, deal_over, game_over
let dealsPlayed = 0;
let totalDeals = 3; // Best of 3 deals
let gameOver = false;

// Initialize the game
function initGame() {
  // Set canvas size
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  
  // Show title screen
  showTitleScreen();
}

// Resize canvas to fill window
function resizeCanvas() {
  const maxWidth = 1280;
  const maxHeight = 720;
  canvas.width = Math.min(window.innerWidth, maxWidth);
  canvas.height = Math.min(window.innerHeight, maxHeight);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
}

// Show title screen
function showTitleScreen() {
  gamePhase = 'title';
  currentScreen = SCREENS.TITLE;
  gameState.screen = SCREENS.TITLE;
  renderGame();
}

// Start a new game
function startNewGame() {
  dealsPlayed = 0;
  gameState.playerScore = 0;
  gameState.aiScore = 0;
  gameState.tricksWonByPlayer = 0;
  gameState.tricksWonByAI = 0;
  startNewDeal();
}

// Start new deal
function startNewDeal() {
  // Reset Moonwell for new deal
  moonwell.resetForDeal();
  
  // Deal cards
  startNewDeal();
  
  // Update UI status
  status.textContent = `Deal ${gameState.dealNumber}: Press 1-8 to play a card, M to Moonwell`;
}

// Handle card play
function handleCardPlay(cardIndex) {
  if (gamePhase !== 'playing') return;
  
  onCardPlayed(cardIndex);
  
  // Get the played card
  const playedCard = gameState.playerHand[cardIndex];
  
  // Add to current trick
  gameState.inTrick.push(playedCard);
  gameState.playerHand.splice(cardIndex, 1);
  
  // Check if must follow suit
  const ledSuit = gameState.inTrick[0]?.suit;
  
  // AI's turn
  setTimeout(aiTurn, 500);
}

// AI's turn
function aiTurn() {
  if (gamePhase !== 'playing') return;
  
  // AI decides which card to play
  const ledSuit = gameState.inTrick[0]?.suit;
  const mustFollow = mustFollowSuit(ledSuit, gameState.aiHand);
  const playable = mustFollow
    ? gameState.aiHand.filter(c => c.suit === ledSuit)
    : [...gameState.aiHand];
  
  let cardToPlay;
  
  // AI heuristic:
  // If can win cheaply - take the trick
  // If Moonwell is staked - fight harder
  // Else dump lowest card of led suit
  
  const hasTideInHand = gameState.aiHand.some(c => c.suit === SUITS.TIDE);
  const moonwellStaked = moonwell.stakedByAI;
  
  if (moonwellStaked) {
    // AI fights harder when Moonwell is staked
    // Try to win with a Tide card
    const tideCards = playable.filter(c => c.suit === SUITS.TIDE);
    if (tideCards.length > 0) {
      cardToPlay = tideCards.sort((a, b) => b.value - a.value)[0]; // Play highest Tide
    } else {
      // Dump lowest card
      cardToPlay = playable.sort((a, b) => a.value - b.value)[0];
    }
  } else if (canWinCheaply(gameState.aiHand, ledSuit)) {
    // AI can win cheaply - take the trick
    const ledSuitCards = playable.filter(c => c.suit === ledSuit);
    if (ledSuitCards.length > 0) {
      cardToPlay = ledSuitCards.sort((a, b) => b.value - a.value)[0]; // Play highest led suit
    } else {
      cardToPlay = playable.sort((a, b) => a.value - b.value)[0];
    }
  } else {
    // Dump lowest card of led suit
    if (mustFollow && playable.length > 0) {
      cardToPlay = playable.sort((a, b) => a.value - b.value)[0];
    } else {
      cardToPlay = playable.sort((a, b) => a.value - b.value)[0];
    }
  }
  
  // Play the card
  playCardToTrick(cardToPlay);
}

// Check if AI can win cheaply
function canWinCheaply(hand, ledSuit) {
  const followSuit = hand.filter(c => c.suit === ledSuit);
  if (followSuit.length === 0) return false;
  // Can win if we have a high card of the led suit
  return followSuit.some(c => c.value >= 7);
}

// Play card to trick
function playCardToTrick(card) {
  // Add to trick
  gameState.inTrick.push(card);
  const cardIndex = gameState.aiHand.findIndex(c => c.value === card.value && c.suit === card.suit);
  if (cardIndex !== -1) {
    gameState.aiHand.splice(cardIndex, 1);
  }
  
  // Determine trick winner
  const winnerIdx = determineTrickWinner(gameState.inTrick);
  const winner = winnerIdx === 0 ? 'ai' : 'player';
  
  // Award cards to winner
  if (winner === 'player') {
    gameState.playerCaptured.push(...gameState.inTrick);
    showAIIntent('dumping');
  } else {
    gameState.aiCaptured.push(...gameState.inTrick);
    showAIIntent('winningTrick');
  }
  
  // Check Moonwell outcome
  resolveMoonwellOutcome(winner === 'player');
  
  // Check if trick is over (8 cards played)
  if (gameState.inTrick.length >= GAME.NUM_TRICKS) {
    endTrick();
  } else {
    // Continue to next card
    status.textContent = 'AI is playing...';
    // AI already played, so now it's player's turn again
    // Actually, the winner leads next - but for simplicity, just continue
    gameState.ledSuit = null;
    renderGame();
  }
}

// End of trick - lead next
function endTrick() {
  // Score the trick
  const trickScore = calculateTrickScore(gameState.inTrick);
  
  // Update trick counts
  if (gameState.inTrick.length >= GAME.NUM_TRICKS) {
    // Determine who won the most cards in this deal
    // Actually, each trick is won by whoever took it
    // We need to track who won each trick
    
    // Switch dealer/lead for next trick
    // In GILDED TIDES, the winner of the trick leads next
    // For now, just advance
    
    // Start new trick (led suit reset)
    gameState.inTrick = [];
    gameState.ledSuit = null;
    
    // Check if deal is over (8 tricks done)
    if (gameState.tricksWonByPlayer + gameState.tricksWonByAI >= GAME.NUM_TRICKS) {
      endDeal();
    } else {
      // Continue deal
      status.textContent = `Trick ${gameState.inTrick.length + 1}: Lead a card`;
      renderGame();
    }
  }
}

// Calculate trick score
function calculateTrickScore(trick) {
  let score = 0;
  for (const card of trick) {
    if (card.suit === SUITS.TIDE) {
      score += card.value * 2; // Tide cards count double
    } else {
      score += card.value;
    }
  }
  return score;
}

// End deal and score
function endDeal() {
  // Calculate final scores for this deal
  const playerScore = calculateScore(gameState.playerCaptured);
  const aiScore = calculateScore(gameState.aiCaptured);
  
  gameState.playerScore += playerScore;
  gameState.aiScore += aiScore;
  gameState.tricksWonByPlayer += countTricksWon(gameState.playerCaptured);
  gameState.tricksWonByAI += countTricksWon(gameState.aiCaptured);
  
  // Determine deal winner
  const dealWinner = playerScore > aiScore ? 'player' : aiScore > playerScore ? 'ai' : 'tie';
  
  // Show deal end screen
  showDealEndScreen(dealWinner, playerScore, aiScore);
  
  // Check if game is over (best of 3 deals)
  dealsPlayed++;
  if (dealsPlayed >= totalDeals || checkGameOver()) {
    showGameOverScreen();
  } else {
    // Start next deal
    setTimeout(startNewDeal, 2000);
  }
}

// Count tricks won from captured cards (simplified)
function countTricksWon(capturedCards) {
  // Each trick has 2 cards (one per player), so count roughly
  return Math.floor(capturedCards.length / 2);
}

// Check if game is over
function checkGameOver() {
  return gameState.playerScore > gameState.aiScore + 50 || 
         gameState.aiScore > gameState.playerScore + 50 ||
         dealsPlayed >= totalDeals;
}

// Show deal end screen
function showDealEndScreen(winner, playerScore, aiScore) {
  gamePhase = 'deal_end';
  currentScreen = SCREENS.DEAL_END;
  
  const winnerText = winner === 'player' 
    ? 'YOU WIN THE DEAL!' 
    : winner === 'ai'
      ? 'KEEPER WINS THE DEAL'
      : 'TIE';
  
  gameState.dealWinner = winner;
  gameState.playerScoreDetails = playerScore;
  gameState.aiScoreDetails = aiScore;
  
  renderGame();
}

// Show game over screen
function showGameOverScreen() {
  gamePhase = 'game_over';
  currentScreen = SCREENS.GAME_OVER;
  
  // Determine overall winner
  const overallWinner = gameState.playerScore > gameState.aiScore ? 'player' : 'ai';
  gameOver = true;
  
  renderGame();
}

// Handle Moonwell wager
function handleMoonwellWager() {
  if (gamePhase !== 'deal') return;
  
  // Human player wagers
  const canWager = moonwell.canWager(gameState.playerHand);
  if (canWager) {
    // Player has Tide cards - stake the highest one
    const tideCards = gameState.playerHand.filter(c => c.suit === SUITS.TIDE);
    if (tideCards.length > 0) {
      const highestTide = tideCards.sort((a, b) => b.value - a.value)[0];
      const result = moonwell.makeWager(gameState.playerHand, highestTide.value);
      
      if (result.valid) {
        gameState.moonwellStakedByPlayer = result.stakedCard;
        status.textContent = `You staked a Tide ${result.stakedCard.value} into the Moonwell!`;
        renderGame();
      }
    }
  }
}

// Handle AI Moonwell wager (at start of deal)
function aiMakeMoonwellWager() {
  // AI decides whether to wager
  const hasHighTide = gameState.aiHand.some(c => c.suit === SUITS.TIDE && c.value >= 7);
  if (hasHighTide && !moonwell.aiWagered) {
    const tideCard = gameState.aiHand.find(c => c.suit === SUITS.TIDE && c.value >= 7);
    if (tideCard) {
      const idx = gameState.aiHand.findIndex(c => c.value === tideCard.value && c.suit === SUITS.TIDE);
      if (idx !== -1) {
        gameState.aiHand.splice(idx, 1);
        moonwell.stakedByAI = tideCard;
        moonwell.aiWagered = true;
        status.textContent = `Keeper stakes a Tide ${tideCard.value} into the Moonwell!`;
        renderGame();
      }
    }
  }
}

// Show AI intent message
function showAIIntent(messageKey) {
  const msg = AI_INTENT_MESSAGES[messageKey];
  if (msg) {
    status.textContent = msg;
    setTimeout(() => {
      status.textContent = '';
    }, 2000);
  }
}

// Render the game
function renderGame() {
  // Clear canvas
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Render based on current screen
  renderScreen(ctx, canvas.width, canvas.height);
  
  // Handle shot mode
  const shotType = getShotType();
  if (shotType) {
    switch (shotType) {
      case 'start':
        renderShotStart(ctx, canvas.width, canvas.height);
        break;
      case 'play':
        renderShotPlay(ctx, canvas.width, canvas.height);
        break;
      case 'win':
        renderShotWin(ctx, canvas.width, canvas.height);
        break;
      case 'loss':
        renderShotLoss(ctx, canvas.width, canvas.height);
        break;
    }
  }
}

// Initialize UI event handlers
initUI(
  { 
    playerHand: [], 
    handPosition: { x: canvas.width / 2, y: canvas.height - 80 },
    moonwellArea: { x: canvas.width - 160, y: canvas.height - 100, width: 120, height: 40 }
  },
  handleCardPlay,
  handleMoonwellWager
);

// Initialize Moonwell AI wager at start of game
aiMakeMoonwellWager();

// Start the game
initGame();