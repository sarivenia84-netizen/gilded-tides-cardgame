// GILDED TIDES — card game configuration
// 40-card deck: 4 suits (Gale, Ember, Tide, Verdant), values 1..10 each

export const SUITS = {
  GALE: 'gale',
  EMBER: 'ember',
  TIDE: 'tide',
  VERDANT: 'verdant',
};

// Suit colors for rendering (deep sea theme)
export const SUIT_COLORS = {
  [SUITS.GALE]: '#FFD700',    // gold
  [SUITS.EMBER]: '#FF4500',   // red/orange
  [SUITS.TIDE]: '#1E90FF',    // blue
  [SUITS.VERDANT]: '#32CD32', // green
};

// Suit glyphs (inline SVG shapes)
export const SUIT_GLYPHS = {
  [SUITS.GALE]: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFD700"><path d="M12 2c1.1 0 2 .9 2 2v4h12v14h-2v-4h-8v-4c0-1.1-.9-2-2-2zm0 10l5 5L7 12l-5 5 1.4 1.4L12 17l-6.1-1.4L7 12l5-5z"/></svg>',
  [SUITS.EMBER]: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#FF4500"><path d="M12 2L2 7l10 5 10-5-10-5zM2 7h20v2H2zm0 4h20v2H2zm0 4h20v2H2z"/></svg>',
  [SUITS.TIDE]: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#1E90FF"><path d="M12 2C6.48 2 2 6.48 2 12v4h4v14H6v-6H4c-1.1 0-2 .9-2 2v4h16v-4H12v-14c0-5.52-4.48-10-10-10zm0-2c3.31 0 6 2.69 6 6s-2.69 6-6 6S6 11.31 6 8s2.69-6 6-6zM12 4h-2v6h2zm0 8h-2v4h2zm4-6h-2v10h2zm4 4h-2v6h2z"/></svg>',
  [SUITS.VERDANT]: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#32CD32"><path d="M12 2C6.48 2 2 6.48 2 12v4h4v14H6V7c0-1.1.9-2 2-2zm0 10l5 5L7 12l-5 5 1.4 1.4L12 17l-6.1-1.4L7 12l5-5z"/></svg>',
};

// Card back design
export const CARD_BACK = '#2a3040';
export const CARD_BORDER_GOLD = '#FFD700';

// Game constants
export const GAME = {
  NUM_SUITS: 4,
  CARDS_PER_SUIT: 10,
  TOTAL_CARDS: 40,
  DEAL_HAND_SIZE: 8,
  NUM_TRICKS: 8,
};

// Moonwell wager constants
export const MOONWELL = {
  MAX_WAGER_PER_DEAL: 1,
};

// Render settings
export const RENDER = {
  CARD_WIDTH: 72,
  CARD_HEIGHT: 96,
  CARD_MARGIN: 8,
};
// Re-exported for the modules that import card predicates from config.
export { isBonusSuit } from './cards.js';
