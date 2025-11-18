/**
 * Parse Appropedia MediaWiki XML Dump for Mobile RAG App
 * 
 * Appropedia is a wiki for collaborative solutions in sustainability,
 * appropriate technology, and international development.
 * 
 * This parser:
 * - Streams through compressed XML (memory efficient)
 * - Extracts main articles (skips talk pages, redirects, etc.)
 * - Converts wikitext to plain text
 * - Filters for survival/preparedness relevant content
 * - Chunks for RAG integration
 * - Outputs mobile-friendly format
 * 
 * License: Appropedia content is CC BY-SA 4.0
 * https://www.appropedia.org/Appropedia:Copyrights
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Transform } = require('stream');
const xml2js = require('xml2js');

const INPUT_FILE = path.join(__dirname, '..', '..', 'Critical Priority', 'current-text.xml.gz');
const OUTPUT_DIR = path.join(__dirname, '..', 'reference-downloads', 'appropedia');
const STATS_FILE = path.join(OUTPUT_DIR, 'processing-stats.json');

/**
 * Categories relevant to survival, preparedness, and self-sufficiency
 */
const RELEVANT_CATEGORIES = [
  // Food & Agriculture
  'food', 'agriculture', 'garden', 'farming', 'permaculture', 'aquaponics',
  'hydroponics', 'composting', 'seed', 'livestock', 'chicken', 'rabbit',
  'preservation', 'canning', 'ferment', 'drying', 'storage',
  
  // Water
  'water', 'purification', 'filtration', 'well', 'rainwater', 'irrigation',
  'greywater', 'sanitation', 'sewage',
  
  // Energy
  'solar', 'wind', 'energy', 'power', 'electricity', 'battery', 'generator',
  'biogas', 'biomass', 'renewable', 'off-grid', 'micro-hydro',
  
  // Shelter & Construction
  'shelter', 'building', 'construction', 'earthbag', 'cob', 'straw bale',
  'natural building', 'insulation', 'heating', 'cooling', 'ventilation',
  
  // Medical & Health
  'medical', 'health', 'medicine', 'herbal', 'first aid', 'hygiene',
  'sanitation', 'disease', 'treatment',
  
  // Tools & Skills
  'tool', 'repair', 'maintenance', 'blacksmith', 'welding', 'carpentry',
  'metalwork', 'workshop', 'diy',
  
  // Survival & Emergency
  'survival', 'emergency', 'disaster', 'preparedness', 'resilience',
  'self-sufficiency', 'sustainable', 'appropriate technology',
  
  // Communication
  'radio', 'communication', 'internet', 'mesh network',
  
  // Education
  'education', 'learning', 'training', 'skill',
  
  // Cooking
  'cooking', 'stove', 'rocket stove', 'oven', 'food preparation'
];

/**
 * Processing statistics
 */
const stats = {
  totalPages: 0,
  processedPages: 0,
  relevantPages: 0,
  skippedRedirects: 0,
  skippedNonMain: 0,
  skippedTooShort: 0,
  totalBytes: 0,
  categories: {},
  startTime: Date.now(),
  endTime: null
};

/**
 * Simple wikitext to plain text converter
 * (Simplified - for production, consider using a proper parser)
 */
