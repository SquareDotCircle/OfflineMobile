/**
 * Download and Prepare Catalogue of Life for Offline Mobile App
 * 
 * Catalogue of Life is a comprehensive species database with 4M+ species.
 * For mobile offline use, we need a curated subset focused on survival/reference needs.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const OUTPUT_DIR = path.join(__dirname, '..', 'reference-downloads', 'species-data');

/**
 * Download options for Catalogue of Life
 */
const DOWNLOAD_OPTIONS = {
  
  // Option 1: Full Darwin Core Archive (Large - 2-4 GB compressed)
  fullDwCA: {
    url: 'https://download.catalogueoflife.org/col/monthly/latest.zip',
    size: '~2-4 GB compressed',
    format: 'DwC-A (CSV files in zip)',
    recommended: false,
    reason: 'Too large for mobile app - 4M+ species is overkill'
  },
  
  // Option 2: Taxonomic Groups (Better for mobile)
  taxonomicGroups: {
    description: 'Download specific groups relevant to survival',
    recommended: true,
    groups: [
      {
        name: 'Vascular Plants',
        why: 'Edible/poisonous plant identification',
        estimated: '~350,000 species',
        priority: 'HIGH'
      },
      {
        name: 'Mammals',
        why: 'Food sources, dangerous animals',
        estimated: '~6,500 species',
        priority: 'HIGH'
      },
      {
        name: 'Birds',
        why: 'Food sources, location indicators',
        estimated: '~11,000 species',
        priority: 'MEDIUM'
      },
      {
        name: 'Reptiles',
        why: 'Dangerous species identification',
        estimated: '~12,000 species',
        priority: 'MEDIUM'
      },
      {
        name: 'Fungi',
        why: 'Edible/poisonous mushroom identification',
        estimated: '~150,000 species',
        priority: 'HIGH'
      },
      {
        name: 'Fish (Freshwater)',
        why: 'Food sources',
        estimated: '~15,000 species',
        priority: 'MEDIUM'
      }
    ]
  },
  
  // Option 3: Use COL API to build curated dataset
  curatedAPI: {
    description: 'Query API for specific species lists',
    recommended: true,
    approach: 'Build focused datasets for survival needs',
    apiUrl: 'https://api.catalogueoflife.org/dataset/COL2023/taxon',
    examples: [
      'North American edible plants',
      'Poisonous mushrooms worldwide',
      'Dangerous mammals by region',
      'Medicinal plants'
    ]
  }
};

/**
 * Recommended approach: Curated species lists for survival
 */
const CURATED_LISTS = {
  'edible-plants-north-america': {
    description: 'Common edible wild plants in North America',
    targetCount: 200,
    priority: 'CRITICAL',
    sources: [
      'Query COL API for known edible species',
      'Cross-reference with USDA PLANTS database',
      'Include common names, scientific names, descriptions'
    ]
  },
  'poisonous-plants-worldwide': {
    description: 'Dangerous poisonous plants to avoid',
    targetCount: 150,
    priority: 'CRITICAL',
    sources: [
      'Known toxic species from COL',
      'Include symptoms, look-alikes, geographic range'
    ]
  },
  'edible-mushrooms': {
    description: 'Safe edible mushrooms with clear identification',
    targetCount: 50,
    priority: 'HIGH',
    warning: 'Include strong warnings about mushroom identification'
  },
  'poisonous-mushrooms': {
    description: 'Deadly and dangerous mushrooms',
    targetCount: 100,
    priority: 'CRITICAL',
    warning: 'Include death cap, destroying angel, etc.'
  },
  'dangerous-animals': {
    description: 'Venomous/dangerous animals by region',
    targetCount: 200,
    priority: 'HIGH',
    categories: ['snakes', 'spiders', 'insects', 'mammals', 'marine']
  },
  'food-source-animals': {
    description: 'Huntable/edible wildlife',
    targetCount: 150,
    priority: 'MEDIUM'
  }
};

/**
 * Generate instructions for downloading species data
 */
