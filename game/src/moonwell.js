// GILDED TIDES — Moonwell wager system
// Once per player per deal, a player may stake one captured Tide-suit card face-down
// into the Moonwell. If that player also wins the current trick, the staked card counts
// TRIPLE; if they lose the trick, the staked card is lost forever.

import { SUITS, MOONWELL, isBonusSuit } from './config.js';
import { cardScore } from './cards.js';

// Moonwell state for a single deal
export class MoonwellState {
  constructor() {
    this.stakedByPlayer = null; // card staked by human player
    this.stakedByAI = null;     // card staked by AI player
    this.playerWagered = false; // whether human has wagered this deal
    this.aiWagered = false;    // whether AI has wagered this deal
  }

  // Check if player can make a Moonwell wager
  canWager(playerHand) {
    const hasTideCard = playerHand.some(card => card.suit === SUITS.TIDE);
    return hasTideCard && !this.playerWagered;
  }

  // Player makes a Moonwell wager - stake one Tide card face-down
  makeWager(playerHand, cardValue) {
    if (!this.canWager(playerHand)) {
      return { valid: false, reason: 'alreadyWageredOrNoTide' };
    }

    // Find and remove the staked card from hand
    const cardIndex = playerHand.findIndex(
      card => card.suit === SUITS.TIDE && card.value === cardValue
    );

    if (cardIndex === -1) {
      return { valid: false, reason: 'cardNotInHand' };
    }

    const stakedCard = playerHand.splice(cardIndex, 1)[0];
    this.stakedByPlayer = stakedCard;
    this.playerWagered = true;

    return { valid: true, stakedCard };
  }

  // AI makes a Moonwell wager
  makeAIMWager(aiHand) {
    if (this.aiWagered) return null;

    const tideCards = aiHand.filter(card => card.suit === SUITS.TIDE);
    if (tideCards.length === 0) return null;

    // AI stakes a Tide card (strategy: stake higher cards when likely to win, lower when likely to lose)
    const highTide = tideCards.filter(c => c.value >= 7);
    if (highTide.length > 0) {
      // Stake highest Tide card
      const sorted = highTide.sort((a, b) => b.value - a.value);
      const index = aiHand.findIndex(c => c.value === sorted[0].value && c.suit === SUITS.TIDE);
      if (index !== -1) {
        const staked = aiHand.splice(index, 1)[0];
        this.stakedByAI = staked;
        this.aiWagered = true;
        return { valid: true, stakedCard: staked };
      }
    }

    // Fall back to staking any Tide card
    const sorted = tideCards.sort((a, b) => b.value - a.value);
    const index = aiHand.findIndex(c => c.value === sorted[0].value && c.suit === SUITS.TIDE);
    if (index !== -1) {
      const staked = aiHand.splice(index, 1)[0];
      this.stakedByAI = staked;
      this.aiWagered = true;
      return { valid: true, stakedCard: staked };
    }

    return null;
  }

  // Reset Moonwell state for new deal
  resetForDeal() {
    this.stakedByPlayer = null;
    this.stakedByAI = null;
    this.playerWagered = false;
    this.aiWagered = false;
  }

  // Determine Moonwell outcome after a trick
  // Returns: { playerWonTrick: boolean, stakedCardWorth: number, stakedLost: boolean }
  resolveTrickOutcome(playerWonTrick) {
    const result = {
      playerWonTrick: playerWonTrick,
      stakedCardWorth: 0,
      stakedLost: false
    };

    if (this.stakedByPlayer && playerWonTrick) {
      // Player won the trick AND staked - card counts TRIPLE
      // Base score for Tide card is value*2 (double), now value*3 (triple)
      result.stakedCardWorth = this.stakedByPlayer.value * 3;
      this.resetForDeal();
    } else if (this.stakedByPlayer && !playerWonTrick) {
      // Player lost the trick - staked card is lost forever
      result.stakedLost = true;
      this.stakedByPlayer = null;
      this.resetForDeal();
    } else if (this.stakedByAI && !playerWonTrick) {
      // AI won and AI staked - AI's staked card counts triple
      // This is handled in AI scoring, not player scoring
      result.stakedLost = false;
      this.resetForDeal();
    } else if (this.stakedByAI && playerWonTrick) {
      // Player won but AI staked - no effect on player's staked card
      result.stakedCardWorth = this.stakedByPlayer ? this.stakedByPlayer.value * 2 : 0;
      this.resetForDeal();
    }

    return result;
  }
}

// Single Moonwell wager in progress
export let moonwell = new MoonwellState();
// Re-exported for ui/screens which import the wager action from moonwell.
export { executeMoonwellWager, resetMoonwellForDeal, canMakeMoonwellWager } from './rules.js';
