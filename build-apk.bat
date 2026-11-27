@echo off
echo ====================================================
echo   Expense Tracker - Generate Standalone Android APK
echo ====================================================
echo.
echo Option 1: Build via EAS Cloud (Recommended - Free)
echo ----------------------------------------------------
echo This compiles a 100%% standalone .apk in the cloud
echo and gives you a direct link / QR code to download
echo straight to your phone.
echo.
echo Step 1: Login or create free Expo account
npx eas-cli login
echo.
echo Step 2: Starting APK build...
npx eas-cli build -p android --profile preview
echo.
pause
