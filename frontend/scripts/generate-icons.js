#!/usr/bin/env node

/**
 * PWA Icon Generator
 * Generates 192x192 and 512x512 PNG icons for PWA
 * 
 * Usage: node scripts/generate-icons.js
 * Requires: npm install -D sharp
 */

const fs = require('fs');
const path = require('path');

const sizes = [
  { size: 192, name: 'icon-192.png' },
  { size: 512, name: 'icon-512.png' }
];

const colors = {
  background: '#000000',
  primary: '#FFD700', // Gold
  secondary: '#B76E79' // Rose
};

function createSVG(size) {
  const center = size / 2;
  const border = size * 0.05;
  const innerBorder = size * 0.1;
  
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${colors.background}"/>
    <polygon points="${center},${border} ${size-border},${size-border} ${border},${size-border}" fill="${colors.primary}" opacity="0.9"/>
    <polygon points="${center},${border + innerBorder} ${size-border-innerBorder},${size-border-innerBorder} ${border+innerBorder},${size-border-innerBorder}" fill="${colors.secondary}" opacity="0.8"/>
    <text x="${center}" y="${size * 0.75}" font-family="Arial, sans-serif" font-size="${size * 0.4}" font-weight="bold" fill="#000" text-anchor="middle">TW</text>
  </svg>`;
}

function generateIcons() {
  const outputDir = path.join(__dirname, '..', 'assets', 'images');
  
  console.log('PWA Icon Generator');
  console.log('==================');
  
  // Check if sharp is available
  let sharp;
  try {
    sharp = require('sharp');
  } catch (e) {
    console.log('Installing sharp for image processing...');
    const { execSync } = require('child_process');
    execSync('npm install -D sharp', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
    sharp = require('sharp');
  }
  
  sizes.forEach(({ size, name }) => {
    const svg = createSVG(size);
    const outputPath = path.join(outputDir, name);
    
    sharp(Buffer.from(svg))
      .png()
      .toFile(outputPath)
      .then(() => {
        console.log(`✓ Created ${name} (${size}x${size})`);
      })
      .catch(err => {
        console.error(`✗ Failed to create ${name}:`, err.message);
      });
  });
  
  // Also copy favicon
  const faviconOutput = path.join(outputDir, 'favicon.png');
  fs.copyFileSync(
    path.join(outputDir, 'icon-192.png'),
    faviconOutput
  );
  console.log('✓ Created favicon.png');
}

generateIcons();