function generateInstructions() {
  console.log('\n' + '='.repeat(70));
  console.log('🌿 CATALOGUE OF LIFE DOWNLOAD GUIDE');
  console.log('='.repeat(70));
  console.log('\nLicense: CC BY 4.0 (Commercial use allowed with attribution)\n');
  
  console.log('📋 RECOMMENDED APPROACH FOR MOBILE APP:\n');
  console.log('Instead of downloading ALL 4M+ species, build CURATED lists\n');
  
  console.log('Option 1: Download Pre-Made Filtered Datasets');
  console.log('=' .repeat(70));
  console.log('Visit: https://www.catalogueoflife.org/data/download');
  console.log('- Filter by taxonomic group (Plants, Fungi, Mammals, etc.)');
  console.log('- Download only groups relevant to survival');
  console.log('- Format: DwC-A (Darwin Core Archive) = ZIP with CSV files\n');
  
  console.log('Option 2: Use COL ChecklistBank API (RECOMMENDED)');
  console.log('='.repeat(70));
  console.log('API Docs: https://api.checklistbank.org/');
  console.log('Benefits:');
  console.log('  ✅ Query specific species by name');
  console.log('  ✅ Filter by region/habitat');
  console.log('  ✅ Build focused datasets');
  console.log('  ✅ Include only survival-relevant species\n');
  
  console.log('Option 3: Alternative - Use Regional Field Guides');
  console.log('='.repeat(70));
  console.log('Consider these PUBLIC DOMAIN alternatives:');
  console.log('  • USDA PLANTS Database (https://plants.usda.gov/)');
  console.log('    - North American plants');
  console.log('    - Downloadable database');
  console.log('    - PUBLIC DOMAIN (US Government)');
  console.log('  • US Fish & Wildlife Species Guides');
  console.log('    - North American wildlife');
  console.log('    - PUBLIC DOMAIN\n');
  
  console.log('📦 CURATED SPECIES LISTS FOR YOUR APP:\n');
  
  for (const [key, list] of Object.entries(CURATED_LISTS)) {
    console.log(`${list.priority === 'CRITICAL' ? '🔴' : '🟡'} ${key}`);
    console.log(`   Target: ${list.targetCount} species`);
    console.log(`   Priority: ${list.priority}`);
    console.log(`   Purpose: ${list.description}`);
    if (list.warning) {
      console.log(`   ⚠️  ${list.warning}`);
    }
    console.log('');
  }
  
  console.log('='.repeat(70));
  console.log('🎯 RECOMMENDED WORKFLOW:\n');
  console.log('1. Start with USDA PLANTS database (easier, public domain)');
  console.log('2. Download as CSV/database format');
  console.log('3. Convert to text chunks for your RAG system');
  console.log('4. Store in WatermelonDB alongside your PDF content\n');
  
  console.log('💾 FILE SIZE ESTIMATES:\n');
  console.log('  • Full COL dataset: 2-4 GB (TOO LARGE for mobile)');
  console.log('  • Curated lists (1,000 species): ~5-10 MB');
  console.log('  • USDA PLANTS (North America): ~50-100 MB');
  console.log('  • Recommended total: < 50 MB for mobile app\n');
  
  console.log('📝 INTEGRATION INTO YOUR RAG SYSTEM:\n');
  console.log('Species data needs different structure than PDFs:');
  console.log('  1. Create species database table in WatermelonDB');
  console.log('  2. Store: scientific name, common names, description,');
  console.log('     edibility, toxicity, habitat, identification keys');
  console.log('  3. Generate text chunks for RAG search:');
  console.log('     "Amanita muscaria (Fly Agaric): Poisonous mushroom..."');
  console.log('  4. Allow search like: "what mushrooms are edible?"\n');
  
  console.log('='.repeat(70));
  console.log('🚀 NEXT STEPS:\n');
  console.log('1. Download USDA PLANTS database:');
  console.log('   https://plants.usda.gov/data');
  console.log('');
  console.log('2. Or query Catalogue of Life API for specific species');
  console.log('');
  console.log('3. Create species processing script');
  console.log('   (I can help you build this)');
  console.log('');
  console.log('4. Integrate into your WatermelonDB schema\n');
  
  console.log('⚖️  LEGAL NOTE:');
  console.log('Catalogue of Life: CC BY 4.0 (requires attribution)');
  console.log('USDA PLANTS: Public Domain (US Government)\n');
  console.log('='.repeat(70) + '\n');
}

/**
 * Create markdown guide
 */
