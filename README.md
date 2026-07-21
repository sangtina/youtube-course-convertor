# 🎓 YouTube Course Convertor
### Convert Long YouTube Videos into an Interactive Leaning Platform

> Transform long YouTube educational videos into a structured, interactive learning experience.


## 📖 Overview

Long educational videos on YouTube are difficult to navigate and often lack the structure found in platforms like Coursera or Udemy.

The **YouTube Course Convertor** solves this problem by converting a chapter-based YouTube video into an organized course interface where learners can:

- watch videos inside the application
- navigate through chapters
- track their learning progress
- mark completed lessons
- continue from where they left off

The application provides a cleaner and more engaging learning experience while preserving the original YouTube content.


## ✨ Features

- 📺 Embedded YouTube player
- 📚 Automatic chapter extraction
- ✅ Lesson completion tracking
- 📊 Learning progress indicator
- 🔄 Resume learning from previous progress
- 📱 Responsive user interface
- 🎯 Interactive course navigation

---

## Tech Stack
| Category | Technologies |
|----------|--------------|
| Frontend | React, Vite, Axios, React YouTube |
| Backend | Node.js, Express, CORS |
| AI | Google Gemini, Xenova Transformers |
| Video Processing | youtube-transcript, youtube-captions-scraper, ytdl-core |

## 🏗 Architecture

YouTube Video

↓

Transcript Extraction

↓

AI Processing

↓

Chapter Organization

↓

React Frontend

↓

Interactive Learning Interface
---

## 📂 Project Structure

youtube-course-convertor/

├── frontend/
├── backend/
├── screenshots/
├── docs/
├── .gitignore
└── README.md


## 🚀 Getting Started

### Clone Repository

```bash
git clone https://github.com/sangtina/youtube-course-convertor.git
cd youtube-course-convertor
```

### Install Dependencies

Frontend

```bash
cd frontend
npm install
```

Backend

```bash
cd ../backend
npm install
```

### Start the Backend Server

```bash
cd backend
node server.js
```
### Start the Frontend Application

```bash
cd frontend
npm run dev
```
### Open the Application

Open your browser and navigate to:

```
http://localhost:5173
```

(Vite uses port **5173** by default.)
---

## 📷 Screenshots

| Home | Course View |
|------|-------------|
| *(Add image)* | *(Add image)* |

---

## 🧠 How it Works

1. User enters a YouTube course.
2. The application extracts chapter information.
3. Chapters are converted into individual lessons.
4. Lessons are displayed inside a course interface.
5. Progress is automatically tracked.
6. Users can continue learning anytime.

---

## 🔮 Future Improvements

- AI-generated quizzes
- Flashcards
- Notes
- Certificates
- Course recommendations
- Cloud synchronization
- User authentication
- Bookmark lessons
- Multi-language support
- Export study notes

---


## 👩‍💻 Author

**Sangtina Jagtiani**

Final Year B.E. Data Science Student

GitHub: https://github.com/sangtina

LinkedIn: (your LinkedIn)

