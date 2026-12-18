// GILDED TIDES — AI opponent (Lantern Keeper)
// A readable heuristic opponent that shows intent chips and plays strategically

import { SUITS, GAME, MOONWELL, isBonusSuit } from './config.js';
import { cardColor, cardGlyph, cardValueString } from './cards.js';
import { mustFollowSuit, determineTrickWinner } from './rules.js';
import { canMakeMoonwellWager, executeMoonwellWager, resetMoonwellForDeal } from './rules.js';

// AI intent display - shown above the AI hand each trick
export const AI_INTENT_MESSAGES = {
  savingBig: "Keeper plans: save the big",
  savingSmall: "Keeper plans: save a Tide",
  dumping: "Keeper dumps low led suit",
  moonwellWager: "Keeper wagers on the Moonwell",
  winningTrick: "Keeper plans: win this trick"
};

// AI difficulty/heuristic settings
export const AI = {
  // If the AI can win the trick with a cheap card, it takes it
  // If it can't win cheaply, it dumps its lowest card of the led suit
  // If Moonwell is staked, it fights harder to win
  willWinCheaply: (trick, aiHand) => {
    const ledSuit = trick[0].suit;
    const followsSuit = aiHand.filter(c => c.suit === ledSuit);
    
    if (followsSuit.length === 0) {
      // Doesn't have to follow suit - can dump anything
      // Dump lowest card
      return { canWin: false, dumpLowest: true };
    }
    
    // Check if AI can win with a card of the led suit
    const canWin = followsSuit.some(card => {
      // Find cards that would win - highest card of led suit wins
      // We can't know what others will play, but we can check if this is our highest
      return true; // Will be evaluated per trick
    });
    
    return { canWin: followsSuit.length > 0, dumpLowest: false };
  },
  
  // Decide whether to Moonwell wager
  shouldWagerMoonwell: (aiHand, hasStakedThisDeal) => {
    if (hasStakedThisDeal) return false; // Once per player per deal
    
    // Check if AI has a Tide card to stake
    const hasTide = aiHand.some(c => c.suit === SUITS.TIDE);
    if (!hasTide) return false;
    
    // Wager if AI has high Tide cards (7 or above)
    const highTideCards = aiHand.filter(c => c.suit === SUITS.TIDE && c.value >= 7);
    return highTideCards.length > 0;
  },
  
  // Choose which Tide card to stake for Moonwell
  chooseMoonwellStake: (aiHand) => {
    const tideCards = aiHand.filter(c => c.suit === SUITS.TIDE);
    if (tideCards.length === 0) return null;
    
    // Stake the highest Tide card for maximum benefit if winning
    // But also consider: if we're likely to lose, stake a lower card to avoid losing it
    return tideCards.sort((a, b) => b.value - a.value)[0];
  },
  
  // Choose a card to play to the trick
  playCard: (aiHand, ledSuit, trickSoFar, hasStakedMoonwellThisDeal) => {
    // Filter cards that can be played (must follow suit if possible)
    const mustFollow = mustFollowSuit(ledSuit, aiHand);
    const playable = mustFollow 
      ? aiHand.filter(c => c.suit === ledSuit)
      : [...aiHand];
    
    if (playable.length === 0) return null;
    
    // Check if Moonwell is staked this deal
    const isMoonwellActive = hasStakedMoonwellThisDeal && aiHand.some(c => c.suit === SUITS.TIDE);
    
    // If Moonwell is staked, AI fights harder to win
    if (isMoonwellActive) {
      // Try to win the trick with a high card of led suit
      const tideCards = playable.filter(c => c.suit === SUITS.TIDE);
      if (tideCards.length > 0) {
        // Play highest Tide card to win the trick
        return tideCards.sort((a, b) => b.value - a.value)[0];
      }
    }
    
    // Check if AI can win cheaply (has high enough card of led suit)
    const canWinCheaply = playable.some(c => c.value >= 7);
    
    if (canWinCheaply) {
      // Play highest card of led suit to win
      const ledSuitCards = playable.filter(c => c.suit === ledSuit);
      return ledSuitCards.sort((a, b) => b.value - a.value)[0];
    }
    
    // If we have Tide suit cards and Moonwell isn't staked, maybe wager next time
    // But for now, just dump lowest card of led suit
    const lowestCard = playable.sort((a, b) => a.value - b.value)[0];
    return lowestCard;
  }
};

// Display AI intent above its hand
export function showAIIntent(messageKey, ...args) {
  const msg = AI_INTENT_MESSAGES[messageKey];
  if (msg) {
    // In a real implementation, this would update the UI
    // For now, return the message string
    return typeof args[0] === 'string' ? msg.replace('%s', args[0]) : msg;
  }
  return '';
}

// Reset AI state between deals
export function resetAIForDeal() {
  resetMoonwellForDeal();
}