// GILDED TIDES — rendering engine
// Lantern-lit night-sea look: deep teal table, gold trim, suit glyphs as inline SVG shapes

import { SUITS, SUIT_COLORS, SUIT_GLYPHS, GAME, CARD_BACK, CARD_BORDER_GOLD, RENDER } from './config.js';
import { cardColor, cardGlyph, cardValueString } from './cards.js';

// Card rendering - draws a single card
export function renderCard(context, card, x, y, width = RENDER.CARD_WIDTH, height = RENDER.CARD_HEIGHT, isFaceUp = true) {
  if (!isFaceUp) {
    // Draw card back
    context.fillStyle = CARD_BACK;
    context.fillRect(x, y, width, height);
    context.strokeStyle = CARD_BORDER_GOLD;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    return;
  }

  // Draw card face
  const suitColor = card.color;
  
  // Card background with gold border
  context.fillStyle = '#1a1f2a'; // dark navy background
  context.fillRect(x, y, width, height);
  
  context.strokeStyle = CARD_BORDER_GOLD;
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  
  // Suit glyph in the center
  const glyphWidth = width * 0.4;
  const glyphHeight = height * 0.4;
  const glyphX = x + (width - glyphWidth) / 2;
  const glyphY = y + (height - glyphHeight) / 2;
  
  // Draw suit glyph
  context.drawSvg ? context.drawSvg(SUIT_GLYPHS[card.suit], { x: glyphX, y: glyphY, width: glyphWidth, height: glyphHeight }) :
    // Fallback: draw as inner content
    renderSuitGlyph(context, SUIT_GLYPHS[card.suit], glyphX, glyphY, glyphWidth, glyphHeight);
  
  // Value below glyph
  context.fillStyle = suitColor;
  context.font = 'bold 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'bottom';
  const valueY = y + height - 10;
  context.fillText(cardValueString(card), x + width / 2, valueY);
  
  // Suit name above glyph
  context.fillStyle = '#8b93a3'; // muted text
  context.font = '10px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'top';
  const suitY = glyphY - 15;
  context.fillText(SUITS[card.suit], x + width / 2, suitY);
}

// Render suit glyph as inline SVG
function renderSuitGlyph(context, svgString, x, y, width, height) {
  // Create a temporary image from the SVG
  const img = new Image();
  img.onload = () => {
    context.drawImage(img, x, y, width, height);
  };
  img.src = 'data:image/svg+xml;base64,' + btoa(svgString);
}

// Draw rounded rect background
function drawRoundedRect(context, x, y, width, height, radius = 8, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.fill();
}

// Render the table
export function renderTable(context, width, height) {
  // Deep teal table background
  context.fillStyle = '#0f172a'; // deep teal
  context.fillRect(0, 0, width, height);
  
  // Gold trim along the edges
  context.strokeStyle = '#FFD700';
  context.lineWidth = 4;
  context.strokeRect(2, 2, width - 4, height - 4);
  
  // Inner play area
  context.fillStyle = '#1e293b'; // slightly lighter teal
  const padding = 50;
  context.fillRect(padding, padding, width - padding * 2, height - padding * 2);
}

// Render a player's hand
export function renderHand(context, hand, x, y, cardWidth = RENDER.CARD_WIDTH, cardHeight = RENDER.CARD_HEIGHT, isAI = false) {
  const handSize = hand.length;
  const totalWidth = handSize * (cardWidth + GAME.CARD_MARGIN) - GAME.CARD_MARGIN;
  const startX = x - totalWidth / 2;
  
  for (let i = 0; i < handSize; i++) {
    const card = hand[i];
    const cardX = startX + i * (cardWidth + GAME.CARD_MARGIN);
    
    // Slightly offset AI cards face-down angle
    const angle = isAI ? (i / handSize - 0.5) * 0.1 : 0;
    renderCard(context, card, cardX, y, cardWidth, cardHeight, !isAI);
  }
}

// Render the trick area (played cards)
export function renderTrick(context, trick, x, y, cardWidth = RENDER.CARD_WIDTH, cardHeight = RENDER.CARD_HEIGHT) {
  for (let i = 0; i < trick.length; i++) {
    const card = trick[i];
    const cardX = x + i * (cardWidth + 12);
    renderCard(context, card, cardX, y, cardWidth, cardHeight, true);
  }
}

// Render scores
export function renderScore(context, score, x, y, fontSize = 24) {
  context.fillStyle = '#FFD700'; // gold
  context.font = `bold ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillText(`Score: ${score}`, x, y);
}

// Render Moonwell area
export function renderMoonwell(context, x, y, width = 120, height = 40) {
  context.fillStyle = '#2a3040';
  context.fillRect(x, y, width, height);
  context.strokeStyle = '#FFD700';
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  
  context.fillStyle = '#FFD700';
  context.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('Moonwell', x + width / 2, y + height / 2);
}

// Render game over screen
export function renderGameOver(context, width, height, result) {
  // Semi-transparent overlay
  context.fillStyle = 'rgba(0, 0, 0, 0.8)';
  context.fillRect(0, 0, width, height);
  
  const resultText = result === 'win' ? 'YOU WIN!' : 'YOU LOSE';
  const flourish = result === 'win' ? 'lanterns rising' : 'doused lantern';
  
  context.fillStyle = '#FFD700';
  context.font = 'bold 48px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(resultText, width / 2, height / 2 - 40);
  
  context.fillStyle = '#1e293b';
  context.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillText(flourish, width / 2, height / 2 + 20);
}