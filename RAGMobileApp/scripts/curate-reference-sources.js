/**
 * Reference Materials Curator
 * 
 * This script helps you build a collection of public domain reference materials.
 * Rather than auto-downloading (which often fails due to changing URLs), this script:
 * 1. Provides verified sources where you can find materials
 * 2. Helps you organize downloaded materials
 * 3. Validates your collection
 * 4. Prepares materials for RAG integration
 */

const fs = require('fs');
const path = require('path');

const BASE_DIR = path.join(__dirname, '..', 'reference-downloads');

/**
 * Comprehensive source guide for reference materials
 */
const SOURCE_GUIDE = {
  survival: {
    description: 'Critical survival manuals and wilderness skills',
    priority: 'critical',
    targetCount: 15,
    sources: [
      {
        title: 'US Army Survival Manual (FM 21-76)',
        where: 'Archive.org - Search "FM 21-76"',
        searchUrl: 'https://archive.org/search.php?query=FM%2021-76',
        notes: 'The definitive military survival guide'
      },
      {
        title: 'US Army Ranger Handbook',
        where: 'Archive.org - Search "Ranger Handbook"',
        searchUrl: 'https://archive.org/search.php?query=ranger%20handbook',
        notes: 'Elite survival and combat skills'
      },
      {
        title: 'SAS Survival Handbook',
        where: 'Archive.org - Search "SAS Survival"',
        searchUrl: 'https://archive.org/search.php?query=SAS%20survival',
        notes: 'British special forces survival guide'
      },
      {
        title: 'Bushcraft & Wilderness Skills',
        where: 'Archive.org - Search "bushcraft"',
        searchUrl: 'https://archive.org/search.php?query=bushcraft',
        notes: 'Traditional wilderness living skills'
      },
      {
        title: 'Military Field Manuals (FM 3-05.70, etc.)',
        where: 'Archive.org - Search "military field manual survival"',
        searchUrl: 'https://archive.org/search.php?query=military%20field%20manual%20survival',
        notes: 'Various military survival doctrines'
      }
    ]
  },
  medical: {
    description: 'Emergency medical and first aid guides',
    priority: 'critical',
    targetCount: 15,
    sources: [
      {
        title: 'Where There Is No Doctor',
        where: 'Hesperian Health Guides (free download)',
        searchUrl: 'https://hesperian.org/books-and-resources/',
        directUrl: 'https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2020_web.pdf',
        notes: 'Essential medical guide for remote areas - FREELY AVAILABLE'
      },
      {
        title: 'Where There Is No Dentist',
        where: 'Hesperian Health Guides (free download)',
        searchUrl: 'https://hesperian.org/books-and-resources/',
        directUrl: 'https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2012_web.pdf',
        notes: 'Emergency dental care - FREELY AVAILABLE'
      },
      {
        title: 'US Army First Aid Manual (FM 4-25.11)',
        where: 'Archive.org - Search "FM 4-25.11"',
        searchUrl: 'https://archive.org/search.php?query=FM%204-25.11',
        notes: 'Military first aid procedures'
      },
      {
        title: 'Emergency War Surgery Handbook',
        where: 'Archive.org - Search "emergency war surgery"',
        searchUrl: 'https://archive.org/search.php?query=emergency%20war%20surgery',
        notes: 'Advanced trauma care'
      },
      {
        title: 'Special Operations Medical Handbook',
        where: 'Archive.org - Search "special operations medical"',
        searchUrl: 'https://archive.org/search.php?query=special%20operations%20medical',
        notes: 'Field medicine for extreme conditions'
      }
    ]
  },
  'food-production': {
    description: 'Gardening, livestock, and food preservation',
    priority: 'high',
    targetCount: 12,
    sources: [
      {
        title: 'USDA Complete Guide to Home Canning',
        where: 'National Center for Home Food Preservation',
        directUrl: 'https://nchfp.uga.edu/publications/publications_usda.html',
        notes: 'FREE from USDA - Multiple PDFs available'
      },
      {
        title: 'Victory Garden Manual',
        where: 'Archive.org - Search "victory garden"',
        searchUrl: 'https://archive.org/search.php?query=victory%20garden',
        notes: 'WWII-era food production guides'
      },
      {
        title: 'Encyclopedia of Country Living',
        where: 'Archive.org - Search "encyclopedia country living"',
        searchUrl: 'https://archive.org/search.php?query=encyclopedia%20country%20living',
        notes: 'Comprehensive homesteading guide'
      },
      {
        title: 'Root Cellaring',
        where: 'Archive.org - Search "root cellar"',
        searchUrl: 'https://archive.org/search.php?query=root%20cellar',
        notes: 'Natural cold storage techniques'
      },
      {
        title: 'Seed Saving Guides',
        where: 'Archive.org - Search "seed saving"',
        searchUrl: 'https://archive.org/search.php?query=seed%20saving',
        notes: 'Preserving garden seeds'
      }
    ]
  },
  technical: {
    description: 'Repair, maintenance, and technical skills',
    priority: 'medium',
    targetCount: 10,
    sources: [
      {
        title: 'Basic Electronics',
        where: 'Archive.org - Search "basic electronics"',
        searchUrl: 'https://archive.org/search.php?query=basic%20electronics',
        notes: 'Electronics fundamentals and repair'
      },
      {
        title: 'Small Engine Repair',
        where: 'Archive.org - Search "small engine repair"',
        searchUrl: 'https://archive.org/search.php?query=small%20engine%20repair',
        notes: 'Generator and equipment maintenance'
      },
      {
        title: 'Solar Power Basics',
        where: 'Archive.org - Search "solar power"',
        searchUrl: 'https://archive.org/search.php?query=solar%20power%20basics',
        notes: 'Alternative energy systems'
      },
      {
        title: 'Knots and Rope Work',
        where: 'Archive.org - Search "knots rope"',
        searchUrl: 'https://archive.org/search.php?query=knots%20rope%20work',
        notes: 'Essential knot tying'
      }
    ]
  },
  security: {
    description: 'Security, defense, and tactical procedures',
    priority: 'high',
    targetCount: 8,
    sources: [
      {
        title: 'Military Marksmanship Manuals',
        where: 'Archive.org - Search "FM marksmanship"',
        searchUrl: 'https://archive.org/search.php?query=FM%20marksmanship',
        notes: 'Firearms fundamentals'
      },
      {
        title: 'Infantry Tactics Manuals',
        where: 'Archive.org - Search "FM infantry tactics"',
        searchUrl: 'https://archive.org/search.php?query=FM%20infantry%20tactics',
        notes: 'Small unit tactics'
      },
      {
        title: 'Physical Security (FM 3-19.30)',
        where: 'Archive.org - Search "FM 3-19.30"',
        searchUrl: 'https://archive.org/search.php?query=FM%203-19.30',
        notes: 'Security procedures and protocols'
      }
    ]
  },
  communication: {
    description: 'Radio and emergency communication',
    priority: 'high',
    targetCount: 5,
    sources: [
      {
        title: 'Ham Radio License Study Guides',
        where: 'ARRL.org or Archive.org',
        searchUrl: 'https://archive.org/search.php?query=ham%20radio%20license',
        notes: 'Amateur radio basics'
      },
      {
        title: 'ARRL Antenna Book (older editions)',
        where: 'Archive.org - Search "ARRL antenna"',
        searchUrl: 'https://archive.org/search.php?query=ARRL%20antenna',
        notes: 'Antenna construction and theory'
      },
      {
        title: 'Military Signal Communications',
        where: 'Archive.org - Search "FM signal communications"',
        searchUrl: 'https://archive.org/search.php?query=FM%20signal%20communications',
        notes: 'Military radio procedures'
      }
    ]
  },
  'reference-skills': {
    description: 'General skills and reference materials',
    priority: 'medium',
    targetCount: 10,
    sources: [
      {
        title: 'Boy Scout Handbook (pre-1928)',
        where: 'Archive.org - Search "boy scout handbook" + filter by date',
        searchUrl: 'https://archive.org/search.php?query=boy%20scout%20handbook',
        notes: 'Classic outdoor skills (public domain versions only)'
      },
      {
        title: 'Foxfire Books',
        where: 'Archive.org - Search "foxfire"',
        searchUrl: 'https://archive.org/search.php?query=foxfire',
        notes: 'Traditional Appalachian skills'
      },
      {
        title: 'Primitive Technology Books',
        where: 'Archive.org - Search "primitive technology"',
        searchUrl: 'https://archive.org/search.php?query=primitive%20technology',
        notes: 'Ancient skills and crafts'
      }
    ]
  }
};

