import { RouterProvider } from "react-router-dom"  //RouterProvider is a component that connects React application with routing configuration.
import { router } from "./app.routes.jsx"
import { AuthProvider } from "./features/auth/auth.context.jsx"
import { InterviewProvider } from "./features/interview/interview.context.jsx"
function App() {

  return (
    <AuthProvider>
      <InterviewProvider>
        <RouterProvider router={router} />
      </InterviewProvider>
    </AuthProvider>
  )
}

//AuthProvider creates a common storage.Everyone can access:user,login(),logout() from one place.

export default App
