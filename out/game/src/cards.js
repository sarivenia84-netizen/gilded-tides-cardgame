// GILDED TIDES — card definitions and deck management
// 40-card deck: 4 suits (Gale, Ember, Tide, Verdant), values 1..10 each

import { SUITS, SUIT_COLORS, SUIT_GLYPHS, GAME, CARD_BACK, CARD_BORDER_GOLD } from './config.js';

// Card class representing a single playing card
export class Card {
  constructor(suit, value) {
    this.suit = suit;
    this.value = value;
    this.isFaceUp = true; // cards are always face-up in GILDED TIDES
  }

  get color() {
    return SUIT_COLORS[this.suit];
  }

  get glyph() {
    return SUIT_GLYPHS[this.suit];
  }

  get suitName() {
    return SUITS[this.suit];
  }

  // For sorting: lower value first, then suit order (Gale < Ember < Tide < Verdant)
  compareTo(other) {
    if (this.value !== other.value) return this.value - other.value;
    const suitOrder = { [SUITS.GALE]: 0, [SUITS.EMBER]: 1, [SUITS.TIDE]: 2, [SUITS.VERDANT]: 3 };
    return (suitOrder[this.suit] || 0) - (suitOrder[other.suit] || 0);
  }
}

// Build a new 40-card deck
export function createDeck() {
  const deck = [];
  const suits = [SUITS.GALE, SUITS.EMBER, SUITS.TIDE, SUITS.VERDANT];
  for (const suit of suits) {
    for (let value = 1; value <= GAME.CARDS_PER_SUIT; value++) {
      deck.push(new Card(suit, value));
    }
  }
  return deck;
}

// Shuffle a deck using Fisher-Yates
export function shuffleDeck(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Deal cards from deck to players
// Returns an object with player hand and remaining deck
export function dealCards(deck, handSize) {
  const hand = deck.slice(0, handSize);
  const remaining = deck.slice(handSize);
  return { hand, remaining };
}

// Get the bonus suit card value for this deal
// The bonus suit is Tide for every deal (per game rules)
// Returns the revealed Tide card from the remaining deck, or null if none
export function getBonusCard(deck) {
  // Find the first Tide card in the remaining deck
  const tideIndex = deck.findIndex(card => card.suit === SUITS.TIDE);
  if (tideIndex === -1) return null;
  
  const bonus = deck[tideIndex];
  // Remove it from the deck
  const newDeck = [...deck];
  newDeck.splice(tideIndex, 1);
  return { card: bonus, deck: newDeck };
}

// Calculate score contribution of a captured card
// Tide-suit cards count DOUBLE their value; all other cards count face value
export function cardScore(card, isTideCaptured = false) {
  const baseValue = card.value;
  return isTideCaptured ? baseValue * 2 : baseValue;
}

// Determine if a suit is the bonus (Tide) suit for this deal
export const isBonusSuit = (suit) => suit === SUITS.TIDE;
// Re-exported for render/screens which import card presentation from cards.
export { cardColor, cardGlyph, cardValueString } from './deck.js';