/**
 * Scan directory and generate collection report
 */
function generateCollectionReport() {
  console.log('\n' + '='.repeat(70));
  console.log('📚 REFERENCE MATERIALS COLLECTION REPORT');
  console.log('='.repeat(70));
  
  const report = {
    totalFiles: 0,
    totalSize: 0,
    categories: {},
    timestamp: new Date().toISOString()
  };
  
  for (const [category, info] of Object.entries(SOURCE_GUIDE)) {
    const categoryDir = path.join(BASE_DIR, category);
    
    if (!fs.existsSync(categoryDir)) {
      fs.mkdirSync(categoryDir, { recursive: true });
    }
    
    const files = fs.readdirSync(categoryDir).filter(f => f.endsWith('.pdf'));
    const totalSize = files.reduce((sum, file) => {
      const stats = fs.statSync(path.join(categoryDir, file));
      return sum + stats.size;
    }, 0);
    
    report.categories[category] = {
      count: files.length,
      target: info.targetCount,
      size: totalSize,
      priority: info.priority,
      files: files
    };
    
    report.totalFiles += files.length;
    report.totalSize += totalSize;
    
    const percent = ((files.length / info.targetCount) * 100).toFixed(0);
    const sizeMB = (totalSize / 1024 / 1024).toFixed(2);
    const status = files.length >= info.targetCount ? '✅' : '⏳';
    
    console.log(`\n${status} ${category.toUpperCase()}`);
    console.log(`   Priority: ${info.priority}`);
    console.log(`   Progress: ${files.length}/${info.targetCount} (${percent}%)`);
    console.log(`   Size: ${sizeMB} MB`);
    console.log(`   Description: ${info.description}`);
    
    if (files.length > 0) {
      console.log(`   Files: ${files.slice(0, 3).join(', ')}${files.length > 3 ? '...' : ''}`);
    }
  }
  
  console.log('\n' + '='.repeat(70));
  console.log(`TOTAL: ${report.totalFiles} PDFs (${(report.totalSize / 1024 / 1024).toFixed(2)} MB)`);
  console.log('='.repeat(70));
  
  // Save report
  const reportPath = path.join(BASE_DIR, 'collection-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\nReport saved: ${reportPath}\n`);
  
  return report;
}

/**
 * Generate download instructions
 */
function generateDownloadInstructions() {
  const instructionsPath = path.join(BASE_DIR, 'DOWNLOAD_GUIDE.md');
  
  let content = `# Reference Materials Download Guide

This guide helps you find and download public domain reference materials for your offline knowledge base.

## 📋 Quick Start

1. Click the search URLs below to find materials on Archive.org
2. Download PDFs to the appropriate category folder
3. Run \`node scripts/curate-reference-sources.js\` to check progress
4. When complete, process with \`node scripts/process-reference-pdfs.js\`

## 🎯 Collection Goals

`;
  
  for (const [category, info] of Object.entries(SOURCE_GUIDE)) {
    content += `\n### ${category.toUpperCase()} (Target: ${info.targetCount} documents)\n`;
    content += `**Priority:** ${info.priority.toUpperCase()}\n`;
    content += `**Description:** ${info.description}\n\n`;
    content += `**Sources:**\n`;
    
    for (const source of info.sources) {
      content += `\n#### ${source.title}\n`;
      content += `- **Where:** ${source.where}\n`;
      content += `- **Search:** [${source.searchUrl}](${source.searchUrl})\n`;
      if (source.directUrl) {
        content += `- **Direct:** [${source.directUrl}](${source.directUrl})\n`;
      }
      content += `- **Notes:** ${source.notes}\n`;
    }
    
    content += `\n**Save to:** \`reference-downloads/${category}/\`\n`;
    content += `\n---\n`;
  }
  
  content += `\n## 💡 Tips for Finding Materials

### Archive.org Search Tips
- Use specific search terms (manual numbers, exact titles)
- Filter by Media Type: "Texts"
- Filter by License: "Public Domain" or "Creative Commons"
- Check multiple results - different scans may be better quality
- Prefer smaller file sizes for mobile use (under 50MB each)

### Verified Free Sources
1. **Military Manuals**: Archive.org (U.S. government works are public domain)
2. **USDA Publications**: Free from .gov and .edu sites
3. **Hesperian Health Guides**: Free healthcare manuals
4. **Project Gutenberg**: Pre-1928 books (public domain)
5. **NASA Documents**: Public domain technical reports

### Legal Compliance
✅ **Legal to download and use:**
- U.S. government publications
- Pre-1928 books (public domain in U.S.)
- Creative Commons licensed works
- Works explicitly marked "Public Domain"

⚠️ **Verify licenses:**
- Post-1928 books (check copyright status)
- Modern technical manuals (may be copyrighted)
- Commercial publications

## 📊 Tracking Progress

Run this command to see your collection status:
\`\`\`bash
node scripts/curate-reference-sources.js
\`\`\`

## 🚀 Next Steps

Once you've collected your materials:

1. **Validate Collection:**
   \`\`\`bash
   node scripts/curate-reference-sources.js
   \`\`\`

2. **Process for RAG:**
   \`\`\`bash
   node scripts/process-reference-pdfs.js
   \`\`\`

3. **Generate Embeddings:**
   (Use your preferred embedding model)

4. **Add to Mobile App:**
   Import processed documents into your SQLite database

## 📞 Need Help?

- Check Archive.org's help pages
- Verify licenses before downloading
- Start with high-priority categories
- Aim for quality over quantity
`;
  
  fs.writeFileSync(instructionsPath, content);
  console.log(`\n📖 Download guide created: ${instructionsPath}\n`);
}

/**
 * Download the two verified free sources
 */
async function downloadVerifiedSources() {
  console.log('\n🔽 Downloading verified free sources...\n');
  
  const https = require('https');
  const verifiedSources = [
    {
      url: 'https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2020_web.pdf',
      dest: path.join(BASE_DIR, 'medical', 'Where_There_Is_No_Doctor.pdf'),
      name: 'Where There Is No Doctor'
    },
    {
      url: 'https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2012_web.pdf',
      dest: path.join(BASE_DIR, 'medical', 'Where_There_Is_No_Dentist.pdf'),
      name: 'Where There Is No Dentist'
    }
  ];
  
  for (const source of verifiedSources) {
    if (fs.existsSync(source.dest)) {
      console.log(`⏭️  Already exists: ${source.name}`);
      continue;
    }
    
    console.log(`📥 Downloading: ${source.name}...`);
    
    try {
      const file = fs.createWriteStream(source.dest);
      
      await new Promise((resolve, reject) => {
        https.get(source.url, (response) => {
          if (response.statusCode === 200) {
            response.pipe(file);
            file.on('finish', () => {
              file.close();
              console.log(`✅ Downloaded: ${source.name}`);
              resolve();
            });
          } else {
            reject(new Error(`HTTP ${response.statusCode}`));
          }
        }).on('error', reject);
      });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.log(`❌ Failed: ${source.name} - ${error.message}`);
      console.log(`   You can download manually from: ${source.url}`);
    }
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('📚 Reference Materials Curator\n');
  
  // Ensure base directory exists
  if (!fs.existsSync(BASE_DIR)) {
    fs.mkdirSync(BASE_DIR, { recursive: true});
  }
  
  // Create category directories
  for (const category of Object.keys(SOURCE_GUIDE)) {
    const dir = path.join(BASE_DIR, category);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  
  // Download verified free sources
  await downloadVerifiedSources();
  
  // Generate report
  const report = generateCollectionReport();
  
  // Generate instructions
  generateDownloadInstructions();
  
  // Provide guidance
  console.log('📖 Next Steps:\n');
  console.log(`1. Open: reference-downloads/DOWNLOAD_GUIDE.md`);
  console.log(`2. Follow the links to find and download materials`);
  console.log(`3. Save PDFs to the appropriate category folders`);
  console.log(`4. Run this script again to check progress\n`);
  
  if (report.totalFiles === 0) {
    console.log('💡 Tip: Start with the "medical" and "survival" categories (critical priority)\n');
  } else {
    console.log(`✅ You have ${report.totalFiles} documents so far. Keep going!\n`);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { SOURCE_GUIDE, generateCollectionReport };





