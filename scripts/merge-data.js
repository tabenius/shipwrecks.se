/**
 * Script to merge GPX and Excel wreck data into a single CSV file
 */

import { readFileSync, writeFileSync } from 'fs';
import { parseGPX } from '../server/gpx.js';
import { parseExcel, mergeWreckData } from '../server/excel.js';

// Parse GPX file
console.log('Parsing GPX file...');
const gpxContent = readFileSync('./public/vrak4701.gpx', 'utf8');
const gpxResult = parseGPX(gpxContent);
console.log('  GPX wrecks:', gpxResult.length);
console.log('  With depth:', gpxResult.filter(w => w.depth !== null).length);

// Parse Excel file
console.log('\nParsing Excel file...');
const excelResult = parseExcel('./public/vrakpositioner4701.xls');
console.log('  Excel wrecks:', excelResult.wrecks.length);
console.log('  With year:', excelResult.stats.withYear);

// Merge data
console.log('\nMerging data...');
const merged = mergeWreckData(excelResult.wrecks, gpxResult, {
  coordinateTolerance: 0.0001 // ~10m tolerance
});

console.log('  Total merged:', merged.length);
console.log('  From Excel only:', merged.filter(w => w.source === 'excel').length);
console.log('  From GPX only:', merged.filter(w => w.source === 'gpx').length);
console.log('  Merged (both sources):', merged.filter(w => w.source === 'merged').length);

// Stats
const withYear = merged.filter(w => w.yearStart !== null).length;
const withDepth = merged.filter(w => w.depth !== null).length;
const withBoth = merged.filter(w => w.yearStart !== null && w.depth !== null).length;
console.log('\nFinal stats:');
console.log('  With year:', withYear);
console.log('  With depth:', withDepth);
console.log('  With both:', withBoth);

// Create CSV
console.log('\nGenerating CSV...');
const headers = ['name', 'latitude', 'longitude', 'year_start', 'year_end', 'depth_m', 'description', 'source'];
const csvRows = [headers.join(',')];

merged.forEach(w => {
  const row = [
    '"' + (w.name || '').replace(/"/g, '""') + '"',
    w.latitude,
    w.longitude,
    w.yearStart || '',
    w.yearEnd || '',
    w.depth || '',
    '"' + (w.description || '').replace(/"/g, '""') + '"',
    w.source
  ];
  csvRows.push(row.join(','));
});

const csvContent = csvRows.join('\n');
writeFileSync('./public/wrecks_merged.csv', csvContent);
console.log('\nSaved to: public/wrecks_merged.csv');
console.log('Total rows:', csvRows.length - 1);

// Show sample
console.log('\nSample rows:');
csvRows.slice(0, 10).forEach(r => console.log(r));
