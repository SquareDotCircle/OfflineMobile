/**
 * Wikipedia Data Preprocessing Script
 * 
 * This script:
 * 1. Downloads a subset of Wikipedia articles (250k target, start with 10k for testing)
 * 2. Cleans and normalizes the text
 * 3. Generates embeddings using a lightweight model
 * 4. Builds BM25 index
 * 5. Creates SQLite database for bundling with the app
 * 
 * Requirements:
 * - Node.js 18+
 * - npm install @xenova/transformers better-sqlite3 wikipedia
 * 
 * Usage:
 * node scripts/prepare-wikipedia-data.js --count 10000
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

// Configuration
const CONFIG = {
  articleCount: parseInt(process.argv[3]) || 10000, // Default to 10k for testing
  embeddingModel: 'Xenova/all-MiniLM-L6-v2', // 384-dimensional embeddings
  outputDir: path.join(__dirname, '../android/app/src/main/assets'),
  dbFileName: 'wikipedia.db',
  minArticleLength: 200, // Minimum character length
  maxArticleLength: 5000, // Maximum character length (truncate longer ones)
};

console.log(`
========================================
Wikipedia Data Preprocessing
========================================
Target articles: ${CONFIG.articleCount}
Embedding model: ${CONFIG.embeddingModel}
Output: ${path.join(CONFIG.outputDir, CONFIG.dbFileName)}
========================================
`);

/**
 * Clean and normalize Wikipedia text
 */
function cleanText(text) {
  return text
    .replace(/\{\{.*?\}\}/g, '') // Remove template tags
    .replace(/\[\[.*?\|/g, '') // Remove link prefixes
    .replace(/\]\]/g, '') // Remove link suffixes
    .replace(/<.*?>/g, '') // Remove HTML tags
    .replace(/&[a-z]+;/gi, ' ') // Remove HTML entities
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Tokenize text for BM25 indexing
 */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 0);
}

/**
 * Calculate document frequency for BM25
 */
function calculateDocumentFrequencies(documents) {
  const df = new Map();
  
  documents.forEach(doc => {
    const uniqueTerms = new Set(tokenize(doc.content));
    uniqueTerms.forEach(term => {
      df.set(term, (df.get(term) || 0) + 1);
    });
  });
  
  return df;
}

/**
 * Create and initialize the database
 */
function initializeDatabase(dbPath) {
  console.log('\n[1/6] Initializing database...');
  
  // Create directory if it doesn't exist
  fs.mkdirSync(path.dirname(dbPath), {recursive: true});
  
  // Delete existing database if it exists
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }
  
  const db = new Database(dbPath);
  
  // Create tables
  db.exec(`
    CREATE TABLE articles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      word_count INTEGER NOT NULL
    );
    
    CREATE TABLE embeddings (
      article_id TEXT PRIMARY KEY,
      embedding BLOB NOT NULL,
      FOREIGN KEY (article_id) REFERENCES articles(id)
    );
    
    CREATE TABLE bm25_index (
      term TEXT PRIMARY KEY,
      document_frequencies TEXT NOT NULL
    );
    
    CREATE TABLE metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    
    CREATE INDEX idx_articles_title ON articles(title);
  `);
  
  console.log('✓ Database initialized');
  return db;
}

/**
 * Fetch Wikipedia articles
 * For now, we'll use a mock dataset. In production, you would:
 * 1. Download Wikipedia dumps from https://dumps.wikimedia.org/
 * 2. Parse the XML dump
 * 3. Extract article titles and content
 */