function createMarkdownGuide() {
  const guidePath = path.join(OUTPUT_DIR, '..', 'SPECIES_DATA_GUIDE.md');
  
  const content = `# Species Data Integration Guide

## Overview

For your RAG mobile app, you need **curated species data**, not the entire 4M+ species from Catalogue of Life.

## Recommended Sources

### Option 1: USDA PLANTS Database (BEST for US users)
- **URL**: https://plants.usda.gov/data
- **License**: Public Domain (US Government work)
- **Coverage**: ~30,000 North American plant species
- **Format**: CSV, downloadable database
- **Size**: ~50-100 MB
- **Advantages**: 
  - ✅ Public domain (no attribution required)
  - ✅ High quality data
  - ✅ Regional focus (practical)
  - ✅ Includes native/invasive status

### Option 2: Catalogue of Life API (Global coverage)
- **URL**: https://api.checklistbank.org/
- **License**: CC BY 4.0 (requires attribution)
- **Coverage**: 4M+ species worldwide
- **Approach**: Query for specific species lists
- **Advantages**:
  - ✅ Global coverage
  - ✅ Comprehensive taxonomy
  - ✅ Regular updates

### Option 3: US Fish & Wildlife Species Lists
- **URL**: https://www.fws.gov/species
- **License**: Public Domain (US Government)
- **Coverage**: Threatened, endangered, and common species
- **Format**: Various (PDFs, databases)

## Integration Strategy

### 1. Database Schema

Add to your WatermelonDB schema:

\`\`\`typescript
// src/database/models/Species.ts
import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export class Species extends Model {
  static table = 'species';
  
  @text('scientific_name') scientificName;
  @text('common_names') commonNames; // JSON array
  @text('family') family;
  @text('description') description;
  @text('habitat') habitat;
  @text('geographic_range') geographicRange;
  @field('is_edible') isEdible;
  @field('is_poisonous') isPoisonous;
  @field('is_medicinal') isMedicinal;
  @text('identification_keys') identificationKeys;
  @text('warnings') warnings;
  @text('uses') uses; // food, medicine, etc.
  @text('category') category; // plant, mammal, fungi, etc.
  @text('source') source; // USDA, COL, etc.
  @text('license') license;
}
\`\`\`

### 2. Text Chunks for RAG

Convert species data to searchable text:

\`\`\`javascript
function generateSpeciesChunk(species) {
  return \`
Species: \${species.scientificName}
Common Names: \${species.commonNames.join(', ')}
Family: \${species.family}

Description: \${species.description}

Habitat: \${species.habitat}
Range: \${species.geographicRange}

Edibility: \${species.isEdible ? 'EDIBLE' : 'NOT EDIBLE'}
\${species.isPoisonous ? '⚠️ WARNING: POISONOUS - ' + species.warnings : ''}

Identification: \${species.identificationKeys}

Uses: \${species.uses}
\`.trim();
}
\`\`\`

### 3. Priority Species Lists

**CRITICAL (Download First):**
- Poisonous plants (avoid deaths)
- Edible plants (food security)
- Dangerous animals (safety)
- Medicinal plants (healthcare)

**HIGH:**
- Edible fungi
- Game animals
- Edible fish

**MEDIUM:**
- Birds (indicators, food)
- Insects (food, avoid)
- Trees (shelter, tools)

## File Size Management

Target: **< 50 MB** total for species data

- 500 poisonous plants: ~2 MB
- 1,000 edible plants: ~5 MB
- 200 dangerous animals: ~1 MB
- 100 medicinal plants: ~500 KB
- 50 edible fungi: ~250 KB

**Total: ~10 MB** for curated essentials

## Download Instructions

### For USDA PLANTS:

1. Visit: https://plants.usda.gov/data
2. Download "National Plants Dataset"
3. Extract CSV files
4. Run processing script (create next)

### For Catalogue of Life API:

See: \`scripts/query-col-species.js\` (to be created)

## Attribution Requirements

**Catalogue of Life:**
\`\`\`
Species data from Catalogue of Life (catalogueoflife.org)
Licensed under CC BY 4.0
\`\`\`

**USDA PLANTS:**
No attribution required (public domain), but recommended:
\`\`\`
Plant data from USDA PLANTS Database (plants.usda.gov)
\`\`\`

## Next Steps

1. Choose data source (recommend: Start with USDA PLANTS)
2. Download dataset
3. Create processing script
4. Add to WatermelonDB schema
5. Generate text chunks for RAG
6. Test search: "what plants are poisonous?"
`;

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  
  fs.writeFileSync(guidePath, content);
  console.log(`📄 Guide created: ${guidePath}\n`);
}

/**
 * Main
 */
function main() {
  generateInstructions();
  createMarkdownGuide();
}

if (require.main === module) {
  main();
}

module.exports = { DOWNLOAD_OPTIONS, CURATED_LISTS };


