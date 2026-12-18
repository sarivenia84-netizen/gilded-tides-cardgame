// GILDED TIDES — deck management
// 40-card deck: 4 suits (Gale, Ember, Tide, Verdant), values 1..10 each

import { createDeck, shuffleDeck, dealCards, getBonusCard, isBonusSuit } from './cards.js';
import { GAME, MOONWELL } from './config.js';

// Deck state
let deck = [];
let discardPile = [];

// Reset the deck and shuffle
export function initDeck() {
  deck = shuffleDeck(createDeck());
  discardPile = [];
}

// Return cards from discard to the deck
export function resetDeck() {
  deck = shuffleDeck([...deck, ...discardPile]);
  discardPile = [];
}

// Add a card to the discard pile
export function discardCard(card) {
  discardPile.push(card);
}

// Get the current deck (for debugging/inspection)
export function getDeck() {
  return { deck, discardPile };
}

// Get the bonus Tide card for this deal
export function drawBonusCard() {
  if (deck.length === 0) {
    resetDeck();
  }
  return getBonusCard(deck);
}

// Deal hands to players (8 cards each)
export function dealHands() {
  if (deck.length < GAME.DEAL_HAND_SIZE * 2) {
    resetDeck();
  }
  const playerHand = dealCards(deck, GAME.DEAL_HAND_SIZE);
  // AI gets the next 8 cards
  const aiHand = dealCards(playerHand.remaining, GAME.DEAL_HAND_SIZE);
  // Remaining deck after dealing to both
  const remaining = aiHand.remaining;
  
  return {
    playerHand: playerHand.hand,
    aiHand: aiHand.hand,
    remainingDeck: remaining
  };
}

// Get value of a card for display
export function cardValueString(card) {
  return card.value.toString();
}

// Get suit color for rendering
export function cardColor(card) {
  return card.color;
}

// Get suit glyph for rendering
export function cardGlyph(card) {
  return card.glyph;
}
export { createDeck, shuffleDeck } from './cards.js';
