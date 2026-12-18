// GILDED TIDES — UI handling
// Keyboard: 1-8 plays the numbered card, M stakes the Moonwell
// Mouse clicks also work

import { SUITS, GAME, MOONWELL, isBonusSuit } from './config.js';
import { moonwell, executeMoonwellWager } from './moonwell.js';
import { renderCard, renderHand, renderScore, renderMoonwell, renderTrick } from './render.js';

// Key mappings
const KEY_MAP = {
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
  '5': 4,
  '6': 5,
  '7': 6,
  '8': 7,
};

// Card play handler
export function onCardPlayed(cardIndex) {
  // Validation: ensure game is in playing phase
  if (gamePhase !== 'playing') return;

  // Get the played card
  const playedCard = gameState.playerHand[cardIndex];
  if (!playedCard) return;

  // Add to current trick
  gameState.inTrick.push(playedCard);
  gameState.playerHand.splice(cardIndex, 1);

  // Check if must follow suit
  const ledSuit = gameState.inTrick[0]?.suit;

  // Update status
  status.textContent = `Deal ${gameState.dealNumber}: AI is playing...`;

  // AI's turn
  setTimeout(aiTurn, 500);
}

// Moonwell wager handler
export function onMoonwellWager() {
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

// Initialize UI event listeners
export function initUI(gameState, onCardPlayed, onMoonwellWager) {
  // Keyboard handling
  document.addEventListener('keydown', handleKeyDown);

  // Mouse handling
  document.addEventListener('click', handleMouseClick);

  function handleKeyDown(event) {
    const key = event.key;
    if (KEY_MAP[key] !== undefined) {
      // Play card 1-8
      const cardIndex = KEY_MAP[key];
      onCardPlayed(cardIndex);
    } else if (key.toLowerCase() === 'm') {
      // Moonwell wager
      onMoonwellWager();
    }
  }

  function handleMouseClick(event) {
    // Check if click is on a card in the player's hand
    const clickedCard = findCardUnderMouse(event, gameState.playerHand);
    if (clickedCard !== null) {
      const cardIndex = gameState.playerHand.findIndex(c => c === clickedCard);
      onCardPlayed(cardIndex);
    }
    
    // Check if click is on Moonwell area
    if (isInMoonwellArea(event)) {
      onMoonwellWager();
    }
  }

  // Find which card is under the mouse
  function findCardUnderMouse(event, hand) {
    const mouseX = event.clientX;
    const mouseY = event.clientY;
    
    // Get hand position from game state
    const handPos = gameState.handPosition;
    const cardWidth = 72;
    const cardHeight = 96;
    const margin = 8;
    
    const totalWidth = hand.length * (cardWidth + margin) - margin;
    const startX = handPos.x - totalWidth / 2;
    
    for (let i = 0; i < hand.length; i++) {
      const cardX = startX + i * (cardWidth + margin);
      if (mouseX >= cardX && mouseX <= cardX + cardWidth && 
          mouseY >= handPos.y && mouseY <= handPos.y + cardHeight) {
        return hand[i];
      }
    }
    
    return null;
  }

  // Check if mouse is over Moonwell area
  function isInMoonwellArea(event) {
    const moonwellArea = gameState.moonwellArea;
    return event.clientX >= moonwellArea.x && event.clientX <= moonwellArea.x + moonwellArea.width &&
           event.clientY >= moonwellArea.y && event.clientY <= moonwellArea.y + moonwellArea.height;
  }
}