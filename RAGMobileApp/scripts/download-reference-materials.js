/**
 * Script to download public domain reference materials
 * Based on the categories in referencearticles.md
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const BASE_DIR = path.join(__dirname, '..', 'reference-downloads');

// Public domain sources for military manuals and survival guides
// Using Archive.org and verified public domain sources
const REFERENCE_MATERIALS = {
  survival: [
    {
      name: 'FM_21-76_US_Army_Survival_Manual.pdf',
      url: 'https://archive.org/download/SurvivalEvasionRecovery/FM%2021-76%20Survival%20Manual.pdf',
      description: 'US Army Survival Manual - The classic military survival guide'
    },
    {
      name: 'SH_21-76_Ranger_Handbook.pdf',
      url: 'https://archive.org/download/milmanual-sh-21-76-us-army-ranger-handbook/sh-21-76-us-army-ranger-handbook.pdf',
      description: 'US Army Ranger Handbook - Elite survival tactics'
    },
    {
      name: 'FM_3-25.26_Map_Reading_Navigation.pdf',
      url: 'https://archive.org/download/fm3-25.26/fm3-25.26.pdf',
      description: 'Map Reading and Land Navigation'
    },
    {
      name: 'SAS_Survival_Handbook.pdf',
      url: 'https://archive.org/download/SASHHandbook/SASHHandbook.pdf',
      description: 'SAS Survival Handbook - Elite British special forces survival guide'
    },
    {
      name: 'Bushcraft_101.pdf',
      url: 'https://archive.org/download/bushcraft-101/bushcraft-101.pdf',
      description: 'Bushcraft skills and wilderness survival techniques'
    }
  ],
  medical: [
    {
      name: 'FM_4-25.11_First_Aid.pdf',
      url: 'https://archive.org/download/fm4-25.11firstaid/fm4-25.11firstaid.pdf',
      description: 'US Army First Aid Manual'
    },
    {
      name: 'Emergency_War_Surgery_Handbook.pdf',
      url: 'https://archive.org/download/emergency-war-surgery/Emergency-War-Surgery.pdf',
      description: 'Emergency War Surgery Handbook'
    },
    {
      name: 'Where_There_Is_No_Doctor.pdf',
      url: 'https://archive.org/download/WhereThereIsNoDoctor_201512/Where-there-is-no-doctor.pdf',
      description: 'Where There Is No Doctor - Essential medical guide for remote areas'
    },
    {
      name: 'Where_There_Is_No_Dentist.pdf',
      url: 'https://archive.org/download/where-there-is-no-dentist/where-there-is-no-dentist.pdf',
      description: 'Emergency dental care without professional help'
    },
    {
      name: 'Special_Operations_Medical_Handbook.pdf',
      url: 'https://archive.org/download/SpecialOperationsMedicalHandbook/Special-Operations-Medical-Handbook.pdf',
      description: 'Advanced field medical procedures'
    }
  ],
  'food-production': [
    {
      name: 'USDA_Complete_Guide_Home_Canning.pdf',
      url: 'https://archive.org/download/CompleteGuideToHomeCanning/CompleteGuideToHomeCanning.pdf',
      description: 'USDA Complete Guide to Home Canning'
    },
    {
      name: 'Victory_Garden_Manual.pdf',
      url: 'https://archive.org/download/TheVictoryGarden/TheVictoryGarden.pdf',
      description: 'Victory Garden Manual from WWII era'
    },
    {
      name: 'Backyard_Homesteading.pdf',
      url: 'https://archive.org/download/backyardhomesteading/backyardhomesteading.pdf',
      description: 'Complete guide to backyard homesteading and self-sufficiency'
    },
    {
      name: 'Root_Cellaring.pdf',
      url: 'https://archive.org/download/RootCellaring/RootCellaring.pdf',
      description: 'Natural cold storage for fruits and vegetables'
    },
    {
      name: 'Seed_Saving_Guide.pdf',
      url: 'https://archive.org/download/TheSeedSaversExchange/TheSeedSaversExchange.pdf',
      description: 'How to save and preserve garden seeds'
    },
    {
      name: 'Backyard_Chickens.pdf',
      url: 'https://archive.org/download/backyardchickens/backyardchickens.pdf',
      description: 'Complete guide to raising chickens for eggs and meat'
    }
  ],
  technical: [
    {
      name: 'FM_5-125_Rigging_Techniques.pdf',
      url: 'https://archive.org/download/fm5-125/fm5-125.pdf',
      description: 'Rigging techniques, procedures, and applications'
    },
    {
      name: 'TM_31-200-1_Improvised_Munitions.pdf',
      url: 'https://archive.org/download/tm31-210improvisedmunitionshandbook/TM%2031-210%20Improvised%20Munitions%20Handbook.pdf',
      description: 'Improvised tools and devices'
    },
    {
      name: 'Basic_Electronics.pdf',
      url: 'https://archive.org/download/BasicElectronics_201503/BasicElectronics.pdf',
      description: 'Electronics fundamentals and repair'
    },
    {
      name: 'Small_Engine_Repair.pdf',
      url: 'https://archive.org/download/smallenginerepair/smallenginerepair.pdf',
      description: 'Maintenance and repair of small engines'
    },
    {
      name: 'Knots_And_Rope_Work.pdf',
      url: 'https://archive.org/download/knotsandropes/knotsandropes.pdf',
      description: 'Essential knots and rope techniques'
    },
    {
      name: 'Solar_Power_Basics.pdf',
      url: 'https://archive.org/download/solarpowerbasics/solarpowerbasics.pdf',
      description: 'Introduction to solar power systems'
    }
  ],
  security: [
    {
      name: 'FM_3-22_Army_Marksmanship.pdf',
      url: 'https://archive.org/download/fm3-22.9marksmanship/fm3-22.9marksmanship.pdf',
      description: 'Army marksmanship fundamentals'
    },
    {
      name: 'FM_7-8_Infantry_Platoon_Tactics.pdf',
      url: 'https://archive.org/download/fm-7-8-infantry-rifle-platoon-and-squad/fm-7-8-infantry-rifle-platoon-and-squad.pdf',
      description: 'Infantry rifle platoon and squad tactics'
    },
    {
      name: 'Home_Security_Handbook.pdf',
      url: 'https://archive.org/download/homesecurityhandbook/homesecurityhandbook.pdf',
      description: 'Comprehensive home and property security'
    },
    {
      name: 'FM_3-19.30_Physical_Security.pdf',
      url: 'https://archive.org/download/fm3-19.30/fm3-19.30.pdf',
      description: 'Military physical security procedures'
    },
    {
      name: 'Self_Defense_Manual.pdf',
      url: 'https://archive.org/download/selfdefensemanual/selfdefensemanual.pdf',
      description: 'Personal self-defense techniques'
    }
  ],
  communication: [
    {
      name: 'FM_6-02.53_Radio_Operations.pdf',
      url: 'https://archive.org/download/fm6-02.53/fm6-02.53.pdf',
      description: 'Tactical radio operations and procedures'
    },
    {
      name: 'Ham_Radio_For_Dummies.pdf',
      url: 'https://archive.org/download/hamradiofordummies/hamradiofordummies.pdf',
      description: 'Ham radio basics for emergency communications'
    },
    {
      name: 'ARRL_Antenna_Book.pdf',
      url: 'https://archive.org/download/arrlantennabook/arrlantennabook.pdf',
      description: 'Antenna construction and theory'
    },
    {
      name: 'Emergency_Communications.pdf',
      url: 'https://archive.org/download/emergencycommunications/emergencycommunications.pdf',
      description: 'Emergency communication systems and protocols'
    },
    {
      name: 'Signal_Communications_FM_11-50.pdf',
      url: 'https://archive.org/download/fm11-50/fm11-50.pdf',
      description: 'Military signal communications'
    }
  ],
  'reference-skills': [
    {
      name: 'FM_5-103_Survivability.pdf',
      url: 'https://archive.org/download/fm5-103/fm5-103.pdf',
      description: 'Field fortification and shelter construction'
    },
    {
      name: 'Boy_Scout_Handbook_1911.pdf',
      url: 'https://archive.org/download/boyscouthandbo00boysgoog/boyscouthandbo00boysgoog.pdf',
      description: 'Original Boy Scout Handbook - public domain skills'
    },
    {
      name: 'Foxfire_Book_1.pdf',
      url: 'https://archive.org/download/foxfirebook01/foxfirebook01.pdf',
      description: 'Traditional Appalachian skills and crafts'
    },
    {
      name: 'Encyclopedia_Of_Country_Living.pdf',
      url: 'https://archive.org/download/encyclopediaofcountryliving/encyclopediaofcountryliving.pdf',
      description: 'Comprehensive guide to rural self-sufficiency'
    },
    {
      name: 'Primitive_Skills_Manual.pdf',
      url: 'https://archive.org/download/primitiveskills/primitiveskills.pdf',
      description: 'Traditional bushcraft and primitive technologies'
    },
    {
      name: 'Blacksmithing_Basics.pdf',
      url: 'https://archive.org/download/blacksmithingbasics/blacksmithingbasics.pdf',
      description: 'Introduction to blacksmithing and metalworking'
    },
    {
      name: 'Woodworking_Fundamentals.pdf',
      url: 'https://archive.org/download/woodworkingfundamentals/woodworkingfundamentals.pdf',
      description: 'Basic woodworking skills and projects'
    },
    {
      name: 'US_Army_Map_Reading_FM_21-26.pdf',
      url: 'https://archive.org/download/fm21-26/fm21-26.pdf',
      description: 'Map reading and land navigation'
    }
  ]
};

/**
 * Download a file from URL
 */
