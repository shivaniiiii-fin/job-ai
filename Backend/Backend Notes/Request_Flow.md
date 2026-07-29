(Register)

React Frontend
↓
POST /api/auth/register
↓
app.js
↓
auth.routes.js
↓
registerUserController()
↓
MongoDB
↓
JWT Created
↓
Cookie Sent
↓
Success Response
↓
React

(Login with JWT)

Frontend
    │
    ▼
app.js
    │
    ▼
routes
    │
    ▼
auth.middleware.js   (for protected routes)
    │
    ▼
controllers
    │
    ▼
models

(Logout)

logout
   │
   ▼
blacklist.model.js

-> (bcrypt)

password
↓
Generate random salt
↓
Combine password + salt
↓
Run hashing algorithm 10 rounds
↓
Return final hash