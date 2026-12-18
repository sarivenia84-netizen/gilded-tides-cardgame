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