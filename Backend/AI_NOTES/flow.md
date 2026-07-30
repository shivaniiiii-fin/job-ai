(FLow latest)

User
 ↓
React AI Page
 ↓
AI API Service
 ↓
Express AI Route
 ↓
AI Controller
 ↓
Gemini API / AI Model
 ↓
Generate Report
 ↓
MongoDB (interviewReport.model.js)
 ↓
Show Report in React



                     USER
                      |
                      ↓
                React Frontend
                      |
                      ↓
              Axios API Calls
                      |
                      ↓
                Express Routes
                      |
                      ↓
                Controllers
                      |
          ----------------------
          |                    |
          ↓                    ↓
       Auth              AI Service
          |                    |
          ↓                    ↓
      MongoDB             Gemini API
          |                    |
          ↓                    ↓
      User Data        AI Generated Report
                              |
                              ↓
                         MongoDB
                    InterviewReport Model


(Interview Feature)

Frontend
    │
    ▼
interview.api.js (or similar)
    │
    ▼
interview.routes.js   ← THIS FILE
    │
    ▼
interview.controller.js
    │
    ▼
AI Service + MongoDB



(Pipeline)
React
      collects data
↓
Express
      routes requests
↓
JWT Middleware
      identifies user
↓
Multer
      reads uploaded PDF
↓
pdf-parse
      extracts text from PDF
↓
Gemini
      analyzes candidate
↓
Zod
     enforces a predictable AI response
↓
Controller
      combines user input + AI output
↓
MongoDB
      stores the complete interview report
↓
Puppeteer
      converts AI-generated HTML into a downloadable PDF
↓
React
      displays or downloads the result