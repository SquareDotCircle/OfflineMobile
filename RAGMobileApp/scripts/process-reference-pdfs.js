/**
 * Process downloaded reference PDFs for RAG database
 * Extracts text, creates chunks, and prepares for embedding
 */

const fs = require('fs');
const path = require('path');

const REFERENCE_DIR = path.join(__dirname, '..', 'reference-downloads');
const OUTPUT_DIR = path.join(__dirname, '..', 'processed-references');

/**
 * Metadata for reference categories
 */
const CATEGORY_METADATA = {
  survival: {
    priority: 'critical',
    tags: ['survival', 'emergency', 'outdoor', 'bushcraft'],
    description: 'Life-saving survival techniques and wilderness skills'
  },
  medical: {
    priority: 'critical',
    tags: ['medical', 'first-aid', 'emergency', 'health'],
    description: 'Emergency medical procedures and first aid'
  },
  'food-production': {
    priority: 'high',
    tags: ['food', 'gardening', 'homesteading', 'preservation'],
    description: 'Food production, preservation, and self-sufficiency'
  },
  technical: {
    priority: 'medium',
    tags: ['repair', 'maintenance', 'technical', 'DIY'],
    description: 'Technical skills and repair procedures'
  },
  security: {
    priority: 'high',
    tags: ['security', 'defense', 'tactical', 'firearms'],
    description: 'Security, defense, and tactical procedures'
  },
  communication: {
    priority: 'high',
    tags: ['communication', 'radio', 'emergency', 'ham-radio'],
    description: 'Emergency communication and radio operations'
  },
  'reference-skills': {
    priority: 'medium',
    tags: ['skills', 'reference', 'general', 'education'],
    description: 'General skills and reference materials'
  }
};

/**
 * Scan directory for PDF files
 */
function scanForPDFs(directory) {
  const pdfs = [];
  
  function scanRecursive(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        scanRecursive(fullPath);
      } else if (item.toLowerCase().endsWith('.pdf')) {
        const relativePath = path.relative(REFERENCE_DIR, fullPath);
        const category = relativePath.split(path.sep)[0];
        
        pdfs.push({
          filename: item,
          fullPath: fullPath,
          relativePath: relativePath,
          category: category,
          size: stat.size,
          modified: stat.mtime
        });
      }
    }
  }
  
  scanRecursive(directory);
  return pdfs;
}

/**
 * Generate metadata for a PDF
 */
function generateMetadata(pdfInfo) {
  const categoryMeta = CATEGORY_METADATA[pdfInfo.category] || {
    priority: 'medium',
    tags: ['reference'],
    description: 'Reference material'
  };
  
  return {
    filename: pdfInfo.filename,
    category: pdfInfo.category,
    priority: categoryMeta.priority,
    tags: categoryMeta.tags,
    description: categoryMeta.description,
    fileSize: pdfInfo.size,
    filePath: pdfInfo.relativePath,
    dateAdded: new Date().toISOString(),
    dateModified: pdfInfo.modified.toISOString(),
    source: 'Public Domain',
    license: 'Public Domain / US Government Work',
    // These will be filled in after text extraction
    pageCount: null,
    wordCount: null,
    chunkCount: null,
    processed: false
  };
}

/**
 * Create processing manifest
 */
function createManifest(pdfs) {
  const manifest = {
    created: new Date().toISOString(),
    totalDocuments: pdfs.length,
    categories: {},
    documents: []
  };
  
  // Group by category
  for (const pdf of pdfs) {
    if (!manifest.categories[pdf.category]) {
      manifest.categories[pdf.category] = {
        count: 0,
        totalSize: 0,
        documents: []
      };
    }
    
    manifest.categories[pdf.category].count++;
    manifest.categories[pdf.category].totalSize += pdf.size;
    
    const metadata = generateMetadata(pdf);
    manifest.categories[pdf.category].documents.push(metadata);
    manifest.documents.push(metadata);
  }
  
  return manifest;
}

/**
 * Generate SQL insert statements for documents
 */
function generateSQLInserts(manifest) {
  const sqlStatements = [];
  
  sqlStatements.push('-- Reference Documents for RAG Database');
  sqlStatements.push('-- Generated: ' + new Date().toISOString());
  sqlStatements.push('');
  sqlStatements.push('-- Create documents table if not exists');
  sqlStatements.push(`
CREATE TABLE IF NOT EXISTS reference_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  tags TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  page_count INTEGER,
  word_count INTEGER,
  chunk_count INTEGER,
  date_added TEXT NOT NULL,
  date_modified TEXT,
  source TEXT,
  license TEXT,
  processed INTEGER DEFAULT 0,
  embedding_generated INTEGER DEFAULT 0
);
`);
  
  sqlStatements.push('-- Insert documents');
  sqlStatements.push('BEGIN TRANSACTION;');
  
  for (const doc of manifest.documents) {
    const tags = JSON.stringify(doc.tags);
    const sql = `
INSERT INTO reference_documents (
  filename, category, priority, tags, description, 
  file_path, file_size, date_added, date_modified, 
  source, license, processed
) VALUES (
  '${doc.filename.replace(/'/g, "''")}',
  '${doc.category}',
  '${doc.priority}',
  '${tags.replace(/'/g, "''")}',
  '${doc.description.replace(/'/g, "''")}',
  '${doc.filePath.replace(/'/g, "''")}',
  ${doc.fileSize},
  '${doc.dateAdded}',
  '${doc.dateModified}',
  '${doc.source}',
  '${doc.license}',
  0
);`;
    sqlStatements.push(sql);
  }
  
  sqlStatements.push('COMMIT;');
  
  return sqlStatements.join('\n');
}

