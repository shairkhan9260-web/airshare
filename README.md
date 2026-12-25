# AirShare

Share text and files between devices. No login. Items disappear after 30 minutes.

## Run (Windows, VS Code terminal)
    npm install
    npm run dev
Open http://localhost:3000

To open it on your phone (same Wi-Fi): run `ipconfig`, find the IPv4 Address,
then open http://THAT-ADDRESS:3000 on the phone. Allow Node.js in Windows Firewall if asked.

## Database
Copy `.env.example` to `.env.local` and set MONGODB_URI (MongoDB Atlas free cluster).
Without it, data is held in memory and lost on restart.

## Put it online (Vercel)
1. Push the folder to GitHub and import it on vercel.com.
2. Add the MONGODB_URI environment variable (required online).
3. In Atlas, allow Vercel to connect under Network Access.

## Before making it public
- Anyone on the same public IP sees the shared items. Mobile networks and offices
  can put many strangers behind one IP, so use a room code for anything private.
- There is no rate limit or malware scan. Add rate limiting before inviting many users.
- Network detection trusts the x-forwarded-for header. Host behind a proxy that sets it (Vercel does).