function wikitextToPlainText(wikitext) {
  if (!wikitext) return '';
  
  let text = wikitext;
  
  // Remove HTML comments
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  
  // Remove templates (basic - nested templates are complex)
  text = text.replace(/\{\{[^}]*\}\}/g, '');
  
  // Remove file/image links
  text = text.replace(/\[\[File:.*?\]\]/gi, '');
  text = text.replace(/\[\[Image:.*?\]\]/gi, '');
  
  // Convert wiki links [[Link|Text]] to Text
  text = text.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
  // Convert wiki links [[Link]] to Link
  text = text.replace(/\[\[([^\]]+)\]\]/g, '$1');
  
  // Remove external links markup
  text = text.replace(/\[http[s]?:\/\/[^\s\]]+\s([^\]]+)\]/g, '$1');
  text = text.replace(/\[http[s]?:\/\/[^\s\]]+\]/g, '');
  
  // Remove category tags
  text = text.replace(/\[\[Category:.*?\]\]/gi, '');
  
  // Remove wiki formatting
  text = text.replace(/'{2,5}/g, ''); // Bold, italic
  text = text.replace(/^[=]+\s*(.*?)\s*[=]+$/gm, '$1'); // Headers
  text = text.replace(/^[*#:;]+\s*/gm, ''); // Lists
  text = text.replace(/^\s*\|.*$/gm, ''); // Table rows (basic)
  text = text.replace(/^\s*!.*$/gm, ''); // Table headers
  text = text.replace(/\{\|[\s\S]*?\|\}/g, ''); // Tables (basic)
  
  // Remove &lt;ref&gt; tags
  text = text.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  text = text.replace(/<ref[^>]*\/>/gi, '');
  
  // Remove other common tags
  text = text.replace(/<\/?[^>]+(>|$)/g, '');
  
  // Clean up whitespace
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.replace(/[ \t]+/g, ' ');
  text = text.trim();
  
  return text;
}

/**
 * Check if article is relevant to survival/preparedness
 */
function isRelevant(title, text) {
  const combined = (title + ' ' + text).toLowerCase();
  
  // Check if it contains any relevant keywords
  const matches = RELEVANT_CATEGORIES.filter(keyword => 
    combined.includes(keyword.toLowerCase())
  );
  
  return matches.length >= 2; // At least 2 keyword matches
}

/**
 * Chunk text for RAG processing
 */
function chunkText(text, maxChunkSize = 1000) {
  const chunks = [];
  const paragraphs = text.split('\n\n');
  
  let currentChunk = '';
  
  for (const para of paragraphs) {
    if ((currentChunk + para).length > maxChunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = para;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + para;
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

/**
 * Process a single page
 */
function processPage(page) {
  stats.totalPages++;
  
  const title = page.title?.[0] || '';
  const ns = parseInt(page.ns?.[0] || '0');
  const pageId = parseInt(page.id?.[0] || '0');
  
  // Skip non-main namespace (talk pages, user pages, etc.)
  if (ns !== 0) {
    stats.skippedNonMain++;
    return null;
  }
  
  // Skip redirects
  if (page.redirect) {
    stats.skippedRedirects++;
    return null;
  }
  
  // Get page text
  const revision = page.revision?.[0];
  const wikitext = revision?.text?.[0]?._ || revision?.text?.[0] || '';
  
  // Skip if redirect in text
  if (wikitext.toLowerCase().startsWith('#redirect')) {
    stats.skippedRedirects++;
    return null;
  }
  
  // Convert to plain text
  const plainText = wikitextToPlainText(wikitext);
  
  // Skip if too short
  if (plainText.length < 200) {
    stats.skippedTooShort++;
    return null;
  }
  
  // Check relevance
  if (!isRelevant(title, plainText)) {
    return null;
  }
  
  stats.relevantPages++;
  stats.processedPages++;
  stats.totalBytes += plainText.length;
  
  // Chunk the text
  const chunks = chunkText(plainText);
  
  return {
    id: pageId,
    title: title,
    text: plainText,
    chunks: chunks,
    chunkCount: chunks.length,
    wordCount: plainText.split(/\s+/).length,
    source: 'Appropedia',
    license: 'CC BY-SA 4.0',
    url: `https://www.appropedia.org/${encodeURIComponent(title.replace(/ /g, '_'))}`,
    timestamp: revision?.timestamp?.[0] || null
  };
}

/**
 * Stream-based XML parser
 */
class PageExtractor extends Transform {
  constructor(options = {}) {
    super({ ...options, objectMode: true });
    this.buffer = '';
    this.inPage = false;
    this.pageBuffer = '';
  }
  
  _transform(chunk, encoding, callback) {
    this.buffer += chunk.toString();
    
    // Extract complete <page>...</page> blocks
    let pageStart;
    while ((pageStart = this.buffer.indexOf('<page>')) !== -1) {
      const pageEnd = this.buffer.indexOf('</page>', pageStart);
      
      if (pageEnd === -1) {
        // Incomplete page, wait for more data
        break;
      }
      
      // Extract page XML
      const pageXml = this.buffer.substring(pageStart, pageEnd + 7);
      this.buffer = this.buffer.substring(pageEnd + 7);
      
      // Parse page XML
      xml2js.parseString(pageXml, { trim: true }, (err, result) => {
        if (!err && result.page) {
          const processed = processPage(result.page);
          if (processed) {
            this.push(processed);
          }
        }
      });
      
      // Progress indicator
      if (stats.totalPages % 1000 === 0) {
        console.log(`Processed ${stats.totalPages} pages, ${stats.relevantPages} relevant...`);
      }
    }
    
    callback();
  }
  
  _flush(callback) {
    callback();
  }
}

/**
 * Main parsing function
 */
async function parseAppropredia() {
  console.log('\n' + '='.repeat(70));
  console.log('📚 PARSING APPROPEDIA DUMP FOR MOBILE RAG APP');
  console.log('='.repeat(70));
  console.log(`\nInput: ${INPUT_FILE}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);
  
  // Create output directory
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  
  // Prepare output files
  const articlesFile = path.join(OUTPUT_DIR, 'appropedia-articles.jsonl');
  const chunksFile = path.join(OUTPUT_DIR, 'appropedia-chunks.jsonl');
  const articlesStream = fs.createWriteStream(articlesFile);
  const chunksStream = fs.createWriteStream(chunksFile);
  
  return new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(INPUT_FILE);
    const gunzipStream = zlib.createGunzip();
    const pageExtractor = new PageExtractor();
    
    let articleIndex = 0;
    
    pageExtractor.on('data', (article) => {
      articleIndex++;
      
      // Write article metadata
      articlesStream.write(JSON.stringify({
        index: articleIndex,
        id: article.id,
        title: article.title,
        url: article.url,
        wordCount: article.wordCount,
        chunkCount: article.chunkCount,
        source: article.source,
        license: article.license,
        timestamp: article.timestamp
      }) + '\n');
      
      // Write chunks
      article.chunks.forEach((chunk, chunkIndex) => {
        chunksStream.write(JSON.stringify({
          articleIndex: articleIndex,
          articleId: article.id,
          articleTitle: article.title,
          chunkIndex: chunkIndex,
          chunkCount: article.chunkCount,
          content: chunk,
          source: article.source,
          license: article.license,
          url: article.url
        }) + '\n');
      });
    });
    
    pageExtractor.on('end', () => {
      articlesStream.end();
      chunksStream.end();
      
      stats.endTime = Date.now();
      const duration = ((stats.endTime - stats.startTime) / 1000 / 60).toFixed(2);
      
      console.log('\n' + '='.repeat(70));
      console.log('✅ PARSING COMPLETE');
      console.log('='.repeat(70));
      console.log(`\nTotal pages in dump: ${stats.totalPages}`);
      console.log(`Relevant articles extracted: ${stats.relevantPages}`);
      console.log(`Skipped (redirects): ${stats.skippedRedirects}`);
      console.log(`Skipped (non-main namespace): ${stats.skippedNonMain}`);
      console.log(`Skipped (too short): ${stats.skippedTooShort}`);
      console.log(`\nTotal content: ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB`);
      console.log(`Processing time: ${duration} minutes`);
      console.log(`\nFiles created:`);
      console.log(`  - ${articlesFile}`);
      console.log(`  - ${chunksFile}`);
      
      // Save stats
      fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
      console.log(`  - ${STATS_FILE}\n`);
      
      console.log('📱 NEXT STEPS:');
      console.log('1. Review the extracted articles');
      console.log('2. Import chunks into your WatermelonDB');
      console.log('3. Generate embeddings for vector search');
      console.log('4. Add attribution: "Content from Appropedia (CC BY-SA 4.0)"\n');
      
      resolve();
    });
    
    pageExtractor.on('error', reject);
    
    fileStream
      .pipe(gunzipStream)
      .pipe(pageExtractor);
  });
}

/**
 * Quick stats function (no parsing, just counts)
 */
async function quickStats() {
  console.log('\n📊 Quick analysis of Appropedia dump...\n');
  
  const fileStream = fs.createReadStream(INPUT_FILE);
  const gunzipStream = zlib.createGunzip();
  
  let totalPages = 0;
  let redirects = 0;
  let mainNamespace = 0;
  
  return new Promise((resolve) => {
    let buffer = '';
    
    gunzipStream.on('data', (chunk) => {
      buffer += chunk.toString();
      
      // Count pages
      const pageMatches = buffer.match(/<page>/g);
      if (pageMatches) totalPages += pageMatches.length;
      
      const redirectMatches = buffer.match(/<redirect/g);
      if (redirectMatches) redirects += redirectMatches.length;
      
      const nsMatches = buffer.match(/<ns>0<\/ns>/g);
      if (nsMatches) mainNamespace += nsMatches.length;
      
      // Keep last 10KB for partial matches
      buffer = buffer.slice(-10240);
      
      if (totalPages % 5000 === 0 && totalPages > 0) {
        console.log(`Scanned ${totalPages} pages...`);
      }
    });
    
    gunzipStream.on('end', () => {
      console.log('\n' + '='.repeat(50));
      console.log(`Total pages: ~${totalPages}`);
      console.log(`Main namespace articles: ~${mainNamespace}`);
      console.log(`Redirects: ~${redirects}`);
      console.log(`Estimated useful articles: ~${mainNamespace - redirects}`);
      console.log('='.repeat(50) + '\n');
      resolve();
    });
    
    fileStream.pipe(gunzipStream);
  });
}

/**
 * Check for required npm packages
 */
function checkDependencies() {
  try {
    require('xml2js');
    return true;
  } catch (e) {
    console.log('❌ Missing dependency: xml2js');
    console.log('\nInstall it with:');
    console.log('  npm install xml2js\n');
    return false;
  }
}

/**
 * Main
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (!fs.existsSync(INPUT_FILE)) {
    console.error('❌ Input file not found:', INPUT_FILE);
    console.error('\nExpected: Critical Priority/current-text.xml.gz');
    process.exit(1);
  }
  
  if (!checkDependencies()) {
    process.exit(1);
  }
  
  if (args.includes('--stats')) {
    await quickStats();
  } else {
    await parseAppropredia();
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { parseAppropredia, wikitextToPlainText, isRelevant };

