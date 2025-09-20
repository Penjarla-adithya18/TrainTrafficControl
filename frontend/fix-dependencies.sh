#!/bin/bash
# Fix frontend dependencies

echo "Cleaning up node_modules"
cd d:/promotion/railways-ai-system/frontend
rm -rf node_modules

echo "Reinstalling dependencies with correct React version"
npm install

echo "Checking that react-leaflet is compatible with React"
npm ls react react-leaflet