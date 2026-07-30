"What is the purpose of App.jsx?"

Answer:

App.jsx is the root React component. It acts as a container where global providers like authentication context and routing are initialized. It connects the application's routing system and global state management before rendering individual pages.

"Why wrap RouterProvider inside AuthProvider?"

Answer:

Because authentication state should be available throughout the application, including all routed components like login, profile, and protected pages.

"What is RouterProvider?"

Answer:

RouterProvider is a React Router component that provides routing functionality to the application using a router configuration created with createBrowserRouter.

1. What problem does Context API solve?

It avoids prop drilling by allowing data to be shared globally with components that need it.

2. Why do we wrap the app with AuthProvider?

So every component rendered inside it can access the authentication state.

3. Why use useState inside AuthProvider?

To store reactive authentication data. When the state changes, React automatically re-renders components using that context.

4. What is the purpose of children?

children represents the components nested inside AuthProvider, allowing them to receive the provided context.

5. Why expose both user and setUser?

user lets components read the current authenticated user, while setUser allows components like Login.jsx or Logout logic to update that shared state.