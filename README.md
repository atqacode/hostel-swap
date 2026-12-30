# HostelSwap – UMT Student Marketplace

HostelSwap is a university-exclusive online marketplace designed for University of Management and Technology (UMT) students. It allows verified students to buy and sell used items within the university community.

## Live Project

| Component | Platform | Link |
|---|---|---|
| Frontend | GitHub Pages | [Open Website](https://atqacode.github.io/hostel-swap/) |
| Backend | Railway | [Backend API](https://hostel-swap-production.up.railway.app) |
| Database | Neon PostgreSQL | [Neon Console](https://console.neon.tech/) |

## Project Resources

| Resource | Link |
|---|---|
| Figma UI/UX Designs | [View Project Screens](https://www.figma.com/design/C7KWpBOpBnWeHVuUX3XjAq/Hostel-Swap) |
| Jira Project Board | [View Jira Board](https://atqaaa.atlassian.net/jira/software/projects/HSW/boards/3/backlog) |
| Slack Channel | [Open Slack Channel](https://umt-3fl8051.slack.com/archives/C0D0E3EBNMA) |
| GitHub Repository | [View Source Code](https://github.com/atqacode/hostel-swap) |

## Features

### Student Features
- Student registration and login
- Browse and search product listings
- Browse products by category
- Post items for sale
- Edit and delete personal listings
- Save and remove favourite items
- Send purchase requests to sellers
- Accept or reject purchase requests
- Receive notifications
- Manage student profiles
- Report inappropriate product listings

### Admin Features
- Admin dashboard with statistics
- View and manage student accounts
- Verify, block, and unblock students
- View and remove product listings
- Add, edit, and delete categories
- Review and resolve product reports

## Technologies Used

### Frontend
- React
- TypeScript
- Vite
- HTML
- CSS

### Backend
- Node.js
- Express.js

### Database
- PostgreSQL
- Neon Cloud Database

### Design and Project Management
- Figma
- Jira
- Slack
- GitHub

## Deployment Architecture

HostelSwap uses a three-tier architecture:

1. **Frontend:** React and TypeScript application deployed through GitHub Pages.
2. **Backend:** Node.js and Express.js API deployed on Railway.
3. **Database:** PostgreSQL database hosted on Neon.

The frontend communicates with the backend API, which processes application requests and interacts with the Neon PostgreSQL database.

## Project Structure

```text
hostel-swap/
│
├── backened/
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── public/
│   └── images/
│
├── src/
│   └── App.tsx
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js and npm
- Git
- A code editor such as Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/atqacode/hostel-swap.git
cd hostel-swap
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Start the Frontend

```bash
npm run dev
```

The frontend will run locally using the development server address displayed in the terminal.

### 4. Backend Setup

Navigate to the backend directory:

```bash
cd backened
```

Install backend dependencies:

```bash
npm install
```

Configure the required environment variables for the database connection and other backend settings. Start the backend using the appropriate script defined in `backened/package.json`.

## Database

HostelSwap uses PostgreSQL as its relational database, hosted on Neon.

Database administration and SQL queries are managed through pgAdmin 4.

Database credentials and sensitive environment variables are kept private and are not included in the public GitHub repository.

## Deployment

- **Frontend Hosting:** GitHub Pages
- **Backend Hosting:** Railway
- **Database Hosting:** Neon PostgreSQL

The deployed application is accessible through the live project link provided above.

---

**Developed as a Software Engineering semester project at the University of Management and Technology (UMT), Lahore.**