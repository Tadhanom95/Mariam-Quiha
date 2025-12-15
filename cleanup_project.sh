#!/bin/bash

rm -f "index(1).html" "index(2).html" "index copy.html"

# remove duplicate css
rm -f  "style(1).css" "style copy.css"

# remove duplicate js
rm -f "main(1).js" "main copy.js"

# remove VS Code temp files
rm -f *.tmp *.bak

# keep only real required files
echo "Cleanup complete!"

