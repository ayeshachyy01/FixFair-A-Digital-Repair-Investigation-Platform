# FixFair

FixFair is a web app for phone repairs in Bangladesh. You report what's wrong with your phone, verified repairers send you quotes, and you pick the one you want. Every repair gets saved to the phone's history (we call it DeviceDNA), so you or the next owner can see what was done to it.

When a phone isn't worth fixing anymore, you can sell it, give it away for parts or donate it on Reboot, the marketplace part of the site.

I made this for my Project 300 course.

## What it does

**Customers**
- Register their phones and see each phone's repair history
- Report a problem with photos
- Ask Fixie, the chat helper, what's wrong and which problems to pick on the report form
- Compare quotes from repairers and accept one
- Follow the repair as it moves through each stage
- Rate and review the repairer once the phone is returned (and remove the review if they change their mind)
- List phones on Reboot and chat with buyers

**Repairers**
- Set up a business profile with a photo, working hours and their own contact email
- See open repair requests and send quotes
- Update the repair stage as they work
- Get star ratings and reviews on their public profile
- Buy phones on Reboot (once approved)

**Admin**
- Approve or reject repairer accounts

Everyone who logs in can change their profile photo, login email and password from Settings.

Anyone can browse repairers, read their reviews, look at Reboot listings, chat with Fixie and read the FAQ without logging in.

## Built with

- **Frontend:** React, Vite, Material UI, React Router
- **Backend:** Python, Flask, Flask-SQLAlchemy
- **Database:** MySQL (through PyMySQL)
- **Chat helper:** Groq API (free tier)

## Folder layout

```
FixFair/
├── backend/      Flask API, database models, photo uploads
└── frontend/     React app
```

## Running it locally

You need Python, Node.js and MySQL installed.

### 1. Backend

From the `FixFair` folder:

```
python -m venv .venv
.venv\Scripts\activate
pip install -r backend/requirements.txt
```

Make a file called `.env` inside `backend/` and fill in your own details:

```
SECRET_KEY=any-long-random-string
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_HOST=localhost
DB_PORT=3306
DB_NAME=fixfair
GROQ_API_KEY=your-groq-key
```

This file isn't in the repo because it has passwords in it.

`GROQ_API_KEY` is only for Fixie. You can get a free key at https://console.groq.com. Without it the rest of the site still works, Fixie just says it isn't set up yet.

Set up the database:

```
cd backend
python setup_database.py
```

Then start the server:

```
python app.py
```

It runs on http://127.0.0.1:5000.

### 2. Frontend

In a second terminal:

```
cd frontend
npm install
npm run dev
```

Open the link it shows (usually http://localhost:5173).

### Making an admin account

Register a normal account on the site, then run this in MySQL with that email:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

Log out and back in, and you'll land on the admin page.

## Notes

- Forgot-password emails aren't actually sent. The reset link shows up in the Flask terminal instead.
- Withdrawn Reboot listings are deleted after 30 days. Sold or donated ones stay on Explore for 7 days, then get hidden.
- Reviews can only be left after the repairer marks the phone as returned, and only once per repair.
- Fixie never sees the database. It only gets the chat messages and the list of problem names, and the chat window asks people not to share personal details.
