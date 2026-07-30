(Pages Rendering in React.js)
-> Browser
  |
  ↓
main.jsx
  |
  ↓
<App/>
  |
  ↓
AuthProvider
  |
  ↓
RouterProvider
  |
  ↓
router object
  |
  ↓
app.routes.jsx
  |
  ↓
Matching component
  |
  ↓
Page displayed



(Working of Login/Register(both almost similar))
->             USER

              │
Types Email & Password
              │
              ▼
         Login.jsx
              │
      handleSubmit() -- useAuth()->AuthContext->AuthProvider->loading
              │
      handleLogin() (is in useAuth.js)
              │
      auth.api.js  
              │
POST /api/auth/login
              │
──────── Express Backend ────────
              │
loginUserController
              │
Find User
              │
bcrypt.compare()
              │
JWT Generated
              │
Cookie Sent

──────── Browser ─────────
              │
AuthContext Updated
              │
navigate("/")
              │
Dashboard/Home


(Layered Design)

             UI Layer
      Login.jsx / Register.jsx
               │
               ▼
        useAuth.js ⭐ (Brain)
               │
               ▼
         auth.api.js
               │
               ▼
        Express Backend
               │
               ▼
            MongoDB




(API Flow)

Login.jsx
↓
handleLogin()
↓
login()
↓
Axios
↓
POST
↓
Express
↓
MongoDB
↓
Response
↓
response.data
↓
setUser()
↓
React Updated



(Who talks to Whom)

User
↓
React UI
↓
useAuth
↓
auth.api
↓
Axios
↓
Internet
↓
Express
↓
Router
↓
Middleware
↓
Controller
↓
Model
↓
MongoDB
 And reverse this for complete cycle...