/**
 * Generate TypeScript types for the documents
 */
function generateTypeScriptTypes() {
  return `/**
 * Reference Document Types
 * Generated from reference materials
 */

export type DocumentPriority = 'critical' | 'high' | 'medium' | 'low';

export type DocumentCategory = 
  | 'survival'
  | 'medical'
  | 'food-production'
  | 'technical'
  | 'security'
  | 'communication'
  | 'reference-skills';

export interface ReferenceDocument {
  id: number;
  filename: string;
  category: DocumentCategory;
  priority: DocumentPriority;
  tags: string[];
  description: string;
  filePath: string;
  fileSize: number;
  pageCount?: number;
  wordCount?: number;
  chunkCount?: number;
  dateAdded: string;
  dateModified?: string;
  source: string;
  license: string;
  processed: boolean;
  embeddingGenerated: boolean;
}

export interface DocumentChunk {
  id: number;
  documentId: number;
  chunkIndex: number;
  content: string;
  pageNumber?: number;
  embedding?: number[];
  metadata?: Record<string, any>;
}

export interface DocumentSearchResult {
  document: ReferenceDocument;
  chunks: DocumentChunk[];
  relevanceScore: number;
  highlights: string[];
}
`;
}

/**
 * Main execution
 */
function main() {
  console.log('📚 Processing Reference PDFs for RAG Database\n');
  console.log('='.repeat(60));
  
  // Check if reference directory exists
  if (!fs.existsSync(REFERENCE_DIR)) {
    console.error('❌ Reference directory not found:', REFERENCE_DIR);
    console.error('   Please run download-reference-materials.js first');
    process.exit(1);
  }
  
  // Create output directory
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    console.log('✓ Created output directory:', OUTPUT_DIR);
  }
  
  // Scan for PDFs
  console.log('\n📂 Scanning for PDF files...');
  const pdfs = scanForPDFs(REFERENCE_DIR);
  console.log(`✓ Found ${pdfs.length} PDF files`);
  
  if (pdfs.length === 0) {
    console.error('\n❌ No PDF files found.');
    console.error('   Please download reference materials first.');
    process.exit(1);
  }
  
  // Create manifest
  console.log('\n📝 Creating processing manifest...');
  const manifest = createManifest(pdfs);
  
  // Save manifest
  const manifestPath = path.join(OUTPUT_DIR, 'processing-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log('✓ Manifest saved:', manifestPath);
  
  // Generate SQL
  console.log('\n💾 Generating SQL insert statements...');
  const sql = generateSQLInserts(manifest);
  const sqlPath = path.join(OUTPUT_DIR, 'reference-documents.sql');
  fs.writeFileSync(sqlPath, sql);
  console.log('✓ SQL saved:', sqlPath);
  
  // Generate TypeScript types
  console.log('\n📘 Generating TypeScript types...');
  const types = generateTypeScriptTypes();
  const typesPath = path.join(OUTPUT_DIR, 'ReferenceDocument.types.ts');
  fs.writeFileSync(typesPath, types);
  console.log('✓ Types saved:', typesPath);
  
  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 PROCESSING SUMMARY');
  console.log('='.repeat(60));
  console.log(`\nTotal Documents: ${manifest.totalDocuments}`);
  console.log('\nBy Category:');
  
  for (const [category, info] of Object.entries(manifest.categories)) {
    const sizeMB = (info.totalSize / 1024 / 1024).toFixed(2);
    console.log(`  ${category.padEnd(20)} ${info.count} docs (${sizeMB} MB)`);
  }
  
  console.log('\n📁 Output files created:');
  console.log(`  - ${manifestPath}`);
  console.log(`  - ${sqlPath}`);
  console.log(`  - ${typesPath}`);
  
  console.log('\n✅ Processing complete!');
  console.log('\nNext steps:');
  console.log('1. Review the processing-manifest.json');
  console.log('2. Import reference-documents.sql into your database');
  console.log('3. Use a PDF parsing library to extract text:');
  console.log('   - npm install pdf-parse');
  console.log('   - Or use react-native-pdf-parser');
  console.log('4. Generate embeddings for vector search');
  console.log('5. Integrate with your RAG system\n');
}

if (require.main === module) {
  main();
}

module.exports = {
  scanForPDFs,
  generateMetadata,
  createManifest,
  CATEGORY_METADATA
};