async function fetchArticles(count) {
  console.log(`\n[2/6] Fetching ${count} Wikipedia articles...`);
  console.log('Note: Using mock data for demonstration. In production, download Wikipedia dumps.');
  
  // Sample topics to generate mock articles
  const topics = [
    'Artificial Intelligence', 'Machine Learning', 'Neural Networks', 'Deep Learning',
    'Natural Language Processing', 'Computer Vision', 'Robotics', 'Quantum Computing',
    'Cryptography', 'Blockchain', 'Cloud Computing', 'Internet of Things',
    'Cybersecurity', 'Data Science', 'Big Data', 'Database Management',
    'Software Engineering', 'Web Development', 'Mobile Development', 'DevOps',
    'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Astronomy',
    'Geography', 'History', 'Philosophy', 'Psychology', 'Sociology',
    'Economics', 'Politics', 'Literature', 'Art', 'Music',
    'Film', 'Theater', 'Dance', 'Architecture', 'Sculpture',
    'Painting', 'Photography', 'Design', 'Fashion', 'Cuisine',
    'Sports', 'Football', 'Basketball', 'Baseball', 'Tennis',
  ];
  
  const articles = [];
  const articlesPerTopic = Math.ceil(count / topics.length);
  
  for (let i = 0; i < topics.length && articles.length < count; i++) {
    const topic = topics[i];
    
    for (let j = 0; j < articlesPerTopic && articles.length < count; j++) {
      const variation = j === 0 ? '' : ` (Part ${j + 1})`;
      const content = generateMockArticleContent(topic, j);
      
      if (content.length >= CONFIG.minArticleLength) {
        articles.push({
          id: `article_${articles.length + 1}`,
          title: `${topic}${variation}`,
          content: cleanText(content),
        });
      }
    }
  }
  
  console.log(`✓ Fetched ${articles.length} articles`);
  return articles;
}

/**
 * Generate mock article content
 */
function generateMockArticleContent(topic, variation) {
  const sections = [
    `${topic} is a significant field of study and research. `,
    `The history of ${topic} dates back several decades, with numerous contributions from researchers worldwide. `,
    `Key concepts in ${topic} include various methodologies and approaches that have been developed over time. `,
    `Modern applications of ${topic} can be found in many industries including technology, healthcare, and education. `,
    `Research in ${topic} continues to evolve, with new discoveries and innovations emerging regularly. `,
    `The impact of ${topic} on society has been profound, influencing how we work, learn, and interact. `,
    `Future developments in ${topic} promise to bring even more transformative changes to our daily lives. `,
    `Experts in ${topic} come from diverse backgrounds, bringing unique perspectives to the field. `,
    `Educational programs focusing on ${topic} have become increasingly popular at universities worldwide. `,
    `The interdisciplinary nature of ${topic} means it often intersects with other fields of study. `,
  ];
  
  // Randomize content based on variation
  const seed = variation;
  const selectedSections = sections.slice(seed % 3, (seed % 3) + 5);
  
  return selectedSections.join('') + `This article provides an overview of ${topic} and its various aspects. ${Math.random() < 0.5 ? `Additional research into ${topic} reveals fascinating insights.` : `Continued study of ${topic} is essential for advancement.`}`;
}

/**
 * Generate embeddings for articles
 * Note: This requires @xenova/transformers package
 */
async function generateEmbeddings(articles) {
  console.log('\n[3/6] Generating embeddings...');
  console.log('This may take a while...');
  
  try {
    const {pipeline} = require('@xenova/transformers');
    const embedder = await pipeline('feature-extraction', CONFIG.embeddingModel);
    
    const embeddings = [];
    
    for (let i = 0; i < articles.length; i++) {
      if (i % 100 === 0) {
        console.log(`  Progress: ${i}/${articles.length}`);
      }
      
      const article = articles[i];
      const text = `${article.title}. ${article.content}`.substring(0, 512); // Truncate for model
      
      const output = await embedder(text, {pooling: 'mean', normalize: true});
      const embedding = Array.from(output.data);
      
      embeddings.push({
        articleId: article.id,
        embedding: new Float32Array(embedding),
      });
    }
    
    console.log(`✓ Generated ${embeddings.length} embeddings`);
    return embeddings;
    
  } catch (error) {
    console.error('Error generating embeddings:', error.message);
    console.log('\n⚠️  Embeddings generation failed. You need to install @xenova/transformers:');
    console.log('   npm install @xenova/transformers\n');
    console.log('Continuing without embeddings (BM25 only mode)...\n');
    return [];
  }
}

