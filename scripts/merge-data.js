/**
 * Script to merge GPX and Excel wreck data into a single CSV file
 */

import { readFileSync, writeFileSync } from 'fs';
import { parseGPX, parseExcel, mergeWreckData, generateCSV } from '../server/import.js';

// Parse GPX file
console.log('Parsing GPX file...');
const gpxContent = readFileSync('./public/vrak4701.gpx', 'utf8');
const gpxResult = parseGPX(gpxContent);
console.log('  GPX wrecks:', gpxResult.stats.total);
console.log('  With depth:', gpxResult.stats.withDepth);

// Parse Excel file
console.log('\nParsing Excel file...');
const excelResult = parseExcel('./public/vrakpositioner4701.xls');
console.log('  Excel wrecks:', excelResult.stats.total);
console.log('  With year:', excelResult.stats.withYear);

// Merge data
console.log('\nMerging data...');
const merged = mergeWreckData(excelResult.wrecks, gpxResult.wrecks, {
  coordinateTolerance: 0.0001 // ~10m tolerance
});

console.log('  Total merged:', merged.length);

// Stats
const withYear = merged.filter(w => w.yearStart !== null).length;
const withDepth = merged.filter(w => w.depth !== null).length;
const withBoth = merged.filter(w => w.yearStart !== null && w.depth !== null).length;
console.log('\nFinal stats:');
console.log('  With year:', withYear);
console.log('  With depth:', withDepth);
console.log('  With both:', withBoth);

// Create CSV using the unified generator
console.log('\nGenerating CSV...');
const csvContent = generateCSV(merged);
writeFileSync('./public/wrecks_merged.csv', csvContent);
console.log('\nSaved to: public/wrecks_merged.csv');
console.log('Total rows:', merged.length);

// Show sample
console.log('\nSample rows:');
csvContent.split('\n').slice(0, 10).forEach(r => console.log(r));
