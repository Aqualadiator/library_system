# Library Borrowing System
## IT 106 - Integrative Programming and Technologies

### Setup Instructions

#### 1. Make sure PostgreSQL is running and library_db exists
Open pgAdmin and confirm the `library_db` database has these tables:
- users
- books
- borrowers
- transactions

#### 2. Install server dependencies
```
npm install
```

#### 3. Install client dependencies
```
cd client
npm install
cd ..
```

#### 4. Run the server (Terminal 1)
```
node server/index.js
```

#### 5. Run the client (Terminal 2)
```
cd client
npm run dev
```

#### 6. Open the app
Go to: http://localhost:5173

#### First time use:
- Click "Sign up" to create an account
- Login with your email and password