/**
 * Build BM25 index
 */
function buildBM25Index(articles) {
  console.log('\n[4/6] Building BM25 index...');
  
  const documentFrequencies = calculateDocumentFrequencies(articles);
  
  // Convert to storable format
  const bm25Index = new Map();
  documentFrequencies.forEach((df, term) => {
    bm25Index.set(term, df);
  });
  
  console.log(`✓ Indexed ${bm25Index.size} unique terms`);
  return bm25Index;
}

/**
 * Save data to database
 */
function saveToDatabase(db, articles, embeddings, bm25Index) {
  console.log('\n[5/6] Saving to database...');
  
  const insertArticle = db.prepare(`
    INSERT INTO articles (id, title, content, word_count) 
    VALUES (?, ?, ?, ?)
  `);
  
  const insertEmbedding = db.prepare(`
    INSERT INTO embeddings (article_id, embedding) 
    VALUES (?, ?)
  `);
  
  const insertBM25 = db.prepare(`
    INSERT INTO bm25_index (term, document_frequencies) 
    VALUES (?, ?)
  `);
  
  const insertMetadata = db.prepare(`
    INSERT INTO metadata (key, value) 
    VALUES (?, ?)
  `);
  
  db.prepare('BEGIN').run();
  
  try {
    // Save articles
    articles.forEach(article => {
      const wordCount = tokenize(article.content).length;
      insertArticle.run(article.id, article.title, article.content, wordCount);
    });
    
    // Save embeddings
    embeddings.forEach(emb => {
      const buffer = Buffer.from(emb.embedding.buffer);
      insertEmbedding.run(emb.articleId, buffer);
    });
    
    // Save BM25 index
    bm25Index.forEach((df, term) => {
      insertBM25.run(term, df.toString());
    });
    
    // Save metadata
    insertMetadata.run('total_articles', articles.length.toString());
    insertMetadata.run('embedding_model', CONFIG.embeddingModel);
    insertMetadata.run('embedding_dimensions', embeddings.length > 0 ? embeddings[0].embedding.length.toString() : '0');
    insertMetadata.run('created_at', new Date().toISOString());
    
    db.prepare('COMMIT').run();
    
    console.log(`✓ Saved ${articles.length} articles`);
    console.log(`✓ Saved ${embeddings.length} embeddings`);
    console.log(`✓ Saved ${bm25Index.size} BM25 terms`);
    
  } catch (error) {
    db.prepare('ROLLBACK').run();
    throw error;
  }
}

/**
 * Main execution
 */
async function main() {
  const dbPath = path.join(CONFIG.outputDir, CONFIG.dbFileName);
  
  try {
    // Step 1: Initialize database
    const db = initializeDatabase(dbPath);
    
    // Step 2: Fetch articles
    const articles = await fetchArticles(CONFIG.articleCount);
    
    // Step 3: Generate embeddings
    const embeddings = await generateEmbeddings(articles);
    
    // Step 4: Build BM25 index
    const bm25Index = buildBM25Index(articles);
    
    // Step 5: Save to database
    saveToDatabase(db, articles, embeddings, bm25Index);
    
    // Step 6: Finalize
    console.log('\n[6/6] Finalizing...');
    db.close();
    
    const stats = fs.statSync(dbPath);
    const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
    
    console.log('\n========================================');
    console.log('✓ Wikipedia data preparation complete!');
    console.log('========================================');
    console.log(`Database: ${dbPath}`);
    console.log(`Size: ${sizeInMB} MB`);
    console.log(`Articles: ${articles.length}`);
    console.log(`Embeddings: ${embeddings.length}`);
    console.log('\nThe database is ready to be bundled with your Android app.');
    console.log('========================================\n');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {main, cleanText, tokenize};

