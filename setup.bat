@echo off
echo Installing server dependencies...
npm install
echo.
echo Installing client dependencies...
cd client
npm install
cd ..
echo.
echo Setup complete!
echo.
echo To run the app:
echo   Terminal 1: node server/index.js
echo   Terminal 2: cd client ^&^& npm run dev
echo.
echo Then open: http://localhost:5173
pause