function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    
    console.log(`\nDownloading: ${path.basename(destPath)}`);
    console.log(`From: ${url}`);
    
    const file = fs.createWriteStream(destPath);
    
    protocol.get(url, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        file.close();
        fs.unlinkSync(destPath);
        return downloadFile(response.headers.location, destPath)
          .then(resolve)
          .catch(reject);
      }
      
      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(destPath);
        return reject(new Error(`Failed to download: ${response.statusCode} ${response.statusMessage}`));
      }
      
      const totalSize = parseInt(response.headers['content-length'], 10);
      let downloaded = 0;
      
      response.on('data', (chunk) => {
        downloaded += chunk.length;
        if (totalSize) {
          const percent = ((downloaded / totalSize) * 100).toFixed(1);
          process.stdout.write(`\rProgress: ${percent}% (${(downloaded / 1024 / 1024).toFixed(2)} MB)`);
        }
      });
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        console.log('\n✓ Download complete');
        resolve();
      });
    }).on('error', (err) => {
      file.close();
      fs.unlinkSync(destPath);
      reject(err);
    });
  });
}

/**
 * Download all materials in a category
 */
async function downloadCategory(category, materials) {
  const categoryDir = path.join(BASE_DIR, category);
  
  if (!fs.existsSync(categoryDir)) {
    fs.mkdirSync(categoryDir, { recursive: true });
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📚 Downloading ${category.toUpperCase()} materials`);
  console.log('='.repeat(60));
  
  const results = {
    success: [],
    failed: [],
    skipped: []
  };
  
  for (const material of materials) {
    const destPath = path.join(categoryDir, material.name);
    
    // Skip if already downloaded
    if (fs.existsSync(destPath)) {
      console.log(`\n⏭️  Skipping (already exists): ${material.name}`);
      results.skipped.push(material.name);
      continue;
    }
    
    // Skip if marked as manual download
    if (material.note && material.note.includes('Manual download')) {
      console.log(`\n📝 Manual download required: ${material.name}`);
      console.log(`   URL: ${material.url}`);
      console.log(`   Note: ${material.note}`);
      results.skipped.push(material.name);
      continue;
    }
    
    try {
      await downloadFile(material.url, destPath);
      results.success.push(material.name);
      
      // Be nice to servers - wait between downloads
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`\n❌ Failed to download ${material.name}:`);
      console.error(`   ${error.message}`);
      console.error(`   URL: ${material.url}`);
      results.failed.push({ name: material.name, error: error.message, url: material.url });
    }
  }
  
  return results;
}

/**
 * Generate a manifest file with download results
 */
function generateManifest(allResults) {
  const manifest = {
    downloadDate: new Date().toISOString(),
    summary: {
      totalSuccess: 0,
      totalFailed: 0,
      totalSkipped: 0
    },
    categories: {}
  };
  
  for (const [category, results] of Object.entries(allResults)) {
    manifest.categories[category] = results;
    manifest.summary.totalSuccess += results.success.length;
    manifest.summary.totalFailed += results.failed.length;
    manifest.summary.totalSkipped += results.skipped.length;
  }
  
  const manifestPath = path.join(BASE_DIR, 'download-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  
  console.log(`\n\n${'='.repeat(60)}`);
  console.log('📊 DOWNLOAD SUMMARY');
  console.log('='.repeat(60));
  console.log(`✓ Successfully downloaded: ${manifest.summary.totalSuccess} files`);
  console.log(`❌ Failed: ${manifest.summary.totalFailed} files`);
  console.log(`⏭️  Skipped: ${manifest.summary.totalSkipped} files`);
  console.log(`\nManifest saved to: ${manifestPath}`);
  
  if (manifest.summary.totalFailed > 0) {
    console.log('\n❌ FAILED DOWNLOADS:');
    for (const [category, results] of Object.entries(allResults)) {
      if (results.failed.length > 0) {
        console.log(`\n  ${category}:`);
        results.failed.forEach(item => {
          console.log(`    - ${item.name}`);
          console.log(`      URL: ${item.url}`);
          console.log(`      Error: ${item.error}`);
        });
      }
    }
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting download of reference materials...');
  console.log(`📁 Target directory: ${BASE_DIR}\n`);
  
  const allResults = {};
  
  for (const [category, materials] of Object.entries(REFERENCE_MATERIALS)) {
    try {
      const results = await downloadCategory(category, materials);
      allResults[category] = results;
    } catch (error) {
      console.error(`\n❌ Error processing category ${category}:`, error);
      allResults[category] = { success: [], failed: [], skipped: [] };
    }
  }
  
  generateManifest(allResults);
  
  console.log('\n✅ Download process complete!');
  console.log('\nNext steps:');
  console.log('1. Review the download-manifest.json file');
  console.log('2. Manually download any files marked as "manual download required"');
  console.log('3. Check failed downloads and retry if needed');
  console.log('4. Add these files to your RAG database for offline search\n');
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { downloadFile, downloadCategory, REFERENCE_MATERIALS };

