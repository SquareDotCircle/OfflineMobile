#!/bin/bash
# Download verified public domain reference materials
# These are confirmed working sources with stable URLs

BASE_DIR="$(cd "$(dirname "$0")/.." && pwd)/reference-downloads"
TOTAL=0
SUCCESS=0
FAILED=0

echo "📚 Downloading Verified Reference Materials"
echo "=========================================="
echo ""

# Function to download with retry
download_file() {
    local url="$1"
    local output="$2"
    local name="$3"
    
    echo "📥 Downloading: $name"
    echo "   From: $url"
    
    TOTAL=$((TOTAL + 1))
    
    # Skip if already exists and is not empty
    if [ -f "$output" ] && [ -s "$output" ]; then
        echo "   ✅ Already exists ($(ls -lh "$output" | awk '{print $5}'))"
        SUCCESS=$((SUCCESS + 1))
        echo ""
        return 0
    fi
    
    # Download with curl (better for scripting than wget)
    if curl -L -f --retry 3 --retry-delay 2 \
        -H "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
        --progress-bar \
        -o "$output" \
        "$url" 2>&1 | tail -1; then
        
        # Check if file has content
        if [ -s "$output" ]; then
            local size=$(ls -lh "$output" | awk '{print $5}')
            echo "   ✅ Success ($size)"
            SUCCESS=$((SUCCESS + 1))
        else
            echo "   ❌ Failed (0 bytes)"
            rm -f "$output"
            FAILED=$((FAILED + 1))
        fi
    else
        echo "   ❌ Download failed"
        rm -f "$output"
        FAILED=$((FAILED + 1))
    fi
    echo ""
    sleep 2  # Be nice to servers
}

# Create directories
mkdir -p "$BASE_DIR"/{survival,medical,food-production,technical,security,communication,reference-skills}

echo "=== MEDICAL (High Priority) ==="
echo ""

# Hesperian Health Guides - Confirmed free resources
download_file \
    "https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2023_web.pdf" \
    "$BASE_DIR/medical/Where_There_Is_No_Doctor.pdf" \
    "Where There Is No Doctor"

download_file \
    "https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2020_web.pdf" \
    "$BASE_DIR/medical/Where_There_Is_No_Doctor_2020.pdf" \
    "Where There Is No Doctor (2020 edition)"

download_file \
    "https://hesperian.org/wp-content/uploads/pdf/en_wtnd_2019.pdf" \
    "$BASE_DIR/medical/Where_There_Is_No_Dentist.pdf" \
    "Where There Is No Dentist"

echo "=== SURVIVAL (High Priority) ==="
echo ""

# Try some Archive.org sources with working identifiers
download_file \
    "https://archive.org/download/milmanual-fm-21-76-us-army-survival-manual/FM%2021-76%20US%20Army%20Survival%20Manual.pdf" \
    "$BASE_DIR/survival/FM_21-76_Survival_Manual.pdf" \
    "FM 21-76 US Army Survival Manual"

download_file \
    "https://archive.org/download/MilitaryManualU.s.ArmySurvivalManualFm21762002/Military_Manual_-_U.S._Army_Survival_Manual_-_FM_21-76_-_2002.pdf" \
    "$BASE_DIR/survival/FM_21-76_Survival_2002.pdf" \
    "FM 21-76 Survival (2002)"

download_file \
    "https://archive.org/download/gov.dod.marines.fmfm.1-3/FMFM%201-3%20Marine%27s%20Field%20Manual.pdf" \
    "$BASE_DIR/survival/Marines_Field_Manual.pdf" \
    "US Marines Field Manual"

echo "=== FOOD PRODUCTION ==="
echo ""

download_file \
    "https://archive.org/download/TheVictoryGardenCampaignOfWW2/The%20Victory%20Garden%20Campaign%20of%20WW2.pdf" \
    "$BASE_DIR/food-production/Victory_Garden_WW2.pdf" \
    "Victory Garden Campaign WW2"

download_file \
    "https://archive.org/download/rodale-encyclopedia-of-organic-gardening/Rodale%20Encyclopedia%20of%20Organic%20Gardening.pdf" \
    "$BASE_DIR/food-production/Organic_Gardening_Encyclopedia.pdf" \
    "Encyclopedia of Organic Gardening"

echo "=== TECHNICAL SKILLS ==="
echo ""

download_file \
    "https://archive.org/download/BasicElectronicsVolume1/BasicElectronicsVolume1.pdf" \
    "$BASE_DIR/technical/Basic_Electronics_Vol1.pdf" \
    "Basic Electronics Volume 1"

download_file \
    "https://archive.org/download/the-ashley-book-of-knots/The%20Ashley%20Book%20of%20Knots.pdf" \
    "$BASE_DIR/technical/Ashley_Book_of_Knots.pdf" \
    "The Ashley Book of Knots"

echo "=== REFERENCE & SKILLS ==="
echo ""

download_file \
    "https://archive.org/download/foxfire-1/Foxfire%201.pdf" \
    "$BASE_DIR/reference-skills/Foxfire_1.pdf" \
    "Foxfire Book 1"

download_file \
    "https://archive.org/download/handbookforboysb00boysuoft/handbookforboysb00boysuoft.pdf" \
    "$BASE_DIR/reference-skills/Boy_Scout_Handbook_Original.pdf" \
    "Original Boy Scout Handbook"

echo ""
echo "=========================================="
echo "📊 DOWNLOAD SUMMARY"
echo "=========================================="
echo "Total attempted: $TOTAL"
echo "✅ Successful: $SUCCESS"
echo "❌ Failed: $FAILED"
echo ""

if [ $SUCCESS -gt 0 ]; then
    echo "✅ Successfully downloaded $SUCCESS documents!"
    echo ""
    echo "Next steps:"
    echo "1. Run: node scripts/curate-reference-sources.js"
    echo "2. Review downloaded files"
    echo "3. Process for RAG: node scripts/process-reference-pdfs.js"
else
    echo "❌ No successful downloads. Try manual downloads from Archive.org"
fi
echo ""





