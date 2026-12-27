# HostelSwap – UMT Student Marketplace

HostelSwap is a university-exclusive online marketplace designed for University of Management and Technology (UMT) students. It allows verified students to buy and sell used items within the university community.

## Features

### Student Features
- Student registration and login
- Browse and search product listings
- Browse products by category
- Post items for sale
- Edit and delete personal listings
- Save and remove favourite items
- Send purchase requests to sellers
- Accept or reject purchase requests (seller)
- Receive notifications
- Manage student profile
- Report inappropriate product listings

### Admin Features
- Admin dashboard with statistics
- View and manage student accounts
- Verify, block, and unblock students
- View and remove product listings
- Add, edit, and delete categories
- Review and resolve product reports

## Technologies Used

- React
- TypeScript
- Vite
- Node.js
- Express.js
- PostgreSQL
- HTML and CSS

## Project Structure

```text
hostel-swap-project/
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

### 1. Clone the Repository

```bash
git clone https://github.com/atqacode/hostel-swap.git
cd hostel-swap
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backened
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backened` folder.

Add your own PostgreSQL connection details:

```env
DB_USER=your_database_username
DB_HOST=localhost
DB_NAME=hostel-swap
DB_PASSWORD=your_database_password
DB_PORT=5432
```

Never upload your actual `.env` file or database credentials to GitHub.

### 5. Configure PostgreSQL

Install PostgreSQL and create the `hostel-swap` database.

Set up the required database tables before starting the application. The backend automatically creates the product reports table.

### 6. Start the Backend

Open a terminal:

```bash
cd backened
node server.js
```

Backend URL:

`http://localhost:5000`

### 7. Start the Frontend

Open another terminal in the main project folder:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Database

HostelSwap uses PostgreSQL to store student accounts, product listings, categories, saved items, purchase requests, notifications, and product reports.

## Security

Database credentials are stored in environment variables and excluded from version control. Additional server-side authentication and authorization hardening is required before public production deployment.

## Project Purpose

This project was developed as part of Software Engineering coursework to demonstrate a university-based online marketplace with student and administrator functionality.