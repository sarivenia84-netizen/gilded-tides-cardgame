// GILDED TIDES — game rules and scoring
// 40-card deck: 4 suits (Gale, Ember, Tide, Verdant), values 1..10 each

import { GAME, MOONWELL, SUITS, isBonusSuit } from './config.js';
import { cardScore } from './cards.js';

// Game state
export const STATE = {
  DEALING: 'dealing',
  PLAYING: 'playing',
  SCORING: 'scoring',
  DEAL_OVER: 'deal_over'
};

// Game constants
export const RULES = {
  // Each deal: 8 tricks, 8 cards per player
  tricksPerDeal: GAME.NUM_TRICKS,
  handSize: GAME.DEAL_HAND_SIZE,

  // Scoring: captured Tide-suit cards count DOUBLE their value
  // All other captured cards count face value
  scoreCard: (card, wasTideBonus) => cardScore(card, wasTideBonus),

  // Moonwell wager: once per player per deal, stake one captured Tide card
  // If player wins the trick, staked card counts TRIPLE
  // If player loses the trick, staked card is lost forever
  moonwell: {
    oncePerDeal: true,
    stakeRequired: 'tideCard',
    multiplierOnWin: 3,
    penaltyOnLoss: 'loseCard'
  },

  // Suit order for determining which suit must be followed
  suitPriority: [SUITS.GALE, SUITS.EMBER, SUITS.TIDE, SUITS.VERDANT],

  // Winner of a trick leads next
  winnerLeadsNext: true
};

// Determine if a player must follow the led suit
export function mustFollowSuit(ledSuit, playerHand) {
  const followable = playerHand.filter(card => card.suit === ledSuit);
  return followable.length > 0;
}

// Determine the winner of a trick
// Returns the index of the winning card in the trick array
export function determineTrickWinner(trick) {
  const ledSuit = trick[0].suit;
  let winningIndex = 0;

  for (let i = 1; i < trick.length; i++) {
    const card = trick[i];

    // Check if card follows suit
    const followsSuit = card.suit === ledSuit;

    // Tide suit is always able to win (no trump in this game)
    if (followsSuit) {
      // Higher value wins
      if (card.value > trick[winningIndex].value) {
        winningIndex = i;
      }
    } else if (!followsSuit && !trick[winningIndex].followsSuit) {
      // Neither follows suit - first player to play leads (already set as index 0)
      // This shouldn't normally happen if players must follow suit
    }
  }

  return winningIndex;
}

// Calculate total score for a player's captured cards
export function calculatePlayerScore(capturedCards, tideCardsInCapture) {
  let total = 0;
  let tideBonusCount = 0;

  for (const card of capturedCards) {
    const isTide = card.suit === SUITS.TIDE;
    if (isTide) {
      tideBonusCount++;
      total += card.value * 2; // Tide cards count double
    } else {
      total += card.value; // Other cards count face value
    }
  }

  // Add bonus from Moonwell staked cards
  // Each Moonwell-staked Tide card that was won counts triple instead of double
  // (base double + 1 extra from the wager)
  // We count how many tide cards were staked and won
  const moonwellBonus = tideCardsInCapture * (3 - 2); // extra 1 per staked won tide card
  total += moonwellBonus;

  return total;
}

// Check if a Moonwell wager can be made
export function canMakeMoonwellWager(playerHasTideCard) {
  return playerHasTideCard && MOONWELL.MAX_WAGER_PER_DEAL > 0;
}

// Execute a Moonwell wager
export function executeMoonwellWager(player, stakedCard) {
  if (!canMakeMoonwellWager(player.hand.some(c => c.suit === SUITS.TIDE))) {
    return { valid: false, reason: 'noTideCard' };
  }

  // Remove the staked card from player's hand
  const cardIndex = player.hand.findIndex(c => c.suit === SUITS.TIDE && c.value === stakedCard.value);
  if (cardIndex === -1) return { valid: false, reason: 'cardNotInHand' };

  const staked = player.hand.splice(cardIndex, 1)[0];
  player.moonwellStaked = staked;
  player.hasMadeMoonwellWager = true;

  return { valid: true, stakedCard: staked };
}

// Reset Moonwell state for a new deal
export function resetMoonwellForDeal() {
  // Players reset their Moonwell wager flag for the new deal
}
export const calculateScore = calculatePlayerScore;

export const gameState = STATE;

export { nextTrick } from './screens.js';
